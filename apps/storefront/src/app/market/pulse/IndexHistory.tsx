import type { DerivedMarketSource } from "@cambridge-tcg/data-spec";
import type { DerivedPage, IndexEntry } from "@/lib/data-api/reads";

type Point = IndexEntry["point"];

const dayNumber = (date: string) => Date.parse(date) / 86_400_000;
/** "27 December 2026". A calendar date, so read in UTC: the shared formatDate uses
 * the server's own zone, and west of Greenwich that is the day before. */
const LONG_DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const inWords = (date: string) => LONG_DATE.format(new Date(date));
const oneDecimal = (level: string) => Number(level).toFixed(1);

/** Round levels to draw lines at. At least five points apart, so that a small
 * move never fills the chart and looks like a big one. */
function levelTicks(levels: readonly number[]): number[] {
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  const step = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(
    (size) => Math.ceil(max / size) - Math.floor(min / size) <= 4,
  ) ?? 1000;
  const low = Math.floor(min / step);
  const high = Math.max(Math.ceil(max / step), low + 1);
  return Array.from({ length: high - low + 1 }, (_, i) => (low + i) * step);
}

/** Runs of consecutive days: the line breaks wherever a day has no level. */
function consecutiveRuns(points: readonly Point[]): Point[][] {
  const runs: Point[][] = [];
  for (const point of points) {
    const run = runs.at(-1);
    if (run && dayNumber(point.asOf) - dayNumber(run.at(-1)!.asOf) === 1) run.push(point);
    else runs.push([point]);
  }
  return runs;
}

/** previousAsOf can be a day before the viewer's plan window, so it only
 * answers whether this is the first level ever; it is never shown. */
const isFirstEver = (point: Point) => point.previousAsOf === null;

function Summary({ points, end }: { points: readonly Point[]; end: string }) {
  const first = points[0]!;
  const last = points.at(-1)!;
  if (points.length === 1) {
    return (
      <p className="text-sm leading-6 text-ink">
        {isFirstEver(first)
          ? `${oneDecimal(first.level)} on ${inWords(first.asOf)}, its first day. History is still building, so there is no line yet.`
          : `${oneDecimal(first.level)} on ${inWords(first.asOf)}, the only day to show here, so there is no line.`}
      </p>
    );
  }
  const levels = points.map((point) => Number(point.level));
  return (
    <>
      <p className="text-sm leading-6 text-ink">
        {`From ${oneDecimal(first.level)} on ${inWords(first.asOf)} to ${oneDecimal(last.level)} on ${inWords(last.asOf)}${last.asOf < end ? ", with no level since" : ""}.`}
      </p>
      <p className="text-xs leading-5 text-ink-muted">
        {`Lowest ${Math.min(...levels).toFixed(1)}, highest ${Math.max(...levels).toFixed(1)}. It started at 100 ${isFirstEver(first) ? "on" : "before"} ${inWords(first.asOf)}.`}
      </p>
    </>
  );
}

/** One small chart a market, on shared dates and a shared scale. The reader
 * behind `history` leaves out a revoked source and anything before the
 * viewer's plan window, so only what it returned is drawn or named. */
export function IndexHistory({
  history,
  labels,
}: {
  history: DerivedPage<IndexEntry> | null;
  labels: Record<DerivedMarketSource, string>;
}) {
  const failed = !history || history.status === "unavailable" || history.status === "not-provisioned";
  if (!failed && history.items.length === 0) return null;

  return (
    <section aria-labelledby="pulse-index-history" className="space-y-3">
      <h2 id="pulse-index-history" className="brand-editorial text-xl text-ink">
        How each index has moved
      </h2>
      {failed ? (
        <p className="border border-border-subtle bg-surface p-4 text-sm text-ink-muted">
          The chart is unavailable right now. Please try again shortly.
        </p>
      ) : (
        <IndexCharts points={history.items.map((entry) => entry.point)} labels={labels} />
      )}
    </section>
  );
}

