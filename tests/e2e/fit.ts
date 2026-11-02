import type { Locator } from "playwright";

// Text that doesn't fit its actor: content cut off at the box's bottom or
// right edge, or a single-word title (an identifier like REPORTING_WH) that
// wraps mid-word. Elements that truncate on purpose (text-overflow: ellipsis)
// are fine. Runs in the page against one scene figure.

export async function misfits(figure: Locator): Promise<string[]> {
  return figure.evaluate((fig) => {
    const out: string[] = [];
    const slack = 1.5;
    for (const slot of fig.querySelectorAll<HTMLElement>(".slot[data-actor]")) {
      const id = slot.dataset.actor!;
      const box = slot.querySelector<HTMLElement>(".actor");
      if (!box) continue;
      const r = box.getBoundingClientRect();
      const what = (el: Element) => (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      const deliberate = (el: Element) => getComputedStyle(el).textOverflow === "ellipsis" || !!el.closest("[style*='ellipsis']");
      // Only text that actually crosses the visible edge counts; content
      // reaching into the box's padding isn't cut off.
      const leaves = [...box.querySelectorAll<HTMLElement>("*")].filter((el) => el.children.length === 0 && what(el) && !deliberate(el) && !deliberate(el.parentElement!));
      const below = leaves.find((el) => el.getBoundingClientRect().bottom > r.bottom + slack);
      if (below) out.push(`${id}: cut off at the bottom ("${what(below)}")`);
      const past = leaves.find((el) => { const e = el.getBoundingClientRect(); return e.width > 0 && e.right > r.right + slack; });
      if (past) out.push(`${id}: runs past the right edge ("${what(past)}")`);
      for (const t of box.querySelectorAll<HTMLElement>("strong")) {
        const text = what(t);
        if (!text || /\s/.test(text)) continue;
        const lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.25;
        if (t.getBoundingClientRect().height > lh * 1.6) out.push(`${id}: title "${text}" wraps mid-word`);
      }
    }
    return out;
  });
}
