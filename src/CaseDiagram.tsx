import { apply, invert } from "./cube";
import { useOrientation } from "./orientation";
export function CaseDiagram({ moves }: { moves: string }) {
  const { palette } = useOrientation();
  const state = apply(invert(moves));
  const show = (indices: number[], className: string) => (
    <div className={className}>
      {indices.map((i) => (
        <i
          key={i}
          style={{ background: palette["URFDLB".indexOf(state[i])] }}
        />
      ))}
    </div>
  );
  return (
    <div
      className="caseDiagram"
      role="img"
      aria-label={
        "Top and adjacent stickers: " +
        [
          0, 1, 2, 3, 4, 5, 6, 7, 8, 47, 46, 45, 9, 10, 11, 18, 19, 20, 38, 37,
          36,
        ]
          .map((i) => state[i])
          .join(" ")
      }
    >
      {show([47, 46, 45], "edge north")}
      {show([9, 10, 11], "edge east")}
      {show([18, 19, 20], "edge south")}
      {show([38, 37, 36], "edge west")}
      {show([0, 1, 2, 3, 4, 5, 6, 7, 8], "top")}
    </div>
  );
}
