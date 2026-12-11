// Shared by the server layout (reads the theme cookie) and client components,
// so it must not live in a "use client" module.
export type Theme = "ink" | "paper" | "signal";
export const THEMES: Theme[] = ["ink", "paper", "signal"];
// "paper" (cream / ink) is closest to the black-on-white live brand.
export const DEFAULT_THEME: Theme = "paper";
