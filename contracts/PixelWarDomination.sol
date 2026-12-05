// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title PixelWar DOMINATION
/// @notice Grid 20x20 de lotes retangulares. Cada lote e um NFT (ERC-721) com duas camadas:
///         o DONO do NFT (anunciante, troca via mercado) e o DETENTOR DA BANDEIRA (faccao que
///         controla o lote, troca via conquista pagando +20%).
contract PixelWarDomination is ERC721, ReentrancyGuard, Ownable {
    // =====================================================================
    // Tipos
    // =====================================================================

    /// @dev Guardado como numero: Nenhuma = 0, Rubra = 1, Cobalto = 2, Esmeralda = 3.
    enum Faccao { Nenhuma, Rubra, Cobalto, Esmeralda }

    struct Lote {
        uint8 x;                     // canto superior esquerdo
        uint8 y;
        uint8 w;                     // largura em celulas
        uint8 h;                     // altura em celulas
        Faccao faccaoDominante;      // quem controla a bandeira agora
        address detentorBandeira;    // quem pagou a ultima conquista (recebe 90% da proxima)
        uint256 precoAtualBandeira;  // base da proxima conquista (proxima = este x 1,2)
        uint256 precoVendaNFT;       // 0 = nao esta a venda no mercado secundario
        string imageURI;             // arte do anunciante
        string linkUrl;              // link do anunciante
    }

    // =====================================================================
    // Regras do jogo (constant = gravado no codigo, nao ocupa storage)
    // =====================================================================

    uint8 public constant GRID_SIZE = 20;
    uint8 public constant LADO_MAXIMO = 10;                 // limita o gas do mint (10x10 = 100 celulas)
    uint256 public constant PRECO_BASE_CELULA = 0.01 ether;
    uint256 public constant MIN_CELULAS_HEGEMONIA = 40;     // imposto so vale com o mapa minimamente ocupado

    uint8 public constant ZONA_LADO = 4;                    // zonas de 4x4 celulas -> 5x5 = 25 zonas
    uint16 public constant MULT_MIN = 10000;                // basis points: 10000 = 1x
    uint16 public constant MULT_MAX = 30000;                // 30000 = 3x

    // =====================================================================
    // Estado (storage: fica gravado na blockchain)
    // =====================================================================

    uint256 public nextTokenId = 1;          // comeca em 1 para que 0 signifique "celula livre"
    uint256 public totalCelulasOcupadas;
    uint256 public saldoTesouro;             // ETH do projeto (so o dono saca)
    uint256[4] public placarFaccoes;         // indice = uint8(Faccao); placar[0] fica sempre 0

    mapping(uint16 => uint256) public celulaParaToken;  // indice (y * 20 + x) => tokenId, 0 = livre
    mapping(uint256 => Lote) public lotes;              // tokenId => dados do lote
    mapping(address => uint256) public saquesPendentes; // quanto cada endereco pode sacar (pull payment)

    uint16[25] public multZona;              // multiplicador de preco por zona, atualizado pelo dono

    // =====================================================================
    // Eventos (o frontend escuta; o contrato nao consegue ler)
    // =====================================================================

    event LoteMintado(uint256 indexed tokenId, address indexed dono, uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao);
    event BandeiraConquistada(uint256 indexed tokenId, address indexed atacante, Faccao novaFaccao, uint256 novoPreco);
    event LoteListadoVenda(uint256 indexed tokenId, uint256 precoVenda);
    event LoteVendido(uint256 indexed tokenId, address indexed antigoDono, address indexed novoDono, uint256 preco);
    event ArteAtualizada(uint256 indexed tokenId, string imageURI, string linkUrl);
    event Saque(address indexed quem, uint256 valor);
    event MultiplicadorAtualizado(uint8[] zonas, uint16[] multiplicadores);

    // =====================================================================
    // Erros (revert desfaz a transacao inteira e entrega o motivo ao frontend)
    // =====================================================================

    error TamanhoInvalido();
    error ForaDoGrid();
    error CelulaOcupada(uint8 x, uint8 y);
    error FaccaoInvalida();
    error ValorIncorreto(uint256 esperado, uint256 recebido);
    error NaoEhODono();
    error NaoEstaAVenda();
    error NadaASacar();
    error TextoInvalido();
    error FalhaNoEnvio();
    error ListasDeTamanhoDiferente();
    error ZonaInvalida(uint8 zona);
    error MultiplicadorForaDoLimite(uint16 multiplicador);

    constructor() ERC721("PixelWar DOMINATION", "PIXEL") Ownable(msg.sender) {
        // Toda zona comeca em 1x. Sem este loop, multZona seria 0 e o mint sairia de graca.
        for (uint8 i = 0; i < 25; i++) {
            multZona[i] = MULT_MIN;
        }
    }

    // =====================================================================
    // Mint de um lote novo
    // =====================================================================

    /// @notice Preco de um retangulo: soma de 0,01 ETH x multiplicador da zona, celula a celula,
    ///         mais o imposto de hegemonia se a faccao dominar o mapa.
    function precoMint(uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao)
        public
        view
        returns (uint256 base, uint256 total)
    {
        for (uint8 dy = 0; dy < h; dy++) {
            for (uint8 dx = 0; dx < w; dx++) {
                base += (PRECO_BASE_CELULA * multZona[_zona(x + dx, y + dy)]) / 10000;
            }
        }
        total = base + _impostoHegemonia(faccao, base);
    }

    function mintarLote(
        uint8 x,
        uint8 y,
        uint8 w,
        uint8 h,
        Faccao faccao,
        string calldata imageURI,
        string calldata linkUrl
    ) external payable nonReentrant returns (uint256 tokenId) {
        // 1. Checks: tudo o que pode falhar antes de gravar qualquer coisa
        if (w == 0 || h == 0 || w > LADO_MAXIMO || h > LADO_MAXIMO) revert TamanhoInvalido();
        // uint16 evita que x + w estoure o limite de 255 do uint8
        if (uint16(x) + w > GRID_SIZE || uint16(y) + h > GRID_SIZE) revert ForaDoGrid();
        if (faccao == Faccao.Nenhuma) revert FaccaoInvalida();
        _validarTexto(imageURI);
        _validarTexto(linkUrl);

        // 2. Effects: gravacoes no storage
        tokenId = nextTokenId;
        nextTokenId = tokenId + 1;
        _ocuparCelulas(x, y, w, h, tokenId); // reverte com CelulaOcupada se bater em outro lote

        Lote storage lote = lotes[tokenId]; // storage = ponteiro: mexer em `lote` grava em lotes[tokenId]
        {   // bloco { }: base e total somem no fim dele, liberando espaco na pilha (evita "stack too deep")
            (uint256 base, uint256 total) = precoMint(x, y, w, h, faccao);
            if (msg.value != total) revert ValorIncorreto(total, msg.value); // valor exato, sem troco
            lote.precoAtualBandeira = base; // a primeira conquista custara base x 1,2
        }
        lote.x = x;
        lote.y = y;
        lote.w = w;
        lote.h = h;
        lote.faccaoDominante = faccao;
        lote.detentorBandeira = msg.sender;
        lote.imageURI = imageURI;
        lote.linkUrl = linkUrl;

        {
            uint256 area = uint256(w) * h;
            totalCelulasOcupadas += area;
            placarFaccoes[uint8(faccao)] += area;
        }
        saldoTesouro += msg.value; // todo o valor do mint vai para o projeto

        // 3. Interactions: por ultimo, porque _safeMint pode chamar o contrato de destino
        _safeMint(msg.sender, tokenId);
        emit LoteMintado(tokenId, msg.sender, x, y, w, h, faccao);
    }

    // =====================================================================
    // Conquista de bandeira (nao muda o dono do NFT)
    // =====================================================================

    function precoConquista(uint256 tokenId, Faccao novaFaccao) public view returns (uint256 base, uint256 total) {
        base = (lotes[tokenId].precoAtualBandeira * 120) / 100; // multiplica antes de dividir: menos arredondamento
        total = base + _impostoHegemonia(novaFaccao, base);
    }

    function conquistarBandeira(uint256 tokenId, Faccao novaFaccao) external payable nonReentrant {
        // Checks
        _requireOwned(tokenId); // reverte se o lote nao existe
        Lote storage lote = lotes[tokenId];
        if (novaFaccao == Faccao.Nenhuma || novaFaccao == lote.faccaoDominante) revert FaccaoInvalida();

        (uint256 base, uint256 total) = precoConquista(tokenId, novaFaccao);
        if (msg.value != total) revert ValorIncorreto(total, msg.value);

        // Effects. Pull payment: nao envia ETH aqui, so anota quanto cada um tem a receber.
        uint256 parteDefensor = (base * 90) / 100;
        saquesPendentes[lote.detentorBandeira] += parteDefensor;
        saldoTesouro += msg.value - parteDefensor; // 10% da base + imposto + sobra de arredondamento

        uint256 area = uint256(lote.w) * lote.h;
        placarFaccoes[uint8(lote.faccaoDominante)] -= area;
        placarFaccoes[uint8(novaFaccao)] += area;

        lote.faccaoDominante = novaFaccao;
        lote.detentorBandeira = msg.sender;
        lote.precoAtualBandeira = base;

        emit BandeiraConquistada(tokenId, msg.sender, novaFaccao, base);
    }

    // =====================================================================
    // Mercado secundario (troca o dono do NFT)
    // =====================================================================

    function listarLoteParaVenda(uint256 tokenId, uint256 precoVenda) external {
        if (ownerOf(tokenId) != msg.sender) revert NaoEhODono();
        lotes[tokenId].precoVendaNFT = precoVenda; // 0 cancela a listagem
        emit LoteListadoVenda(tokenId, precoVenda);
    }

    function comprarLoteNFT(uint256 tokenId) external payable nonReentrant {
        uint256 preco = lotes[tokenId].precoVendaNFT;
        if (preco == 0) revert NaoEstaAVenda();
        if (msg.value != preco) revert ValorIncorreto(preco, msg.value);
        address vendedor = ownerOf(tokenId);

        uint256 parteVendedor = (preco * 95) / 100;
        saquesPendentes[vendedor] += parteVendedor;
        saldoTesouro += preco - parteVendedor;

        // _transfer pula a checagem de aprovacao: o contrato esta autorizado pela propria regra de venda
        _transfer(vendedor, msg.sender, tokenId); // _update (abaixo) zera precoVendaNFT
        emit LoteVendido(tokenId, vendedor, msg.sender, preco);
    }

    function atualizarArte(uint256 tokenId, string calldata imageURI, string calldata linkUrl) external {
        if (ownerOf(tokenId) != msg.sender) revert NaoEhODono(); // a arte e do anunciante, nao da faccao
        _validarTexto(imageURI);
        _validarTexto(linkUrl);
        Lote storage lote = lotes[tokenId];
        lote.imageURI = imageURI;
        lote.linkUrl = linkUrl;
        emit ArteAtualizada(tokenId, imageURI, linkUrl);
    }

    // =====================================================================
    // Saques: o unico caminho por onde o ETH sai do contrato
    // =====================================================================

    function sacarRecompensas() external nonReentrant {
        uint256 valor = saquesPendentes[msg.sender];           // Checks
        if (valor == 0) revert NadaASacar();
        saquesPendentes[msg.sender] = 0;                         // Effects: zera ANTES de enviar
        (bool ok, ) = payable(msg.sender).call{value: valor}(""); // Interactions
        if (!ok) revert FalhaNoEnvio();
        emit Saque(msg.sender, valor);
    }

    function sacarTesouro() external onlyOwner nonReentrant {
        uint256 valor = saldoTesouro;
        if (valor == 0) revert NadaASacar();
        saldoTesouro = 0;
        (bool ok, ) = payable(owner()).call{value: valor}("");
        if (!ok) revert FalhaNoEnvio();
        emit Saque(owner(), valor);
    }

    // =====================================================================
    // Preco por zona (cliques contados fora da blockchain; o dono atua como oraculo)
    // =====================================================================

    /// @notice O dono publica os multiplicadores calculados a partir dos cliques.
    ///         Limites 1x a 3x reduzem o poder do dono; o evento deixa tudo auditavel.
    ///         Vale so para mints futuros: lotes ja mintados nao mudam de preco.
    function setMultiplicadores(uint8[] calldata zonas, uint16[] calldata mults) external onlyOwner {
        if (zonas.length != mults.length) revert ListasDeTamanhoDiferente();
        for (uint256 i = 0; i < zonas.length; i++) {
            if (zonas[i] >= 25) revert ZonaInvalida(zonas[i]);
            if (mults[i] < MULT_MIN || mults[i] > MULT_MAX) revert MultiplicadorForaDoLimite(mults[i]);
            multZona[zonas[i]] = mults[i];
        }
        emit MultiplicadorAtualizado(zonas, mults);
    }

    // =====================================================================
    // Leituras para o frontend (view = de graca quando chamadas de fora)
    // =====================================================================

    function getGrid() external view returns (uint256[400] memory grid) {
        for (uint16 i = 0; i < 400; i++) {
            grid[i] = celulaParaToken[i];
        }
    }

    function getLote(uint256 tokenId) external view returns (Lote memory) {
        _requireOwned(tokenId);
        return lotes[tokenId];
    }

    function getMultiplicadores() external view returns (uint16[25] memory) {
        return multZona;
    }

    /// @notice Metadados do NFT montados na hora: sempre mostram a faccao atual.
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Lote storage l = lotes[tokenId];
        string memory json = string.concat(
            '{"name":"Lote #', Strings.toString(tokenId),
            '","image":"', l.imageURI,
            '","external_url":"', l.linkUrl,
            '","attributes":[{"trait_type":"Faccao","value":"', _nomeFaccao(l.faccaoDominante),
            '"},{"trait_type":"Area","value":', Strings.toString(uint256(l.w) * l.h), '}]}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    // =====================================================================
    // Internas
    // =====================================================================

    /// @dev O OpenZeppelin chama _update em toda mudanca de dono (mint, transferencia, venda).
    ///      Mudou de dono = a listagem antiga deixa de valer.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        lotes[tokenId].precoVendaNFT = 0;
        return super._update(to, tokenId, auth);
    }

    function _ocuparCelulas(uint8 x, uint8 y, uint8 w, uint8 h, uint256 tokenId) private {
        for (uint8 dy = 0; dy < h; dy++) {
            for (uint8 dx = 0; dx < w; dx++) {
                uint16 i = _indice(x + dx, y + dy);
                if (celulaParaToken[i] != 0) revert CelulaOcupada(x + dx, y + dy);
                celulaParaToken[i] = tokenId;
            }
        }
    }

    /// @dev Faccao com mais da metade das celulas ocupadas paga +50% (depois de 40 celulas no mapa).
    function _impostoHegemonia(Faccao faccao, uint256 valor) internal view returns (uint256) {
        bool hegemonica = totalCelulasOcupadas >= MIN_CELULAS_HEGEMONIA &&
            placarFaccoes[uint8(faccao)] * 2 > totalCelulasOcupadas;
        return hegemonica ? valor / 2 : 0;
    }

    function _indice(uint8 x, uint8 y) internal pure returns (uint16) {
        return uint16(y) * GRID_SIZE + x; // cast antes de multiplicar: 19 * 20 nao cabe em uint8
    }

    function _zona(uint8 x, uint8 y) internal pure returns (uint8) {
        return (y / ZONA_LADO) * 5 + (x / ZONA_LADO); // 5 zonas por linha
    }

    /// @dev Aspas e barra invertida quebrariam o JSON do tokenURI.
    function _validarTexto(string calldata texto) internal pure {
        bytes calldata b = bytes(texto);
        if (b.length > 256) revert TextoInvalido();
        for (uint256 i = 0; i < b.length; i++) {
            if (b[i] == 0x22 || b[i] == 0x5c) revert TextoInvalido();
        }
    }

    function _nomeFaccao(Faccao f) internal pure returns (string memory) {
        if (f == Faccao.Rubra) return "Rubra";
        if (f == Faccao.Cobalto) return "Cobalto";
        if (f == Faccao.Esmeralda) return "Esmeralda";
        return "Nenhuma";
    }
}
