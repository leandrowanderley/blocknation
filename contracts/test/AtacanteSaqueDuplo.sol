// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IPixelWar {
    function conquistarBandeira(uint256 tokenId, uint8 novaFaccao) external payable;
    function sacarRecompensas() external;
}

/// @dev Usado so nos testes: tenta sacar de novo enquanto recebe o ETH do primeiro saque.
///      Se o contrato do jogo fosse vulneravel, este atacante receberia mais do que tem direito.
contract AtacanteSaqueDuplo {
    IPixelWar public immutable jogo;
    uint256 public tentativas;

    constructor(address jogo_) {
        jogo = IPixelWar(jogo_);
    }

    function conquistar(uint256 tokenId, uint8 faccao) external payable {
        jogo.conquistarBandeira{value: msg.value}(tokenId, faccao);
    }

    function sacar() external {
        jogo.sacarRecompensas();
    }

    receive() external payable {
        tentativas++;
        jogo.sacarRecompensas(); // a reentrada: chama o saque de novo no meio do envio
    }
}
