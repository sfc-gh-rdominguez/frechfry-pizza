import type { Tone } from "@/lib/engine/scene";

// A small header strip naming a region and the account's role in it.
export function RegionTag({ name, role, t }: { name: string; role: string; t?: Tone }) {
  return (
    <div className={`actor${t ? ` tone-${t}` : ""}`} style={{ justifyContent: "center", padding: "0.3em 0.8em" }}>
      <div className="mono"><b>{name}</b> <span className="small">· {role}</span></div>
    </div>
  );
}
