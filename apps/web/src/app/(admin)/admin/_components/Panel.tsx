import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { formatCount } from "@/ui/format";
import { Sheet, SheetSection } from "@/ui/Sheet";
import type { Trend } from "./format";

/** One dashboard section: a sheet with a serif heading, an optional note and the content. */
export function Panel({ title, note, aside, className, children, id }: { title: string; note?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode; id?: string }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <Sheet as="section" aria-labelledby={headingId} className={cn("min-w-0", className)}>
      <SheetSection className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={headingId} className="font-display text-xl text-ink">
              {title}
            </h2>
            {note ? <p className="max-w-prose text-sm text-ink-soft">{note}</p> : null}
          </div>
          {aside}
        </div>
        {children}
      </SheetSection>
    </Sheet>
  );
}

/** Nothing recorded yet for this section and range. */
export function Quiet({ children }: { children: ReactNode }) {
  return <p className="border-t border-rule-soft pt-4 text-sm text-ink-faint">{children}</p>;
}

const trendTone: Record<Trend["direction"], string> = {
  up: "text-ledger-green",
  down: "text-vermilion-ink",
  flat: "text-ink-faint",
  new: "text-stamp-blue",
};

/** A headline figure with its movement against the previous period. `invert` when lower is better (bounce rate). */
export function Stat({ label, value, trend, invert = false, hint }: { label: string; value: string; trend: Trend | null; invert?: boolean; hint?: string }) {
  const direction = trend && invert && (trend.direction === "up" || trend.direction === "down") ? (trend.direction === "up" ? "down" : "up") : trend?.direction;
  return (
    <div className="flex min-w-0 flex-col gap-1 border-t border-ink pt-3">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-display text-3xl leading-none text-ink tabular-nums">{value}</dd>
      <dd className={cn("text-sm", direction ? trendTone[direction] : "text-ink-faint")}>
        {trend ? trend.text : (hint ?? "No earlier period")}
      </dd>
    </div>
  );
}

export interface CountColumn<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  numeric?: boolean;
  className?: string;
}

/**
 * A dense table whose first column carries a faint bar sized by `weight`, so the shape of the data reads at a
 * glance while every number stays exact.
 */
export function CountTable<Row>({
  caption,
  rows,
  rowKey,
  label,
  weight,
  columns,
  empty,
}: {
  caption: string;
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  label: (row: Row) => ReactNode;
  weight: (row: Row) => number;
  columns: readonly CountColumn<Row>[];
  empty: string;
}) {
  if (rows.length === 0) return <Quiet>{empty}</Quiet>;
  const max = Math.max(...rows.map(weight), 1);
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[20rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-ink text-ink-soft">
            <th scope="col" className="py-2 pr-4 font-medium">
              {caption}
            </th>
            {columns.map((column) => (
              <th key={column.header} scope="col" className={cn("py-2 pl-3 font-medium whitespace-nowrap", column.numeric && "text-right", column.className)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-rule-soft">
              <th scope="row" className="relative py-2 pr-4 font-normal text-ink">
                <span aria-hidden="true" className="absolute inset-y-1 left-0 rounded-doc bg-chart-1/12" style={{ width: `${(weight(row) / max) * 100}%` }} />
                <span className="relative block max-w-[28rem] truncate pl-2">{label(row)}</span>
              </th>
              {columns.map((column) => (
                <td key={column.header} className={cn("py-2 pl-3 whitespace-nowrap text-ink-soft", column.numeric && "text-right tabular-nums", column.className)}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const count = (value: number) => formatCount(Math.round(value));
