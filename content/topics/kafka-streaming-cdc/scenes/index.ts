import dedup from "./dedup";
import dynamicTables from "./dynamic-tables";
import freshness from "./freshness";
import promise from "./promise";
import serving from "./serving";
import streaming from "./streaming";

export const scenes = { promise, "dynamic-tables": dynamicTables, streaming, dedup, freshness, serving };
