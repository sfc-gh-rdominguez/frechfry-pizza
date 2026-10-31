import type { Base, SceneSpec } from "@/lib/engine/scene";
import { scenes as kafkaStreamingCdc } from "./topics/kafka-streaming-cdc/scenes";

// Every scene by id, for <Companion scene="…">. Scenes hold functions, so
// they're looked up on the client rather than passed down from MDX.

export const scenes: Record<string, SceneSpec<Base>> = {
  ...(kafkaStreamingCdc as unknown as Record<string, SceneSpec<Base>>),
};
