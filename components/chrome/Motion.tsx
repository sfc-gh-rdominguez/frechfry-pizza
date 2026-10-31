"use client";

import { MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";
import { pop, stage } from "@/lib/motion/tokens";

/** Honours the OS reduced-motion setting everywhere. */
export function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Assembles its children in reading order. */
export function Stagger({ children, className, as = "div", gap = 0.07 }: { children: ReactNode; className?: string; as?: "div" | "ul" | "section"; gap?: number }) {
  const M = motion[as];
  return <M className={className} variants={stage(gap)} initial="hidden" animate="shown">{children}</M>;
}

/** One piece of a Stagger. */
export function Item({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" | "header" }) {
  const M = motion[as];
  return <M className={className} variants={pop}>{children}</M>;
}
