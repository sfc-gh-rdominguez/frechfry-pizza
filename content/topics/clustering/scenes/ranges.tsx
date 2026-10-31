// A small range-bar view shared by the clustering scenes: each micro-partition
// is drawn as a bar spanning the range of key values it holds (A to Z), so
// overlap and depth can be seen directly. Built from existing actor classes.

export type Range = { id: string; from: number; to: number; tone?: string; dim?: boolean };


export function RangeBars({ title, sub, ranges, probe, footer }: { title: string; sub?: string; ranges: Range[]; probe?: number; footer?: string }) {
  return (
    <div className="actor node">
      <div className="node-head"><div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div></div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
        {ranges.map((r) => (
          <div key={r.id} style={{ position: "relative", height: 12 }}>
            <span className={`state tone-${r.tone ?? "sky"}`}
                  style={{ position: "absolute", left: `${(r.from / 26) * 100}%`, width: `${((r.to - r.from + 1) / 26) * 100}%`, height: 12, padding: 0, opacity: r.dim ? 0.35 : 1, transition: "all .4s" }} />
          </div>
        ))}
        {probe !== undefined && (
          <span style={{ position: "absolute", top: -2, bottom: -2, left: `${((probe + 0.5) / 26) * 100}%`, borderLeft: "2px dashed currentColor", opacity: 0.7 }} />
        )}
      </div>
      <div className="dim small mono" style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}><span>A</span><span>M</span><span>Z</span></div>
      {footer && <div className="table-foot small">{footer}</div>}
    </div>
  );
}

/** Number of ranges containing value v: the overlap depth at that point. */
export const depthAt = (ranges: Range[], v: number) => ranges.filter((r) => r.from <= v && v <= r.to).length;
