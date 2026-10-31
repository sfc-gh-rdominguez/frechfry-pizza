"use client";

import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "@/lib/engine/scene";
import { bead, ghost, presence, rise, SPRING, swap } from "@/lib/motion/tokens";
import type { Budget } from "@/lib/sims/latency";
import { total, verdict } from "@/lib/sims/latency";

// Themed building blocks. Each draws itself from plain props a scene derives
// from its state; the Stage handles placement, focus, nods and shakes.

const tone = (t?: Tone) => (t ? `tone-${t}` : "");

/** Changes in place: the old value lifts out, the new one rises in. */
export function Swap({ k, children, className }: { k: string | number; children: ReactNode; className?: string }) {
  return (
    <span className={`swap ${className ?? ""}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={k} variants={swap} {...presence}>{children}</motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Badges({ items }: { items: { label: string; tone?: Tone }[] }) {
  return (
    <div className="badges">
      <AnimatePresence initial={false}>
        {items.map((b) => (
          <motion.span key={b.label} layout className={`badge ${tone(b.tone ?? "blue")}`} variants={bead} {...presence}>{b.label}</motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Meter({ value, label, t }: { value: number; label?: string; t?: Tone }) {
  return (
    <div className="meter">
      {label && <div className="meter-label"><span>{label}</span><span className="mono">{Math.round(value * 100)}%</span></div>}
      <div className="meter-track"><motion.div className={tone(t ?? "blue")} initial={false} animate={{ width: `${value * 100}%` }} transition={SPRING} /></div>
    </div>
  );
}

/** A system on the diagram: a source, a connector, a warehouse. */
export function Node({ icon: Icon, title, sub, status, t, badges, meter, children }: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  status?: { label: string; tone: Tone };
  t?: Tone;
  badges?: { label: string; tone?: Tone }[];
  meter?: { value: number; label?: string; tone?: Tone };
  children?: ReactNode;
}) {
  return (
    <div className={`actor node ${tone(t)}`}>
      <div className="node-head">
        <span className="node-icon"><Icon size={16} /></span>
        <div className="node-titles">
          <strong>{title}</strong>
          {sub && <span className="dim small">{sub}</span>}
        </div>
      </div>
      {status && (
        <div className="node-status">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={status.label} className={`state ${tone(status.tone)}`} variants={bead} {...presence}>{status.label}</motion.span>
          </AnimatePresence>
        </div>
      )}
      {badges && <Badges items={badges} />}
      {meter && <Meter value={meter.value} label={meter.label} t={meter.tone} />}
      {children}
    </div>
  );
}

/** A Kafka topic: one lane per partition, records stacking up by offset. */
export function TopicLog({ name, partitions, highlight }: {
  name: string;
  partitions: { key: string; label: string; offset: number }[][];
  highlight?: string;
}) {
  return (
    <div className="actor topic">
      <div className="node-head"><strong>{name}</strong><span className="dim small">topic</span></div>
      <div className="lanes">
        {partitions.map((log, p) => (
          <div key={p} className="lane">
            <span className="lane-label mono">P{p}</span>
            <div className="lane-records">
              <AnimatePresence initial={false}>
                {log.slice(-4).map((r) => (
                  <motion.span key={`${p}-${r.offset}`} layout variants={bead} {...presence}
                               className={`record ${r.key === highlight ? "on" : ""}`} title={`${r.key} @ offset ${r.offset}`}>
                    {r.label}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
            <span className="lane-offset mono dim">{log.length}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export type TableRow = { id: string; cells: string[]; t?: Tone; ghost?: boolean; note?: string };

/** A table: badges, a header, rows that rise in, and an optional footer line. */
export function Table({ title, sub, badges, columns, rows, footer, empty = "No rows yet", t }: {
  title: string;
  sub?: string;
  badges?: { label: string; tone?: Tone }[];
  columns: string[];
  rows: TableRow[];
  footer?: ReactNode;
  empty?: string;
  t?: Tone;
}) {
  return (
    <div className={`actor table ${tone(t)}`}>
      <div className="node-head">
        <div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div>
      </div>
      {badges && <Badges items={badges} />}
      <div className="rows" style={{ gridTemplateColumns: `repeat(${columns.length}, auto)` }}>
        {columns.map((c) => <span key={c} className="th">{c}</span>)}
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.div key={r.id} layout className={`tr ${tone(r.t)} ${r.ghost ? "ghosted" : ""}`} variants={r.ghost ? ghost : rise} {...presence}>
              {r.cells.map((c, i) => <span key={i} className={i === 0 ? "mono" : ""}>{c}</span>)}
              {r.note && <span className="tr-note">{r.note}</span>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {rows.length === 0 && <p className="dim small empty">{empty}</p>}
      {footer && <div className="table-foot small">{footer}</div>}
    </div>
  );
}

/** A query and what it returned: SQL, row count, and a one-line verdict. */
export function Query({ title, sql, count, unit = "rows", note, t, cost }: {
  title: string;
  sql: string;
  count: number;
  unit?: string;
  note?: { label: string; tone: Tone };
  t?: Tone;
  /** Relative work per query, 0..1, drawn as a bar. Illustrative. */
  cost?: number;
}) {
  return (
    <div className={`actor query ${tone(t)}`}>
      <div className="query-head">
        <strong>{title}</strong>
        <span className="query-count"><Swap k={count} className="mono">{count}</Swap> <span className="dim small">{unit}</span></span>
      </div>
      <code className="query-sql">{sql}</code>
      <div className="query-foot">
        {note && (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={note.label} className={`state ${tone(note.tone)}`} variants={bead} {...presence}>{note.label}</motion.span>
          </AnimatePresence>
        )}
        {cost !== undefined && (
          <span className="query-cost" title="Relative query work (illustrative)">
            <span className="dim small">work</span>
            <span className="meter-track"><motion.span className="tone-mauve" initial={false} animate={{ width: `${cost * 100}%` }} transition={SPRING} /></span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Seconds spent per hop against a ceiling. Green while there's room, red once it's blown. */
export function LatencyBudget({ b, title = "Source egress → queryable" }: { b: Budget; title?: string }) {
  const t = total(b);
  const v = verdict(b);
  const vt: Tone = v === "ok" ? "green" : v === "tight" ? "yellow" : "red";
  const hopTones: Tone[] = ["blue", "sky", "teal", "mauve", "peach"];
  return (
    <div className={`actor budget tone-${vt}`}>
      <div className="budget-head">
        <strong>{title}</strong>
        <span className="budget-total"><Swap k={t} className="mono">{t}s</Swap><span className="dim small"> of {b.ceiling}s</span></span>
      </div>
      <div className="budget-track">
        <AnimatePresence initial={false}>
          {b.hops.map((h, i) => (
            <motion.div key={`${i}-${h.label}`} className={`budget-seg tone-${hopTones[i % hopTones.length]}`}
                        initial={{ width: 0 }} animate={{ width: `${(h.seconds / b.scale) * 100}%` }} exit={{ width: 0 }} transition={SPRING}
                        title={`${h.label}: ${h.seconds}s`}>
              <span>{h.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <span className="budget-ceiling" style={{ left: `${(b.ceiling / b.scale) * 100}%` }}><span>{b.ceiling}s</span></span>
      </div>
    </div>
  );
}

/** A CDC table's versions in arrival order: solid once merged, hatched until then. */
export function VersionLog({ title, sub, blocks, mergedThrough, badges }: {
  title: string;
  sub?: string;
  blocks: { id: string; label: string; dup: boolean }[];
  mergedThrough: number;
  badges?: { label: string; tone?: Tone }[];
}) {
  return (
    <div className="actor vlog">
      <div className="node-head"><div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div></div>
      {badges && <Badges items={badges} />}
      <div className="vlog-blocks">
        <AnimatePresence initial={false}>
          {blocks.map((b, i) => (
            <motion.span key={b.id} layout variants={bead} {...presence} title={b.dup ? `${b.label} (duplicate)` : b.label}
                         className={`vblock ${i < mergedThrough ? "merged" : "fresh"} ${b.dup ? "dup" : ""}`}>
              {b.label}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className="vlog-legend small">
        <span><i className="vblock merged" /> merged</span>
        <span><i className="vblock fresh" /> not merged yet</span>
        <span><i className="vblock dup" /> duplicate</span>
      </div>
      <Meter value={blocks.length ? mergedThrough / blocks.length : 0} label="background merge" t="teal" />
    </div>
  );
}

/** A note pinned to the diagram. */
export function Callout({ icon: Icon, title, children, t = "yellow" }: { icon?: LucideIcon; title: string; children?: ReactNode; t?: Tone }) {
  return (
    <motion.div className={`actor callout tone-${t}`} variants={bead} initial="hidden" animate="shown">
      <div className="callout-head">{Icon && <Icon size={14} />}<strong>{title}</strong></div>
      {children && <div className="callout-body small">{children}</div>}
    </motion.div>
  );
}

export type CellState = "idle" | "scanned" | "pruned" | "match" | "cold" | "warm" | "new";

/** A table as micro-partitions: scanned ones light up, pruned ones dim, cached ones glow. */
export function Partitions({ title, sub, cells, cols = 8, badges, legend, footer }: {
  title: string;
  sub?: string;
  cells: { id: string; state: CellState; label?: string }[];
  cols?: number;
  badges?: { label: string; tone?: Tone }[];
  /** Which states to explain under the grid. */
  legend?: CellState[];
  footer?: ReactNode;
}) {
  const names: Record<CellState, string> = {
    idle: "not read", scanned: "scanned", pruned: "pruned", match: "contains matches", cold: "not cached", warm: "cached", new: "new",
  };
  return (
    <div className="actor parts">
      <div className="node-head"><div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div></div>
      {badges && <Badges items={badges} />}
      <div className="parts-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {cells.map((c) => (
          <motion.span key={c.id} layout className={`cell ${c.state}`} initial={false} animate={{ scale: c.state === "match" ? 1.06 : 1 }} transition={SPRING}>
            {c.label}
          </motion.span>
        ))}
      </div>
      {legend && (
        <div className="vlog-legend small">
          {legend.map((s) => <span key={s}><i className={`cell ${s}`} /> {names[s]}</span>)}
        </div>
      )}
      {footer && <div className="table-foot small">{footer}</div>}
    </div>
  );
}

/** A time axis: shaded spans in lanes above it, events on it, and a moving cursor. */
export function Timeline({ title, span, unit, ticks, bands = [], cursor, t }: {
  title: string;
  /** Length of the axis, in `unit`s. */
  span: number;
  unit: string;
  ticks: { at: number; label: string; tone?: Tone }[];
  /** Spans above the axis. Overlapping spans go in separate lanes (0 is the top). */
  bands?: { from: number; to: number; label: string; tone?: Tone; lane?: number }[];
  cursor?: number;
  t?: Tone;
}) {
  const x = (v: number) => `${(Math.min(v, span) / span) * 100}%`;
  const lanes = bands.length ? Math.max(...bands.map((b) => b.lane ?? 0)) + 1 : 0;
  return (
    <div className={`actor timeline ${tone(t)}`}>
      <div className="budget-head">
        <strong>{title}</strong>
        {cursor !== undefined && <span className="mono small"><Swap k={Math.round(cursor * 10)}>{fmt(cursor)} {unit}</Swap></span>}
      </div>
      <div className="tl-track" style={{ "--lanes": lanes } as CSSProperties}>
        {bands.map((b, i) => (
          <motion.span key={`b${i}`} className={`tl-band tone-${b.tone ?? "overlay"}`} title={b.label} style={{ top: `calc(${b.lane ?? 0} * var(--lane-h))` }}
                       initial={{ opacity: 0 }} animate={{ opacity: 1, left: x(b.from), width: `calc(${x(b.to)} - ${x(b.from)})` }} transition={SPRING}>
            <span>{b.label}</span>
          </motion.span>
        ))}
        <span className="tl-axis" />
        <AnimatePresence initial={false}>
          {ticks.map((k) => (
            <motion.span key={`${k.at}-${k.label}`} className={`tl-tick tone-${k.tone ?? "blue"}`} style={{ left: x(k.at) }} variants={bead} {...presence}>
              <i /><span>{k.label}</span>
            </motion.span>
          ))}
        </AnimatePresence>
        {cursor !== undefined && <motion.span className="tl-cursor" initial={false} animate={{ left: x(cursor) }} transition={SPRING} />}
      </div>
      <div className="tl-scale small dim"><span>0</span><span>{span} {unit}</span></div>
    </div>
  );
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A multi-cluster warehouse: one slot per possible cluster, each with its load. */
export function Clusters({ title, sub, max, running, load, queued = 0, min }: {
  title: string;
  sub?: string;
  max: number;
  min?: number;
  /** How many clusters are running now. */
  running: number;
  /** Load per running cluster, 0..1. */
  load: number;
  queued?: number;
}) {
  return (
    <div className="actor clusters">
      <div className="node-head">
        <div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div>
        <span className="query-count"><Swap k={running} className="mono">{running}</Swap><span className="dim small"> / {max}</span></span>
      </div>
      <div className="cluster-slots" style={{ gridTemplateColumns: `repeat(${Math.min(max, 5)}, 1fr)` }}>
        {Array.from({ length: max }, (_, i) => {
          const on = i < running;
          return (
            <motion.div key={i} className={`slot-cluster ${on ? "on" : ""} ${min !== undefined && i < min ? "min" : ""}`} initial={false}
                        animate={{ opacity: on ? 1 : 0.35, scale: on ? 1 : 0.94 }} transition={SPRING}>
              <span className="mono small">C{i + 1}</span>
              <span className="meter-track"><motion.span className={load > 0.85 ? "tone-red" : load > 0.6 ? "tone-yellow" : "tone-green"}
                                                         initial={false} animate={{ width: on ? `${load * 100}%` : "0%" }} transition={SPRING} /></span>
            </motion.div>
          );
        })}
      </div>
      <div className="small dim">
        {min !== undefined && <>min {min} · </>}max {max}{queued > 0 && <> · <span className="queued"><Swap k={queued}>{queued}</Swap> queued</span></>}
      </div>
    </div>
  );
}

/** Credits accumulating, with what was used against what was billed. */
export function CostMeter({ title, used, billed, unit = "credits", note, rows = [] }: {
  title: string;
  used: number;
  billed: number;
  unit?: string;
  note?: { label: string; tone: Tone };
  rows?: { label: string; value: string }[];
}) {
  const top = Math.max(billed, used, 1);
  return (
    <div className="actor cost">
      <div className="budget-head">
        <strong>{title}</strong>
        <span className="budget-total" style={{ color: "var(--ctp-peach)" }}><Swap k={billed.toFixed(2)} className="mono">{billed.toFixed(2)}</Swap><span className="dim small"> {unit} billed</span></span>
      </div>
      <div className="cost-bars">
        <div className="cost-row"><span className="small dim">billed</span><span className="meter-track"><motion.span className="tone-peach" initial={false} animate={{ width: `${(billed / top) * 100}%` }} transition={SPRING} /></span></div>
        <div className="cost-row"><span className="small dim">in use</span><span className="meter-track"><motion.span className="tone-teal" initial={false} animate={{ width: `${(used / top) * 100}%` }} transition={SPRING} /></span></div>
      </div>
      {rows.length > 0 && <dl className="cost-rows small">{rows.map((r) => <div key={r.label}><dt className="dim">{r.label}</dt><dd className="mono">{r.value}</dd></div>)}</dl>}
      {note && <span className={`state tone-${note.tone}`}>{note.label}</span>}
    </div>
  );
}

// A titled list of short items, each with a coloured marker. Items rise in
// as they are added; inactive ones are dimmed.

export type ChecklistItem = { id: string; mark: string; label: string; tone?: Tone; dim?: boolean };

export function Checklist({ title, sub, items, t }: { title: string; sub?: string; items: ChecklistItem[]; t?: Tone }) {
  return (
    <div className={`actor node ${t ? `tone-${t}` : ""}`}>
      <div className="node-head"><div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4em" }}>
        <AnimatePresence initial={false}>
          {items.map((i) => (
            <motion.div key={i.id} variants={rise} {...presence} style={{ display: "flex", gap: "0.5em", alignItems: "baseline", opacity: i.dim ? 0.45 : 1 }}>
              <span className={`state tone-${i.tone ?? "overlay"}`} style={{ flex: "none" }}>{i.mark}</span>
              <span className="small">{i.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** One compact line: a name on the left, a verdict on the right. */
export function Row({ title, sub, verdict, t }: { title: string; sub?: string; verdict?: { label: string; tone: Tone }; t?: Tone }) {
  return (
    <div className={`actor node ${t ? `tone-${t}` : ""}`} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: "0.6em" }}>
      <div className="node-titles"><strong>{title}</strong>{sub && <span className="dim small">{sub}</span>}</div>
      <AnimatePresence mode="popLayout" initial={false}>
        {verdict && <motion.span key={verdict.label} className={`state tone-${verdict.tone}`} variants={rise} {...presence} style={{ textAlign: "right" }}>{verdict.label}</motion.span>}
      </AnimatePresence>
    </div>
  );
}
