// A CDC-enabled interactive table, as the docs describe it: ingestion only
// appends versions; a deferred primary key says which rows are the same
// record; VERSION BY says which version wins. A background merge folds
// versions together, and each query picks how to read through that with
// DEDUP_OPTION.

export type Version = {
  key: string;
  /** The VERSION BY value. */
  version: number;
  /** Arrival order, which is also what the merge works through. */
  seq: number;
  label: string;
  /** Arrived again with the same key and version: a redelivery. */
  dup: boolean;
};

export type CdcTable = { versions: Version[]; mergedThrough: number };

export type DedupOption = "LATEST_DEDUP" | "LAST_DEDUP" | "LATEST_ALL";

export function cdcTable(): CdcTable {
  return { versions: [], mergedThrough: 0 };
}

export function ingest(t: CdcTable, key: string, version: number, label: string): Version {
  const dup = t.versions.some((v) => v.key === key && v.version === version);
  const v = { key, version, seq: t.versions.length, label, dup };
  t.versions.push(v);
  return v;
}

/** Newest version per key. On a tie the docs say either row may win; they hold the same data. */
function dedup(versions: Version[]): Version[] {
  const winners = new Map<string, Version>();
  for (const v of versions) {
    const w = winners.get(v.key);
    if (!w || v.version > w.version) winners.set(v.key, v);
  }
  return [...winners.values()].sort((a, b) => a.seq - b.seq);
}

export function read(t: CdcTable, option: DedupOption): Version[] {
  switch (option) {
    case "LATEST_ALL": return [...t.versions];
    case "LATEST_DEDUP": return dedup(t.versions);
    case "LAST_DEDUP": return dedup(t.versions.slice(0, t.mergedThrough));
  }
}

/** The background merge catches up by `n` versions (or all the way). */
export function merge(t: CdcTable, n = Infinity): void {
  t.mergedThrough = Math.min(t.versions.length, t.mergedThrough + n);
}

/** Versions per key, oldest first, for drawing stacks. */
export function stacks(t: CdcTable): { key: string; versions: Version[] }[] {
  const by = new Map<string, Version[]>();
  for (const v of t.versions) by.set(v.key, [...(by.get(v.key) ?? []), v]);
  return [...by].map(([key, versions]) => ({ key, versions }));
}
