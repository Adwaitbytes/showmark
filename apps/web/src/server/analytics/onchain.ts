import "server-only";

import { getAddress, isAddressEqual, type Address } from "viem";
import type { Traction } from "@/lib/api/types";
import { addresses, isDeployed } from "@/lib/chain/addresses";
import { registryAbi } from "@/lib/chain/abi";
import { publicClient } from "@/lib/chain/clients";
import { judgesDeskEventId } from "@/lib/copy/site";
import { log } from "../log";
import { getCampaign, getEvent, getTraction } from "../queries";
import { withTimeout } from "../timeout";

// The on-chain panel of the dashboard, read live through the same paths the public pages use. Each read fails on
// its own: a slow RPC shows "could not read" for that line instead of hiding the panel.

export const RELAYER_ADDRESS: Address = "0xAaca310b66413Ebbf240b59dFE75Fb873d903660";
export const DEPLOYER_ADDRESS: Address = "0xA8C849C243BA940102d2deB99971e4c713411926";
export const TEAM_SAFE_ADDRESS: Address = "0x0807AEdb08DC7c7A998CC7828E161859b7931FdE";

export type Read<T> = { ok: true; value: T } | { ok: false };

async function attempt<T>(label: string, work: () => Promise<T>): Promise<Read<T>> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    log.warn("admin.onchain_read_failed", { label, error });
    return { ok: false };
  }
}

export interface DeskPool {
  campaignId: string;
  name: string;
  token: Address;
  symbol: "QIE" | "QUSDC";
  balance: string;
}

export interface OnChainPanel {
  deployed: boolean;
  traction: Read<Traction>;
  deskEventId: string | null;
  deskPools: Read<DeskPool[]>;
  relayerBalance: Read<bigint>;
  deployerBalance: Read<bigint>;
  registry: Address;
  owner: Read<{ owner: Address; pendingOwner: Address | null; isSafe: boolean; safeNominated: boolean }>;
}

export async function readOnChainPanel(): Promise<OnChainPanel> {
  const deskEventId = judgesDeskEventId();
  const deployed = isDeployed();
  const [traction, deskPools, relayerBalance, deployerBalance, owner] = await Promise.all([
    attempt("traction", getTraction),
    attempt("desk_pools", async () => {
      if (!deskEventId || !deployed) return [];
      const event = await getEvent(deskEventId);
      if (!event) return [];
      const details = await Promise.all(event.campaigns.map((c) => getCampaign(c.id)));
      return details
        .filter((c) => c !== null)
        .map((c) => ({ campaignId: c.id, name: c.name, token: c.token, symbol: c.tokenSymbol, balance: c.balance }));
    }),
    attempt("relayer_balance", () => withTimeout(publicClient.getBalance({ address: RELAYER_ADDRESS }), "admin.relayer_balance")),
    attempt("deployer_balance", () => withTimeout(publicClient.getBalance({ address: DEPLOYER_ADDRESS }), "admin.deployer_balance")),
    attempt("registry_owner", async () => {
      if (!deployed) throw new Error("Registry is not deployed on this network");
      const [current, pending] = await Promise.all([
        withTimeout(publicClient.readContract({ address: addresses.registry, abi: registryAbi, functionName: "owner" }), "admin.registry_owner"),
        withTimeout(publicClient.readContract({ address: addresses.registry, abi: registryAbi, functionName: "pendingOwner" }), "admin.registry_pending_owner"),
      ]);
      const pendingOwner = /^0x0{40}$/i.test(pending) ? null : getAddress(pending);
      return {
        owner: getAddress(current),
        pendingOwner,
        isSafe: isAddressEqual(current, TEAM_SAFE_ADDRESS),
        safeNominated: pendingOwner !== null && isAddressEqual(pendingOwner, TEAM_SAFE_ADDRESS),
      };
    }),
  ]);
  return { deployed, traction, deskEventId, deskPools, relayerBalance, deployerBalance, registry: addresses.registry, owner };
}
