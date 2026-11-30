import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdminPage } from "@/server/analytics/guard";
import { LIVE_WINDOW_MS, parseRange, resolveRange, type CountRow, type Range, type RangeKey } from "@/server/analytics/queries";
import { Button } from "@/ui/Button";
import { Container } from "@/ui/Container";
import { ErrorState } from "@/ui/ErrorState";
import { formatPercent } from "@/ui/format";
import { LinkTabs } from "@/ui/LinkTabs";
import { SectionBoundary } from "@/ui/SectionBoundary";
import { LoadingRegion, Skeleton, SkeletonText } from "@/ui/Skeleton";
import { StatusMark } from "@/ui/StatusMark";
import { AdminHeader } from "./AdminHeader";
import { attempt, loadOverview, type Overview } from "./data";
import { countryName, formatDayTime, formatDuration, formatMs, place, trend } from "./format";
import { OnChainPanel } from "./OnChainPanel";
import { count, CountTable, Panel, Quiet, Stat } from "./Panel";
import { TrafficChart } from "./TrafficChart";

const RANGE_LABEL: Record<RangeKey, string> = { today: "Today", "7d": "7 days", "30d": "30 days", all: "All time" };
const PREVIOUS_LABEL: Record<RangeKey, string> = { today: "yesterday to this time", "7d": "the 7 days before", "30d": "the 30 days before", all: "" };

export function PanelSkeleton({ label, lines = 6 }: { label: string; lines?: number }) {
  return (
    <LoadingRegion label={label} className="rounded-doc bg-sheet p-5 shadow-sheet sm:p-8">
      <Skeleton className="mb-5 h-7 w-48" />
      <SkeletonText lines={lines} />
    </LoadingRegion>
  );
}

export function DashboardSkeleton() {
  return (
    <Container width="wide" className="flex flex-col gap-6 py-10">
      <Skeleton className="h-12 w-80 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <PanelSkeleton label="Loading who is on the site now" />
        <PanelSkeleton label="Loading the chain" />
      </div>
      <PanelSkeleton label="Loading the headline numbers" lines={3} />
      <PanelSkeleton label="Loading traffic" lines={8} />
    </Container>
  );
}

function rangeFromParams(params: Record<string, string | string[] | undefined>): RangeKey {
  const raw = params.range;
  return parseRange(Array.isArray(raw) ? raw[0] : raw);
}

/** The whole signed-in dashboard. Reads the cookie, so it always renders per request inside a Suspense boundary. */
export async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  await requireAdminPage();
  const key = rangeFromParams(await searchParams);
  const now = new Date();
  const range = resolveRange(key, now);
  const result = await attempt("overview", () => loadOverview(range, now));

  return (
    <>
      <AdminHeader signedIn />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container width="wide" className="flex flex-col gap-6 pt-8 pb-16 sm:pt-10">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-3xl text-ink sm:text-4xl">Who is here, and what they do</h1>
                <p className="text-sm text-ink-soft">
                  Counted at {formatDayTime(now.getTime())}. Times are IST. Visitors who send Do Not Track or Global Privacy Control are never counted.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ExportLink href={`/api/admin/export?range=${key}&kind=sessions`}>Sessions CSV</ExportLink>
                <ExportLink href={`/api/admin/export?range=${key}&kind=events`}>Events CSV</ExportLink>
              </div>
            </div>
            <LinkTabs
              label="Time range"
              current={`/admin?range=${key}`}
              items={(Object.keys(RANGE_LABEL) as RangeKey[]).map((k) => ({ href: `/admin?range=${k}`, label: RANGE_LABEL[k] }))}
            />
          </div>

          {result.ok ? (
            <Overview data={result.data} range={range} />
          ) : (
            <Panel title="Analytics did not load">
              <ErrorState title={result.message} action={<Button href={`/admin?range=${key}`} variant="quiet">Try again</Button>}>
                {result.action}
              </ErrorState>
            </Panel>
          )}
        </Container>
      </main>
    </>
  );
}

/** A plain download link: a Next Link would prefetch the export and run its queries for nothing. */
function ExportLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      download
      className="inline-flex min-h-11 items-center gap-2 rounded-doc border border-rule px-4 text-base text-ink transition-colors hover:border-ink hover:bg-paper-deep"
    >
      {children}
    </a>
  );
}

