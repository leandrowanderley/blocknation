// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract PixelWarDomination is ERC721, ReentrancyGuard, Ownable {
    enum Faccao { Nenhuma, Rubra, Cobalto, Esmeralda }

    struct Lote {
        uint8 x;
        uint8 y;
        uint8 w;
        uint8 h;
        Faccao faccaoDominante;
        address detentorBandeira;
        uint256 precoAtualBandeira;
        uint256 precoVendaNFT;
        string imageURI;
        string linkUrl;
    }

    uint8 public constant GRID_SIZE = 20;
    uint256 public constant PRECO_BASE_CELULA = 0.01 ether;

    uint256 public nextTokenId = 1;
    uint256 public totalCelulasOcupadas;
    uint256 public saldoTesouro;
    uint256[4] public placarFaccoes;

    mapping(uint16 => uint256) public celulaParaToken; // (y * 20 + x) => tokenId, 0 = livre
    mapping(uint256 => Lote) public lotes;

    event LoteMintado(uint256 indexed tokenId, address indexed dono, uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao);

    error TamanhoInvalido();
    error ForaDoGrid();
    error CelulaOcupada(uint8 x, uint8 y);
    error FaccaoInvalida();
    error ValorIncorreto(uint256 esperado, uint256 recebido);

    constructor() ERC721("PixelWar DOMINATION", "PIXEL") Ownable(msg.sender) {}

    function precoMint(uint8 w, uint8 h) public pure returns (uint256) {
        return PRECO_BASE_CELULA * uint256(w) * h;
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
        // TODO 1 (Checks): w e h > 0; retangulo dentro do grid; faccao != Nenhuma; msg.value == precoMint(w, h)
        // TODO 2 (Effects): pegar o tokenId e avancar nextTokenId; marcar cada celula do retangulo
        //                   (revert CelulaOcupada se ja tiver dono); preencher lotes[tokenId];
        //                   somar a area em totalCelulasOcupadas e placarFaccoes; somar msg.value no tesouro
        // TODO 3 (Interactions): _safeMint(msg.sender, tokenId) e emit LoteMintado(...)
    }

    function getGrid() external view returns (uint256[400] memory grid) {
        for (uint16 i = 0; i < 400; i++) {
            grid[i] = celulaParaToken[i];
        }
    }
}
