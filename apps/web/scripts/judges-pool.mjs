// Replaces the Judges' desk pool: closes the current campaign (so it stops paying) and opens a new team-funded
// campaign for the same event with a new amount per check-in. A campaign's amount is fixed at creation by design,
// so changing the reward always means a new campaign. The closed campaign's balance is refundable to the sponsor
// three days after closing (SETTLE_GRACE).
// Usage: node apps/web/scripts/judges-pool.mjs <chainId> <eventId> <oldCampaignId> <amountPerCheckInQie> <depositQie>
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseEther, zeroAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const [chainArg, eventArg, oldArg, amountArg, depositArg] = process.argv.slice(2);
const chainId = Number(chainArg);
if (chainId !== 1990 && chainId !== 1983) throw new Error("usage: judges-pool.mjs <1990|1983> <eventId> <oldCampaignId> <amountQie> <depositQie>");
const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) throw new Error("DEPLOYER_PRIVATE_KEY must be set");

const root = new URL("../../../", import.meta.url);
const dep = JSON.parse(readFileSync(new URL(`packages/contracts/deployments/${chainId}.json`, root), "utf8"));
const vaultAbi = JSON.parse(readFileSync(new URL("packages/contracts/abi/CampaignVault.json", root), "utf8"));
const rpc = chainId === 1990 ? "https://rpc1mainnet.qie.digital" : "https://rpc1testnet.qie.digital";
const chain = { id: chainId, name: `QIE ${chainId}`, nativeCurrency: { name: "QIE", symbol: "QIE", decimals: 18 }, rpcUrls: { default: { http: [rpc] } } };
const account = privateKeyToAccount(key);
const pub = createPublicClient({ chain, transport: http() });
const wallet = createWalletClient({ chain, account, transport: http() });

async function send(functionName, args, value) {
  const { request, result } = await pub.simulateContract({ address: dep.vault, abi: vaultAbi, functionName, args, value, account });
  // QIE's load-balanced RPC can estimate against a block-old state, so leave generous headroom.
  const hash = await wallet.writeContract({ ...request, gas: (request.gas ?? 500_000n) * 2n });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${functionName} reverted: ${hash}`);
  console.log(`${functionName} ${hash}`);
  return result;
}

const eventId = BigInt(eventArg);
await send("closeCampaign", [BigInt(oldArg)]);
const now = (await pub.getBlock()).timestamp;
const end = 1797120000n; // 13 Dec 2026 00:00 UTC, same window as the desk event
const deposit = parseEther(depositArg);
const campaignId = await send("createCampaign", [{
  token: zeroAddress, pricing: 0, amountPerPresence: parseEther(amountArg), attendeeShareBps: 8000, minProofMode: 1, requireQieId: false,
  startsAt: now - 60n, endsAt: end, maxPerEvent: 0, maxTotal: 0, openToBonded: false, minBond: 0n,
  metadata: JSON.stringify({ v: 1, name: "Judges' desk pool", sponsor: "Showmark team", description: "Team-funded pool for the Judges' desk." }),
}, deposit], deposit);
await send("approveEvents", [campaignId, [eventId]]);
console.log(`NEW_CAMPAIGN_ID=${campaignId}`);
