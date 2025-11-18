const sdk = require("@defillama/sdk");
import { sumSingleBalance } from "./src/adapters/peggedAssets/helper/generalUtil";
import { ChainBlocks, Balances, ChainContracts } from "./src/adapters/peggedAssets/peggedAsset.type";

const chainContracts: ChainContracts = {
  ethereum: {
    issued: ["0x4f8e5DE400DE08B164E7421B3EE387f461beCD1A"],
    bridgedFromBttc: ["0x3D7975EcCFc61a2102b08925CbBa0a4D4dBB6555"],
    reserves: ["0x9277a463A508F45115FdEaf22FfeDA1B16352433"],
    savings: ["0xFf77F6209239DEB2c076179499f2346b0032097f", "0xE789578252Cc026FfB3413a1104bA223fDeca500"],
  },
  bsc: {
    issued: ["0x45E51bc23D592EB2DBA86da3985299f7895d66Ba"],
    bridgedFromBttc: ["0x392004BEe213F1FF580C867359C246924f21E6Ad"],
    reserves: ["0xCa266910d92a313E5F9eb1AfFC462bcbb7d9c4A9"],
    savings: ["0x41F1402ab4d900115D1f16a14A3cF4BDF2F2705C", "0xF0c506e48383C1925c025ec9f4A9e1Dd94FF8b18"],
  },
};

async function consoleData(chain: string) {
    const func = await chainMinted(chain, 18);
    const funcOrigin = await chainMintedOrigin(chain, 18);
    const data = await func(0, 0, {});
    const dataOrigin = await funcOrigin(0, 0, {});
    console.log()
    console.log('============', chain);
    console.log('============OriginData', dataOrigin);
    console.log('============Data', data);
}

async function chainMintedOrigin(chain: string, decimals: number) {
  return async function (
    _timestamp: number,
    _ethBlock: number,
    _chainBlocks: ChainBlocks
  ) {
    let balances = {} as Balances;
    for (let issued of chainContracts[chain].issued) {
      const totalSupply = (
        await sdk.api.abi.call({
          abi: "erc20:totalSupply",
          target: issued,
          block: _chainBlocks?.[chain],
          chain: chain,
        })
      ).output;
      sumSingleBalance(
        balances,
        "peggedUSD",
        totalSupply / 10 ** decimals,
        "issued",
        false
      );
    }
    return balances;
  };
}

async function chainMinted(chain: string, decimals: number) {
  return async function (
    _timestamp: number,
    _ethBlock: number,
    _chainBlocks: ChainBlocks
  ) {
    let balances = {} as Balances;
    let totalSupply = 0;
    let dsr = 0;
    for (const [key, contractsArr] of Object.entries(chainContracts[chain])) {
      if (key === "issued") {
        let issued = contractsArr[0];
        totalSupply = (
          await sdk.api.abi.call({
            abi: "erc20:totalSupply",
            target: issued,
            block: _chainBlocks?.[chain],
            chain: chain,
          })
        ).output;
      }
      if (key === "savings") {
        let vat = contractsArr[0];
        let pot = contractsArr[1];
        dsr = (
          await sdk.api.abi.call({
            abi: {
              constant: true,
              inputs: [{ internalType: "address", name: "", type: "address" }],
              name: "usdd",
              outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
              payable: false,
              stateMutability: "view",
              type: "function",
            },
            target: vat,
            block: _chainBlocks?.[chain],
            chain: chain,
            params: [pot],
          })
        ).output;
      }
    }
    sumSingleBalance(
      balances,
      "peggedUSD",
      (Number(totalSupply) + Number(dsr) / 1e27) / 10 ** decimals,
      "issued",
      false
    );
    return balances;
  };
}

consoleData("ethereum");
consoleData("bsc");