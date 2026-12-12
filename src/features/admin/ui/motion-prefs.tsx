"use client";

import { MotionConfig } from "motion/react";

/** Every admin animation follows the device's "reduce motion" setting. */
export function MotionPrefs({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
