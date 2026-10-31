// Kafka, reduced to what the story needs: keyed records hash to a partition,
// and each partition is an append-only log with its own offsets.

export type KafkaRecord = { key: string; label: string; offset: number };
export type KafkaTopic = { name: string; partitions: KafkaRecord[][] };

export function topic(name: string, partitions: number): KafkaTopic {
  return { name, partitions: Array.from({ length: partitions }, () => []) };
}

/** Same key, same partition, every time (FNV-1a). That's what keeps one key's events in order. */
export function partitionFor(key: string, partitions: number): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % partitions;
}

/** Appends in place and returns where the record landed. */
export function produce(t: KafkaTopic, key: string, label: string): { partition: number; offset: number } {
  const partition = partitionFor(key, t.partitions.length);
  const log = t.partitions[partition];
  const offset = log.length;
  log.push({ key, label, offset });
  return { partition, offset };
}
