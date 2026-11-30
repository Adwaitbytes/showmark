import { connection } from "next/server";
import type { ReactNode } from "react";
import { activeChain, explorerAddress } from "@/lib/chain/chains";
import { DEPLOYER_ADDRESS, readOnChainPanel, RELAYER_ADDRESS, TEAM_SAFE_ADDRESS, type Read } from "@/server/analytics/onchain";
import { Amount } from "@/ui/Amount";
import { formatCount, shortAddress } from "@/ui/format";
import { Ledger, LedgerRow } from "@/ui/Ledger";
import { StatusMark } from "@/ui/StatusMark";
import { Panel } from "./Panel";

function ExplorerLink({ address, children }: { address: string; children?: ReactNode }) {
  return (
    <a href={explorerAddress(address)} target="_blank" rel="noopener noreferrer" className="font-mono text-sm text-stamp-blue underline decoration-rule underline-offset-4 hover:decoration-current">
      {children ?? shortAddress(address)}
      <span className="sr-only"> (opens the explorer in a new tab)</span>
    </a>
  );
}

function value<T>(read: Read<T>, render: (v: T) => ReactNode): ReactNode {
  return read.ok ? render(read.value) : <span className="text-vermilion-ink">Could not read</span>;
}

/** Live reads from the chain the app runs on: traction, the judges' desk pool, gas wallets and registry ownership. */
export async function OnChainPanel() {
  await connection();
  const panel = await readOnChainPanel();
  const t = panel.traction;
  const checkIns = t.ok ? t.value.daily.reduce((sum, d) => sum + d.checkIns, 0) : 0;
  const settlements = t.ok ? t.value.daily.reduce((sum, d) => sum + d.settlements, 0) : 0;

  return (
    <Panel id="chain" title={`On chain, ${activeChain.name}`} note="Read live through the same indexer and RPC the public pages use.">
      <Ledger label="On-chain figures">
        <LedgerRow label="Verified attendees" value={value(t, (v) => formatCount(v.verifiedAttendees))} note="Unique passes with a check-in" />
        <LedgerRow label="Check-ins, last 30 days" value={t.ok ? formatCount(checkIns) : value(t, () => null)} />
        <LedgerRow label="Settlements, last 30 days" value={t.ok ? formatCount(settlements) : value(t, () => null)} />
        <LedgerRow
          label="Judges' desk pool"
          value={value(panel.deskPools, (pools) =>
            pools.length === 0 ? (
              <span className="text-ink-faint">{panel.deskEventId ? "No paying pool" : "Desk not configured"}</span>
            ) : (
              <span className="flex flex-col items-end gap-0.5">
                {pools.map((pool) => (
                  <Amount key={pool.campaignId} value={pool.balance} symbol={pool.symbol} />
                ))}
              </span>
            ),
          )}
          note={panel.deskEventId ? `Event ${panel.deskEventId}, balance left in escrow` : undefined}
        />
        <LedgerRow label="Relayer gas" value={value(panel.relayerBalance, (v) => <Amount value={v.toString()} symbol="QIE" />)} note={<ExplorerLink address={RELAYER_ADDRESS} />} />
        <LedgerRow label="Deployer" value={value(panel.deployerBalance, (v) => <Amount value={v.toString()} symbol="QIE" />)} note={<ExplorerLink address={DEPLOYER_ADDRESS} />} />
        <LedgerRow
          label="Registry owner"
          value={value(panel.owner, (o) =>
            o.isSafe ? <StatusMark tone="live">Team Safe</StatusMark> : <StatusMark tone="attention">Pending acceptance</StatusMark>,
          )}
          note={
            panel.owner.ok ? (
              <span className="flex flex-col items-end gap-0.5">
                <span>
                  Owner <ExplorerLink address={panel.owner.value.owner} />
                </span>
                {!panel.owner.value.isSafe ? (
                  <span>
                    Safe <ExplorerLink address={TEAM_SAFE_ADDRESS} />
                    {panel.owner.value.safeNominated ? " is nominated and has not accepted" : " is not nominated yet"}
                  </span>
                ) : null}
              </span>
            ) : (
              <ExplorerLink address={panel.registry} />
            )
          }
        />
      </Ledger>
    </Panel>
  );
}
