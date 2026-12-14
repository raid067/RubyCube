import { z } from "zod";
import { parse } from "./cube";
import { validate } from "./validation";
import { analyze } from "./report";

const text = z.string().max(10000);
const moves = text.refine((s) => {
  try {
    parse(s);
    return true;
  } catch {
    return false;
  }
});
const positive = z.number().nonnegative();
const review = z.object({
  moves,
  turnTimes: z.array(positive).max(10000).optional(),
  ends: z.array(positive).max(3),
  pauses: z.array(z.tuple([positive, positive])),
  events: text,
  session: text,
  method: text,
  cube: text,
});
const span = z.object({ start: positive, end: positive });
const solve = z.object({
  videoReview: z
    .object({
      duration: positive,
      samples: positive,
      coverage: positive.max(1),
      firstActivity: positive.nullable(),
      lastActivity: positive.nullable(),
      pauses: z.array(span),
      gaps: z.array(span),
    })
    .optional(),
  at: positive,
  ms: z.number().positive(),
  penalty: z.enum(["OK", "DNF", "+2"]),
  sequence: moves,
  name: text.optional(),
  tags: text.optional(),
  notes: text.optional(),
  source: text.optional(),
  review: review.optional(),
});
const schema = z.object({
  known: z.array(text).optional(),
  preferred: z.record(text, moves).optional(),
  history: z.array(solve),
  sequence: moves,
  inspection: z.boolean(),
  cfopSplits: z.boolean().optional(),
  timerFocus: z.boolean().optional(),
  blue: z.boolean(),
  background: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  sticker: z.enum(["rounded", "square"]).optional(),
  contrast: z.boolean().optional(),
  yellowTop: z.boolean().default(false),
  drills: z.array(z.number().int().min(0).max(5)).default([]),
  session: text.default("Default"),
  scan: z.string().optional(),
  done: z.array(z.number().int().min(0).max(23)).default([]),
  custom: z.array(z.object({ name: text, moves, group: text })).default([]),
  attempts: z
    .array(
      z.object({
        name: text,
        at: positive,
        execution: positive,
        recognition: positive,
        ok: z.boolean(),
      }),
    )
    .default([]),
});
export function readBackup(json: string) {
  if (json.length > 200000)
    throw Error("Backup exceeds 200,000 characters. Export locally instead.");
  try {
    const state = schema.parse(JSON.parse(json));
    if (state.scan) validate(state.scan);
    for (const s of state.history) if (s.review) analyze(s, s.review);
    return { ...state, scan: state.scan };
  } catch {
    throw Error("Incompatible backup. No changes were made.");
  }
}
export function backupJSON(data: unknown) {
  const json = JSON.stringify(readBackup(JSON.stringify(data)));
  if (json.length > 200000)
    throw Error("Export locally instead. This backup is too large.");
  return json;
}
