import type { ReactNode } from "react";

/** A plain two-column fact table (label, value). Server-rendered so snippets and answer engines can read it. */
export function KeyFacts({ caption, rows }: { caption: string; rows: Array<[string, ReactNode]> }) {
  return (
    <div className="overflow-hidden rounded-[8px] border border-line bg-surface">
      <table className="w-full border-collapse text-left text-[14px] leading-5">
        <caption className="border-b border-line bg-paper/60 px-4 py-2.5 text-left">
          <span className="label-mono text-[11px] text-muted">{caption}</span>
        </caption>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-b border-line last:border-b-0">
              <th scope="row" className="w-[42%] px-4 py-2.5 align-top font-normal text-muted sm:w-[34%]">{label}</th>
              <td className="num px-4 py-2.5 align-top break-words text-ink">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
