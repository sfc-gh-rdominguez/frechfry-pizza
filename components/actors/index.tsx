"use client";

import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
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
