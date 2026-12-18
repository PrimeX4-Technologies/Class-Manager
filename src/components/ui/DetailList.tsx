/** Label / value rows used by detail views. */
export function DetailList({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5"
        >
          <dt className="text-[13px] text-muted">{k}</dt>
          <dd className="text-right text-[13px] font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
