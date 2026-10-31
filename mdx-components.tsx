import type { MDXComponents } from "mdx/types";

// Required by @next/mdx. Topics import Companion and Beat themselves.
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return components;
}