function IndexCharts({
  points,
  labels,
}: {
  points: readonly Point[];
  labels: Record<DerivedMarketSource, string>;
}) {
  const series = (Object.keys(labels) as DerivedMarketSource[])
    .map((market) => ({ market, points: points.filter((point) => point.market === market) }))
    .filter((entry) => entry.points.length > 0);
  const dates = [...new Set(points.map((point) => point.asOf))].sort();
  const start = dates[0]!;
  const end = dates.at(-1)!;
  const levelOn = new Map(points.map((point) => [`${point.market} ${point.asOf}`, oneDecimal(point.level)]));

  const ticks = levelTicks(points.map((point) => Number(point.level)));
  const low = ticks[0]!;
  const high = ticks.at(-1)!;
  const dayWidth = 100 / (dayNumber(end) - dayNumber(start));
  const x = (point: Point, shift = 0) => ((dayNumber(point.asOf) - dayNumber(start) + shift) * dayWidth).toFixed(2);
  const y = (level: number) => ((1 - (level - low) / (high - low)) * 100).toFixed(2);
  const at = (point: Point) => `${x(point)} ${y(Number(point.level))}`;

  return (
    <>
      <p className="max-w-3xl text-sm leading-6 text-ink-muted">
        Each line is a Cambridge index: how the prices we follow in one market have moved together,
        in pounds. It is not a price anyone will pay. Each index started at 100 on its own first
        day, so compare how far the lines move, not how high they stand. A break in a line is a day
        with no index.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
        {series.map(({ market, points: own }) => {
          const runs = consecutiveRuns(own);
          const lone = runs.filter((run) => run.length === 1).flat();
          const dots = [...new Set([...lone, own.at(-1)!])];
          return (
            <div key={market} className="space-y-2 border border-border-subtle bg-surface p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {labels[market]}
              </h3>
              {own.length > 1 && (
                // The words below and the table carry the same numbers. Labels are HTML
                // because the drawing stretches to fit, and text inside it would too.
                <div aria-hidden="true" className="py-2 pl-9 font-mono text-[11px] text-ink-faint">
                  <div className="relative h-36">
                    {ticks.map((tick) => (
                      <span
                        key={tick}
                        className="absolute right-full mr-2 -translate-y-1/2 tabular-nums"
                        style={{ top: `${y(tick)}%` }}
                      >
                        {tick}
                      </span>
                    ))}
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="block h-full w-full overflow-visible text-accent [&>rect]:fill-current [&>rect]:opacity-0 [&>rect]:hover:opacity-25"
                    >
                      {ticks.map((tick) => (
                        <path
                          key={tick}
                          d={`M0 ${y(tick)}H100`}
                          className="stroke-border-subtle"
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                      <path
                        data-index-line={market}
                        d={runs.map((run) => `M${run.map(at).join("L")}`).join("")}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      {/* A zero-length round stroke stays a circle when the drawing stretches. */}
                      <path
                        d={dots.map((point) => `M${at(point)}h0`).join("")}
                        stroke="currentColor"
                        strokeWidth={8}
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      {own.map((point) => (
                        <rect key={point.asOf} x={x(point, -0.5)} width={dayWidth.toFixed(2)} height="100">
                          <title>{`${oneDecimal(point.level)} on ${inWords(point.asOf)}`}</title>
                        </rect>
                      ))}
                    </svg>
                  </div>
                  <div className="mt-2 flex justify-between gap-2">
                    <span>{inWords(start)}</span>
                    <span>{inWords(end)}</span>
                  </div>
                </div>
              )}
              <Summary points={own} end={end} />
            </div>
          );
        })}
      </div>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-ink">
          Every level as a table
        </summary>
        <div
          role="region"
          aria-label="Every level as a table"
          tabIndex={0}
          className="max-h-96 overflow-auto border border-border-subtle bg-surface"
        >
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface-subtle text-ink-faint">
              <tr>
                <th scope="col" className="px-2 py-2.5 font-medium sm:px-3">Date</th>
                {series.map(({ market }) => (
                  <th key={market} scope="col" className="px-2 py-2.5 text-right font-medium sm:px-3">
                    {labels[market]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle font-mono tabular-nums">
              {dates.toReversed().map((date) => (
                <tr key={date}>
                  <th scope="row" className="whitespace-nowrap px-2 py-2 font-normal text-ink-muted sm:px-3">{date}</th>
                  {series.map(({ market }) => (
                    <td key={market} className="px-2 py-2 text-right text-ink sm:px-3">
                      {levelOn.get(`${market} ${date}`) ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
