require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: {
    version: "0.8.28",
    settings: { evmVersion: "cancun" }, // OpenZeppelin 5.6 precisa disso
  },
};
