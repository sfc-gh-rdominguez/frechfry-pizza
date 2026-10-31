import autoscale from "./autoscale";
import billing from "./billing";
import queue from "./queue";
import scheduled from "./scheduled";

export const scenes = { "cs-queue": queue, "cs-autoscale": autoscale, "cs-scheduled": scheduled, "cs-billing": billing };
