import { describe, expect, it } from "vitest";
import { cdcTable, ingest, merge, read } from "@/lib/sims/cdc";
import { partitionFor, produce, topic } from "@/lib/sims/kafka";
import { budget, spend, total, verdict } from "@/lib/sims/latency";

describe("kafka", () => {
  it("sends one key to one partition, every time", () => {
    for (const key of ["t-1:e-1", "t-2:e-9", "x"]) expect(partitionFor(key, 3)).toBe(partitionFor(key, 3));
  });
  it("counts offsets per partition", () => {
    const t = topic("t", 3);
    const a = produce(t, "k", "a");
    const b = produce(t, "k", "b");
    expect(b.partition).toBe(a.partition);
    expect([a.offset, b.offset]).toEqual([0, 1]);
  });
});

describe("cdc", () => {
  it("dedups at query time and keeps every version", () => {
    const t = cdcTable();
    ingest(t, "e1", 1, "opened");
    const dup = ingest(t, "e1", 1, "opened");
    ingest(t, "e1", 2, "resolved");
    ingest(t, "e2", 1, "opened");
    expect(dup.dup).toBe(true);
    expect(read(t, "LATEST_ALL")).toHaveLength(4);
    expect(read(t, "LATEST_DEDUP").map((v) => [v.key, v.version])).toEqual([["e1", 2], ["e2", 1]]);
  });
  it("LAST_DEDUP only sees what the merge has reached", () => {
    const t = cdcTable();
    ingest(t, "e1", 1, "a");
    ingest(t, "e2", 1, "b");
    expect(read(t, "LAST_DEDUP")).toHaveLength(0);
    merge(t, 1);
    expect(read(t, "LAST_DEDUP").map((v) => v.key)).toEqual(["e1"]);
    merge(t);
    expect(read(t, "LAST_DEDUP")).toEqual(read(t, "LATEST_DEDUP"));
  });
});

describe("latency", () => {
  it("judges a budget against its ceiling", () => {
    const b = budget(60);
    spend(b, "a", 10);
    expect(verdict(b)).toBe("ok");
    spend(b, "b", 25);
    expect(verdict(b)).toBe("tight");
    spend(b, "c", 30);
    expect([total(b), verdict(b)]).toEqual([65, "over"]);
  });
});
