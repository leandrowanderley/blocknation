// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// Contratos usados so nos testes (nunca vao para a rede).

interface IJogo {
    function comprarLoteNFT(uint256 tokenId) external payable;
    function sacarTesouro() external;
    function transferOwnership(address novoDono) external;
}

/// @dev Saque VULNERAVEL de proposito: envia antes de zerar e sem nonReentrant (o contrario do CEI).
///      Serve para provar que o AtacanteSaqueDuplo de fato rouba quando a protecao falta; assim o
///      teste de reentrada do jogo nao passa "por acaso".
contract BancoVulneravel {
    mapping(address => uint256) public saquesPendentes;

    function depositarPara(address quem) external payable {
        saquesPendentes[quem] += msg.value;
    }

    function conquistarBandeira(uint256, uint8) external payable {
        saquesPendentes[msg.sender] += msg.value; // so para o atacante ter saldo aqui
    }

    function sacarRecompensas() external {
        uint256 valor = saquesPendentes[msg.sender];
        require(valor > 0, "nada a sacar");
        (bool ok, ) = payable(msg.sender).call{value: valor}("");
        require(ok, "falha no envio");
        saquesPendentes[msg.sender] = 0; // tarde demais: a reentrada ja sacou de novo
    }
}

/// @dev Contrato que compra um lote mas nao implementa onERC721Received (nao sabe receber NFT).
contract CompradorSemReceiver {
    function comprar(IJogo jogo, uint256 tokenId) external payable {
        jogo.comprarLoteNFT{value: msg.value}(tokenId);
    }
}

/// @dev Dono do jogo que, ao receber o tesouro, passa a posse adiante dentro do receive.
contract DonoQueTransfereNoSaque {
    IJogo public jogo;
    address public proximoDono;

    function configurar(IJogo jogo_, address proximoDono_) external {
        jogo = jogo_;
        proximoDono = proximoDono_;
    }

    function sacar() external {
        jogo.sacarTesouro();
    }

    receive() external payable {
        jogo.transferOwnership(proximoDono);
    }
}
