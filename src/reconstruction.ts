import { apply, counts, isSolved, parse, simplify } from "./cube";
export function reconstruct(sequence: string, moves: string) {
  const tokens = parse(moves);
  const states = [apply(sequence)];
  for (const move of tokens)
    states.push(apply(move, states[states.length - 1]));
  const complete = isSolved(states[states.length - 1]);
  const boundaries: number[] = [];
  // Later algorithms can temporarily break layers that were already completed.
  const cross = [28, 30, 32, 34, 16, 25, 43, 52];
  const rotations = ["x2", "z", "x'", "", "z'", "x"];
  for (const [i, position] of states.entries()) {
    const downFace = rotations.findIndex(
      (_, j) => position[j * 9 + 4] === states[0][31],
    );
    const state = apply(rotations[downFace], position);
    const matches = (j: number) =>
      state[j] === state[Math.floor(j / 9) * 9 + 4];
    const crossDone = cross.every(matches);
    const f2lDone =
      crossDone &&
      [...Array(54).keys()].every(
        (j) => j < 9 || ((j < 27 || j >= 36) && j % 9 < 3) || matches(j),
      );
    const ollDone = f2lDone && [...Array(9).keys()].every(matches);
    const stages = [crossDone, f2lDone, ollDone];
    while (boundaries.length < 3 && stages[boundaries.length])
      boundaries.push(i);
    if (boundaries.length === 3) break;
  }
  const loops: { start: number; end: number }[] = [];
  const seen = new Map<string, number>();
  states.forEach((state, i) => {
    const earlier = seen.get(state);
    if (earlier !== undefined && earlier >= (loops.at(-1)?.end ?? 0))
      loops.push({ start: earlier, end: i });
    seen.set(state, i);
  });
  return {
    tokens,
    states,
    complete,
    boundaries,
    loops,
    shortened: simplify(moves),
    htm: counts(moves).htm,
  };
}
export function readReplay(params: URLSearchParams) {
  const sequence = params.get("scramble") ?? "",
    moves = params.get("moves") ?? "",
    ms = Number(params.get("ms"));
  if (
    !moves ||
    moves.length > 10000 ||
    sequence.length > 2000 ||
    !Number.isSafeInteger(ms) ||
    ms <= 0
  )
    throw Error("Invalid replay link.");
  parse(sequence);
  parse(moves);
  const raw = params.get("times");
  const turnTimes = raw?.split(",").map(Number);
  if (
    turnTimes &&
    (turnTimes.length !== parse(moves).length ||
      turnTimes.some(
        (n, i) =>
          !Number.isSafeInteger(n) || n < (turnTimes[i - 1] || 0) || n > ms,
      ))
  )
    throw Error("Invalid move times.");
  return { sequence, moves, ms, turnTimes };
}
