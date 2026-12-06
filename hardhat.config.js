require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      evmVersion: "cancun", // OpenZeppelin 5.6 precisa disso
      // Sem o otimizador o contrato passa de 24.576 bytes (limite da EIP-170) e o deploy falha.
      // runs = quantas vezes se espera chamar cada funcao: 200 equilibra tamanho e gas por chamada.
      optimizer: { enabled: true, runs: 200 },
    },
  },
};