function Overview({ data, range }: { data: Overview; range: Range }) {
  const { current, previous } = data;
  const prev = (pick: (h: NonNullable<typeof previous>) => number) => (previous ? pick(previous) : null);
  const compare = range.key === "all" ? "Nothing to compare with" : `Against ${PREVIOUS_LABEL[range.key]}`;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <LiveNow data={data} />
        <SectionBoundary title="The chain could not be read">
          <Suspense fallback={<PanelSkeleton label="Reading the chain" lines={7} />}>
            <OnChainPanel />
          </Suspense>
        </SectionBoundary>
      </div>

      <Panel
        id="headline"
        title="Headline numbers"
        note={`${compare}. ${data.bots > 0 ? `${count(data.bots)} bot sessions left out.` : "No bot sessions in this range."}`}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
          <Stat label="Visitors" value={count(current.visitors)} trend={trend(current.visitors, prev((h) => h.visitors))} />
          <Stat label="Sessions" value={count(current.sessions)} trend={trend(current.sessions, prev((h) => h.sessions))} />
          <Stat label="Pageviews" value={count(current.pageviews)} trend={trend(current.pageviews, prev((h) => h.pageviews))} />
          <Stat label="Engaged time per session" value={formatDuration(current.engagedPerSession)} trend={trend(current.engagedPerSession, prev((h) => h.engagedPerSession))} />
          <Stat
            label="Bounce rate"
            value={formatPercent(current.bounceRate)}
            trend={previous && previous.sessions > 0 ? trend(current.bounceRate, previous.bounceRate, "share") : trend(current.sessions, prev((h) => h.sessions))}
            invert
          />
          <Stat label="Returning visitors" value={count(current.returningVisitors)} trend={trend(current.returningVisitors, prev((h) => h.returningVisitors))} />
        </dl>
      </Panel>

      <Panel id="traffic" title="Traffic over time">
        {data.points.length === 0 || data.points.every((p) => p.pageviews === 0) ? (
          <Quiet>No pageviews in this range yet.</Quiet>
        ) : (
          <TrafficChart points={data.points} bucket={range.bucket} />
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <FunnelPanel data={data} />
        <Panel id="events" title="Named events" note="Every track() call, with how many sessions sent it.">
          <CountTable
            caption="Event"
            rows={data.events}
            rowKey={(r) => r.name}
            label={(r) => <span className="font-mono text-xs">{r.name}</span>}
            weight={(r) => r.count}
            columns={[
              { header: "Count", cell: (r) => count(r.count), numeric: true },
              { header: "Sessions", cell: (r) => count(r.sessions), numeric: true },
              { header: "Last", cell: (r) => formatDayTime(r.lastAt) },
            ]}
            empty="No named events in this range yet."
          />
        </Panel>
      </div>

      <Panel id="pages" title="Pages" note="Engaged time counts only while the tab is visible and focused. Exits are sessions whose last page this was.">
        <CountTable
          caption="Page"
          rows={data.pageRows}
          rowKey={(r) => r.path}
          label={(r) => <span className="font-mono text-xs">{r.path}</span>}
          weight={(r) => r.views}
          columns={[
            { header: "Views", cell: (r) => count(r.views), numeric: true },
            { header: "Visitors", cell: (r) => count(r.visitors), numeric: true },
            { header: "Engaged", cell: (r) => formatDuration(r.avgEngagedMs), numeric: true },
            { header: "Scroll", cell: (r) => `${Math.round(r.avgScroll)}%`, numeric: true },
            { header: "Exits", cell: (r) => count(r.exits), numeric: true },
          ]}
          empty="No pageviews in this range yet."
        />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="sources" title="Sources" note="The site a session came from, and utm tags when a link carried them.">
          <Breakdown caption="Referrer" rows={data.referrers} empty="No sessions in this range yet." />
          <Breakdown caption="Campaign" rows={data.campaigns} empty="No tagged links used in this range." />
        </Panel>
        <Panel id="geo" title="Geography" note="From Vercel's IP location, resolved at the edge. The IP itself is never stored.">
          <Breakdown caption="Country" rows={data.countries} label={(r) => countryName(r.label)} empty="No sessions in this range yet." />
          <Breakdown caption="City" rows={data.cities} empty="No sessions in this range yet." />
        </Panel>
      </div>

      <Panel id="tech" title="Technology">
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
          <Breakdown caption="Device" rows={data.tech.devices} empty="No sessions yet." />
          <Breakdown caption="Operating system" rows={data.tech.systems} empty="No sessions yet." />
          <Breakdown caption="Browser" rows={data.tech.browsers} empty="No sessions yet." />
          <Breakdown caption="Screen" rows={data.tech.screens} empty="No sessions yet." />
          <Breakdown caption="Language" rows={data.tech.languages} empty="No sessions yet." />
          <Breakdown caption="Time zone" rows={data.tech.timezones} empty="No sessions yet." />
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="errors" title="JavaScript errors" note="First line of the message only, with anything that looks like a key or signature masked.">
          <CountTable
            caption="Message"
            rows={data.errors}
            rowKey={(r) => `${r.message}|${r.path}`}
            label={(r) => (
              <span className="flex flex-col">
                <span className="truncate">{r.message}</span>
                <span className="font-mono text-xs text-ink-faint">{r.path}</span>
              </span>
            )}
            weight={(r) => r.count}
            columns={[
              { header: "Count", cell: (r) => count(r.count), numeric: true },
              { header: "Last seen", cell: (r) => formatDayTime(r.lastAt) },
            ]}
            empty="No JavaScript errors in this range."
          />
        </Panel>
        <Panel id="vitals" title="Web vitals" note="75th percentile per page. Good is LCP under 2.5 s, INP under 200 ms, CLS under 0.1.">
          <CountTable
            caption="Page"
            rows={data.vitalRows}
            rowKey={(r) => r.path}
            label={(r) => <span className="font-mono text-xs">{r.path}</span>}
            weight={(r) => r.samples}
            columns={[
              { header: "LCP", cell: (r) => <Vital value={r.LCP} good={2500} poor={4000} format={formatMs} />, numeric: true },
              { header: "INP", cell: (r) => <Vital value={r.INP} good={200} poor={500} format={formatMs} />, numeric: true },
              { header: "CLS", cell: (r) => <Vital value={r.CLS} good={100} poor={250} format={(v) => (v === null ? "None yet" : (v / 1000).toFixed(2))} />, numeric: true },
              { header: "TTFB", cell: (r) => <Vital value={r.TTFB} good={800} poor={1800} format={formatMs} />, numeric: true },
              { header: "Samples", cell: (r) => count(r.samples), numeric: true },
            ]}
            empty="No web vitals in this range yet."
          />
        </Panel>
      </div>

      <SessionsPanel data={data} />
    </>
  );
}

function Vital({ value, good, poor, format }: { value: number | null; good: number; poor: number; format: (v: number | null) => string }) {
  if (value === null) return <span className="text-ink-faint">None</span>;
  const tone = value <= good ? "text-ledger-green" : value > poor ? "text-vermilion-ink" : "text-ink";
  return <span className={tone}>{format(value)}</span>;
}

function Breakdown({ caption, rows, empty, label }: { caption: string; rows: readonly CountRow[]; empty: string; label?: (row: CountRow) => string }) {
  return (
    <CountTable
      caption={caption}
      rows={rows}
      rowKey={(r) => r.label}
      label={(r) => (label ? label(r) : r.label)}
      weight={(r) => r.sessions}
      columns={[
        { header: "Sessions", cell: (r) => count(r.sessions), numeric: true },
        { header: "Visitors", cell: (r) => count(r.visitors), numeric: true },
      ]}
      empty={empty}
    />
  );
}

function LiveNow({ data }: { data: Overview }) {
  const minutes = LIVE_WINDOW_MS / 60_000;
  return (
    <Panel
      id="live"
      title="Live now"
      note={`Sessions active in the last ${minutes} minutes. Reload to refresh.`}
      aside={<StatusMark tone={data.live.length > 0 ? "live" : "neutral"}>{`${data.live.length} on the site`}</StatusMark>}
    >
      {data.live.length === 0 ? (
        <Quiet>Nobody has been active in the last {minutes} minutes.</Quiet>
      ) : (
        <ul className="flex flex-col">
          {data.live.map((s) => (
            <li key={s.id} className="border-b border-rule-soft last:border-b-0">
              <Link
                href={`/admin/sessions/${encodeURIComponent(s.id)}`}
                className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-2 hover:bg-paper-deep/60 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
              >
                <span className="col-start-1 row-start-1 truncate font-mono text-xs text-ink">{s.path ?? "No page yet"}</span>
                <span className="col-span-2 col-start-1 row-start-2 truncate text-sm text-ink-soft sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  {place(s.city, s.country)}, {s.device}, {s.browser}
                </span>
                <span className="col-start-2 row-start-1 text-right text-sm text-ink-soft tabular-nums sm:col-start-3">
                  {formatDuration(s.lastSeenAt - s.startedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function FunnelPanel({ data }: { data: Overview }) {
  const { steps, checkInMs } = data.steps;
  const first = steps[0]?.sessions ?? 0;
  const top = Math.max(...steps.map((s) => s.sessions), 1);
  return (
    <Panel
      id="funnel"
      title="Check-in funnel"
      note="Sessions that reached each step in this range. A judge often views the desk on a laptop and checks in on a phone, so steps can come from different devices."
    >
      <ol className="flex flex-col gap-3">
        {steps.map((step, i) => {
          const before = i > 0 ? steps[i - 1].sessions : null;
          return (
            <li key={step.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="text-ink">
                  {i + 1}. {step.label}
                </span>
                <span className="text-ink-soft tabular-nums">
                  <span className="font-medium text-ink">{count(step.sessions)}</span>
                  {before !== null ? ` · ${before > 0 ? formatPercent(step.sessions / before) : "0%"} of the step before` : ""}
                </span>
              </div>
              <div className="h-2 rounded-doc bg-paper-deep" aria-hidden="true">
                <div className="h-2 rounded-doc bg-chart-1" style={{ width: `${(step.sessions / top) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
      <dl className="grid grid-cols-3 gap-4 border-t border-rule-soft pt-4">
        <Stat label="Scan to stamp, median" value={formatMs(checkInMs.p50)} trend={null} hint={`${count(checkInMs.count)} timed`} />
        <Stat label="90th percentile" value={formatMs(checkInMs.p90)} trend={null} hint="From page open" />
        <Stat label="Slowest" value={formatMs(checkInMs.max)} trend={null} hint={first > 0 ? `${formatPercent(steps[2].sessions / first)} of landings` : "No landings yet"} />
      </dl>
    </Panel>
  );
}

function SessionsPanel({ data }: { data: Overview }) {
  return (
    <Panel id="sessions" title="Newest sessions" note="Up to 50, newest first. Open one to see every page, click and event in order.">
      {data.sessions.length === 0 ? (
        <Quiet>No sessions in this range yet.</Quiet>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <caption className="sr-only">Newest sessions</caption>
            <thead>
              <tr className="border-b border-ink text-ink-soft">
                {["Started", "Duration", "Pages", "Entry page", "Place", "Device", "Referrer", "Checked in"].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-3 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.sessions.map((s) => (
                <tr key={s.id} className="border-b border-rule-soft align-top hover:bg-paper-deep/50">
                  <th scope="row" className="py-2 pr-3 font-normal whitespace-nowrap">
                    <Link href={`/admin/sessions/${encodeURIComponent(s.id)}`} className="text-stamp-blue underline decoration-rule underline-offset-4 hover:decoration-current">
                      {formatDayTime(s.startedAt)}
                    </Link>
                  </th>
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-soft tabular-nums">{formatDuration(s.lastSeenAt - s.startedAt)}</td>
                  <td className="py-2 pr-3 text-ink-soft tabular-nums">{count(s.pages)}</td>
                  <td className="max-w-56 truncate py-2 pr-3 font-mono text-xs text-ink">{s.entryPath}</td>
                  <td className="py-2 pr-3 text-ink-soft">{place(s.city, s.country)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-soft">
                    {s.device}, {s.browser} on {s.os}
                  </td>
                  <td className="max-w-40 truncate py-2 pr-3 text-ink-soft">{s.referrer ?? "Direct"}</td>
                  <td className="py-2 pr-3">{s.checkedIn ? <StatusMark tone="live">Stamped</StatusMark> : <span className="text-ink-faint">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
