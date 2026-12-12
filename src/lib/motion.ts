// One motion language for the whole store. Things arrive fast and settle
// slowly (an expo ease-out), nothing bounces except confirmations, and
// durations come from this list so new screens move like the old ones.
// CSS uses the same curve as --ease-out-expo in globals.css.

/** The house curve: quick start, long soft landing. */
export const EASE = [0.16, 1, 0.3, 1] as const;

export const DURATION = {
  /** State changes on a control: a label swap, an error appearing. */
  quick: 0.25,
  /** Values and small panels: a total rolling, a row expanding. */
  base: 0.45,
  /** Content entering: sections, cards, a sheet. */
  enter: 0.7,
  /** Hero moments: a headline, a confirmation, a still life. */
  hero: 1.2,
} as const;

/** Delay between siblings in a list. */
export const STAGGER = 0.06;

/** Springs for things that should feel physical: a check landing, a dot snapping. */
export const SPRING = {
  snap: { type: "spring", stiffness: 500, damping: 35 },
  land: { type: "spring", stiffness: 380, damping: 22 },
} as const;
