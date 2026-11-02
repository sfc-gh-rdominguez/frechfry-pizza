"use client";

import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";
import { pop, stage } from "@/lib/motion/tokens";

/** Honours the OS reduced-motion setting everywhere. */
export function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * The page content between routes. Keyed by path, so a route change is the
 * old page exiting and a new one entering, each in its own snapshot: the old
 * one fades out where it was on screen (styles/transitions.css), the new one
 * appears at the top and assembles itself with Stagger. One shared snapshot
 * would instead slide from the old scroll position to the new one. The nav
 * and sidebar have their own names, so they stay put.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <ViewTransition key={path} default="none" enter="page-in" exit="page-out">{children}</ViewTransition>;
}

/** Assembles its children in reading order. */
export function Stagger({ children, className, as = "div", gap = 0.09 }: { children: ReactNode; className?: string; as?: "div" | "ul" | "section"; gap?: number }) {
  const M = motion[as];
  return <M className={className} variants={stage(gap)} initial="hidden" animate="shown">{children}</M>;
}

/** One piece of a Stagger. */
export function Item({ children, className, as = "div", ...data }: { children: ReactNode; className?: string; as?: "div" | "li" | "header"; [attr: `data-${string}`]: unknown }) {
  const M = motion[as];
  return <M className={className} variants={pop} {...data}>{children}</M>;
}
