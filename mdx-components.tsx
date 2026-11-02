import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps } from "react";

// Required by @next/mdx. Topics import Companion and Beat themselves. Links
// to other pages of the site go through next/link, so they navigate in place
// with the page transition; links to the docs open in a new tab.
function A({ href = "", ...rest }: ComponentProps<"a">) {
  if (href.startsWith("/")) return <Link href={href} {...rest} />;
  return <a href={href} target="_blank" rel="noreferrer" {...rest} />;
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { a: A, ...components };
}
