import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { requireAdminPage } from "@/server/analytics/guard";
import { getSession, sessionTimeline, type SessionSummary, type TimelineItem } from "@/server/analytics/queries";
import { getDatabase } from "@/server/db/client";
import { AddressChip } from "@/ui/AddressChip";
import { Button } from "@/ui/Button";
import { Container } from "@/ui/Container";
import { EmptyState } from "@/ui/EmptyState";
import { ErrorState } from "@/ui/ErrorState";
import { formatCount } from "@/ui/format";
import { Ledger, LedgerRow } from "@/ui/Ledger";
import { StatusMark } from "@/ui/StatusMark";
import { AdminHeader } from "../../_components/AdminHeader";
import { DashboardSkeleton } from "../../_components/Dashboard";
import { attempt } from "../../_components/data";
import { formatClock, formatDayTime, formatDuration, formatMs, place } from "../../_components/format";
import { Panel, Quiet } from "../../_components/Panel";

export const metadata: Metadata = { title: "Session" };

const SESSION_ID = /^[A-Za-z0-9_-]{8,40}$/;

const KIND_LABEL: Record<string, string> = { pageview: "Page", click: "Click", event: "Event", error: "Error", vital: "Vital" };
const KIND_TONE: Record<string, string> = {
  pageview: "border-ink text-ink",
  click: "border-rule text-ink-soft",
  event: "border-stamp-blue text-stamp-blue",
  error: "border-vermilion-ink text-vermilion-ink",
  vital: "border-rule text-ink-faint",
};

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";
}

function describe(item: TimelineItem): ReactNode {
  const props = item.props ?? {};
  switch (item.kind) {
    case "pageview":
      return (
        <>
          <span className="font-mono text-xs text-ink">{item.path}</span>
          <span className="text-ink-soft">
            {" "}
            engaged {formatDuration(item.ms ?? 0)}, scrolled {item.scroll ?? 0}%
          </span>
        </>
      );
    case "click":
      return (
        <>
          {text(props.role) === "link" ? "Link" : "Button"} <q className="text-ink">{text(props.label) || "No label"}</q>
          {props.href ? <span className="font-mono text-xs text-ink-soft"> to {text(props.href)}</span> : null}
        </>
      );
    case "event": {
      const pairs = Object.entries(props).map(([k, v]) => `${k} ${text(v)}`);
      return (
        <>
          <span className="font-mono text-xs text-ink">{item.name}</span>
          {pairs.length > 0 ? <span className="text-ink-soft"> {pairs.join(", ")}</span> : null}
          {item.ms !== null ? <span className="text-ink-soft"> in {formatMs(item.ms)}</span> : null}
        </>
      );
    }
    case "error":
      return <span className="text-ink">{text(props.message)}</span>;
    case "vital":
      return (
        <span className="text-ink-soft">
          {item.name} {item.name === "CLS" ? ((item.ms ?? 0) / 1000).toFixed(2) : formatMs(item.ms)}
        </span>
      );
    default:
      return item.name;
  }
}

function Facts({ session }: { session: SessionSummary }) {
  return (
    <Ledger label="Session facts">
      <LedgerRow label="Started" value={formatDayTime(session.startedAt)} />
      <LedgerRow label="Last active" value={formatDayTime(session.lastSeenAt)} note={formatDuration(session.lastSeenAt - session.startedAt)} />
      <LedgerRow label="Pages" value={formatCount(session.pages)} note={`${formatDuration(session.engagedMs)} engaged`} />
      <LedgerRow label="Entry page" value={<span className="font-mono text-xs">{session.entryPath}</span>} />
      <LedgerRow label="Place" value={place(session.city, session.country)} note={session.region ? `Region ${session.region}` : undefined} />
      <LedgerRow label="Device" value={`${session.device}, ${session.browser} on ${session.os}`} note={session.screen ? `Screen ${session.screen}` : undefined} />
      <LedgerRow label="Language" value={session.language ?? "Unknown"} note={session.timezone ?? undefined} />
      <LedgerRow label="Came from" value={session.referrer ?? "Direct"} note={session.utm ?? undefined} />
      <LedgerRow label="Checked in" value={session.checkedIn ? <StatusMark tone="live">Stamped</StatusMark> : "No"} />
      <LedgerRow label="Wallet" value={session.wallet ? <AddressChip address={session.wallet} /> : "None connected"} />
      <LedgerRow label="Visitor" value={<span className="font-mono text-xs">{session.visitorId}</span>} note={session.isBot ? "Flagged as a bot" : undefined} />
    </Ledger>
  );
}

async function SessionView({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  await connection();
  const { id } = await params;
  const back = (
    <Button href="/admin" variant="quiet">
      Back to the dashboard
    </Button>
  );
  const result = SESSION_ID.test(id)
    ? await attempt("session", async () => {
        const { db } = getDatabase();
        const [session, timeline] = await Promise.all([getSession(db, id), sessionTimeline(db, id)]);
        return { session, timeline };
      })
    : ({ ok: true, data: { session: null, timeline: [] } } as const);

  let body: ReactNode;
  if (!result.ok) {
    body = (
      <Panel title="This session did not load">
        <ErrorState title={result.message} action={back}>
          {result.action}
        </ErrorState>
      </Panel>
    );
  } else if (!result.data.session) {
    body = (
      <Panel title="Session">
        <EmptyState title="No session with this id" action={back}>
          It may be older than 180 days, or the link was cut short.
        </EmptyState>
      </Panel>
    );
  } else {
    const { session, timeline } = result.data;
    body = (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Panel title="Who and where">
          <Facts session={session} />
        </Panel>
        <Panel title="Timeline" note={`${formatCount(timeline.length)} items in the order they happened. Times are IST.`}>
          {timeline.length === 0 ? (
            <Quiet>Nothing recorded in this session yet.</Quiet>
          ) : (
            <ol className="flex flex-col">
              {timeline.map((item) => (
                <li key={item.id} className="grid grid-cols-[4.5rem_4rem_minmax(0,1fr)] items-baseline gap-3 border-b border-rule-soft py-2 text-sm last:border-b-0">
                  <time dateTime={new Date(item.at).toISOString()} className="text-ink-faint tabular-nums">
                    {formatClock(item.at)}
                  </time>
                  <span className={`inline-flex w-fit rounded-pill border px-2 text-xs ${KIND_TONE[item.kind] ?? "border-rule text-ink-soft"}`}>{KIND_LABEL[item.kind] ?? item.kind}</span>
                  <span className="min-w-0 break-words">{describe(item)}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    );
  }

  return (
    <>
      <AdminHeader signedIn />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container width="wide" className="flex flex-col gap-6 pt-8 pb-16 sm:pt-10">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
            <Link href="/admin" className="underline decoration-rule underline-offset-4 hover:text-ink">
              Dashboard
            </Link>{" "}
            / Session
          </nav>
          <h1 className="font-display text-3xl text-ink">
            Session <span className="font-mono text-lg text-ink-soft">{SESSION_ID.test(id) ? id : "unknown"}</span>
          </h1>
          {body}
        </Container>
      </main>
    </>
  );
}

export default function SessionPage({ params }: PageProps<"/admin/sessions/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <AdminHeader signedIn={false} />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            <DashboardSkeleton />
          </main>
        </>
      }
    >
      <SessionView params={params} />
    </Suspense>
  );
}
