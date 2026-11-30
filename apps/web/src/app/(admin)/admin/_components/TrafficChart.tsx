import type { TrafficPoint } from "@/server/analytics/queries";
import { DISPLAY_TIME_ZONE_LABEL, formatCount } from "@/ui/format";
import { formatBucket } from "./format";

function niceCeiling(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * power >= value) ?? 10;
  return step * power;
}

const WIDTH = 1000;
const HEIGHT = 240;

/**
 * Pageviews as green columns and visitors as a stamp-blue line, one point per hour (today) or day. The SVG is
 * decorative; the table under it carries every number for keyboard and screen reader users.
 */
export function TrafficChart({ points, bucket }: { points: readonly TrafficPoint[]; bucket: "hour" | "day" }) {
  const max = niceCeiling(Math.max(...points.map((p) => p.pageviews), 1));
  const slot = WIDTH / Math.max(points.length, 1);
  const barWidth = Math.max(1, slot * 0.62);
  const y = (value: number) => HEIGHT - (value / max) * HEIGHT;
  const line = points.map((p, i) => `${(i + 0.5) * slot},${y(p.visitors)}`).join(" ");
  const labelled = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);

  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
        <span>
          Per {bucket} in {DISPLAY_TIME_ZONE_LABEL}. Bots are left out.
        </span>
        <span className="flex gap-5" aria-hidden="true">
          <span className="inline-flex items-center gap-2">
            <span className="size-2.5 rounded-doc bg-chart-2" />
            Pageviews
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 bg-chart-1" />
            Visitors
          </span>
        </span>
      </figcaption>
      <div className="grid grid-cols-[2.5rem_1fr] gap-x-3" aria-hidden="true">
        <div className="relative h-56 sm:h-64">
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 font-mono text-xs text-ink-faint" style={{ bottom: `${(tick / max) * 100}%`, transform: "translateY(50%)" }}>
              {formatCount(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-56 sm:h-64">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            {[0.5, 1].map((f) => (
              <line key={f} x1={0} x2={WIDTH} y1={HEIGHT * (1 - f)} y2={HEIGHT * (1 - f)} className="stroke-rule-soft" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {points.map((p, i) => (
              <rect
                key={p.at}
                x={i * slot + (slot - barWidth) / 2}
                y={y(p.pageviews)}
                width={barWidth}
                height={HEIGHT - y(p.pageviews)}
                className="fill-chart-2 opacity-80"
              />
            ))}
            <line x1={0} x2={WIDTH} y1={HEIGHT} y2={HEIGHT} className="stroke-ink-soft" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {points.length > 1 ? (
              <polyline points={line} fill="none" className="stroke-chart-1" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            ) : null}
          </svg>
        </div>
        <div />
        <div className="relative mt-2 h-4">
          {points.map((p, i) =>
            labelled.has(i) ? (
              <span
                key={p.at}
                className="absolute font-mono text-xs whitespace-nowrap text-ink-faint"
                style={{ left: `${((i + 0.5) / points.length) * 100}%`, transform: i === 0 ? "none" : i === points.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}
              >
                {formatBucket(p.at, bucket)}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <details className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink">
          Show the numbers as a table
        </summary>
        <div className="max-h-80 overflow-y-auto">
          <table className="mt-3 w-full max-w-md text-left">
            <caption className="sr-only">Visitors and pageviews per {bucket}</caption>
            <thead>
              <tr className="border-b border-ink text-ink-soft">
                <th scope="col" className="py-2 font-medium">
                  {bucket === "hour" ? "Hour" : "Day"}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Visitors
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Pageviews
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {points.map((p) => (
                <tr key={p.at} className="border-b border-rule-soft">
                  <th scope="row" className="py-1.5 font-normal text-ink-soft">
                    {formatBucket(p.at, bucket)}
                  </th>
                  <td className="py-1.5 text-right">{formatCount(p.visitors)}</td>
                  <td className="py-1.5 text-right">{formatCount(p.pageviews)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
