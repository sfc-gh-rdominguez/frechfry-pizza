import type { ComponentType } from "react";
import KafkaStreamingCdc from "./kafka-streaming-cdc/index.mdx";
import { meta as kafkaStreamingCdc } from "./kafka-streaming-cdc/meta";

// Every topic: its metadata (validated in lib/content/graph.ts) and its MDX body.
// `just new-topic` prints the lines to add here.

export type TopicEntry = { meta: unknown; Body: ComponentType };

export const topics: TopicEntry[] = [
  { meta: kafkaStreamingCdc, Body: KafkaStreamingCdc },
];
