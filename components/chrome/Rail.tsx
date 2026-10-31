import { categoriesInDomain, categoryHref, concepts, domains, topicsInCategory } from "@/lib/content/graph";
import { RailNav, type RailDomain } from "./RailNav";

// The site's primary nav: every domain, in learning order, with its
// categories. Built on the server so the client island gets plain data.

export function Rail() {
  const items: RailDomain[] = domains.map((d, i) => ({
    slug: d.slug,
    n: i + 1,
    title: d.title,
    blurb: d.blurb,
    categories: categoriesInDomain(d.slug).map((c) => ({
      slug: c.slug, title: c.title, icon: c.icon, href: categoryHref(c), topics: topicsInCategory(c.slug).length,
    })),
  }));
  // Concept pages live outside /c/, so the rail needs to know which category each belongs to
  const conceptHome = Object.fromEntries(concepts.map((k) => [k.slug, k.category]));
  return <RailNav domains={items} conceptHome={conceptHome} />;
}

/**
 * Sets the rail's open state before first paint. Topic pages start closed, so
 * the reading has the width; elsewhere it's the last choice, or open on a wide
 * screen. Keep in step with railDefault in RailNav.
 */
export const RAIL_BOOT = `try{var t=/^\\/c\\/[^/]+\\/[^/]+\\/?$/.test(location.pathname),r=localStorage.getItem("fp:rail");document.documentElement.dataset.rail=t?"closed":r||(matchMedia("(min-width: 1280px)").matches?"open":"closed")}catch(e){}`;
