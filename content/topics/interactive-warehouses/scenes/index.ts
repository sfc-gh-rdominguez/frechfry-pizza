import lifecycle from "./lifecycle";
import limits from "./limits";
import timeout from "./timeout";
import warm from "./warm";

export const scenes = { "iw-warm": warm, "iw-timeout": timeout, "iw-lifecycle": lifecycle, "iw-limits": limits };
