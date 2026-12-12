require("@nomicfoundation/hardhat-toolbox");
const { vars } = require("hardhat/config");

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
  networks: {
    sepolia: {
      url: vars.get("SEPOLIA_RPC_URL", ""),
      chainId: 11155111,
      accounts: vars.has("DEPLOYER_PRIVATE_KEY") ? [vars.get("DEPLOYER_PRIVATE_KEY")] : [],
    },
  },
};
