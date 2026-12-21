module.exports = { solidity: '0.8.19', networks: { hardhat: { chainId: 4663, hardfork: 'shanghai',
  forking: { url: 'http://127.0.0.1:8546' }, chains: { 4663: { hardforkHistory: { shanghai: 0 } } },
  blockGasLimit: 100000000, allowUnlimitedContractSize: true, mining: { auto: true, interval: 0 } } } };
