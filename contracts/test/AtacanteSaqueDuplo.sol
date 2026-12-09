// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IPixelWar {
    function conquistarBandeira(uint256 tokenId, uint8 novaFaccao) external payable;
    function sacarRecompensas() external;
}

/// @dev Usado so nos testes: no meio do primeiro saque (dentro do receive), tenta sacar de novo
///      UMA vez. Se o contrato alvo for vulneravel, a segunda retirada funciona e o atacante recebe
///      o saldo duas vezes. Se for protegido, a reentrada falha, o primeiro saque termina normalmente
///      e `reentradaFalhou` fica true.
contract AtacanteSaqueDuplo {
    IPixelWar public immutable jogo;
    uint256 public entradas;        // quantas vezes o receive rodou
    bool public reentradaFalhou;    // a segunda retirada foi recusada?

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
        entradas++;
        if (entradas == 1) {
            // a reentrada: chama o saque de novo antes de o primeiro terminar. try/catch para que a
            // recusa nao derrube o primeiro saque; assim o teste ve o que de fato aconteceu.
            try jogo.sacarRecompensas() {} catch {
                reentradaFalhou = true;
            }
        }
    }
}
