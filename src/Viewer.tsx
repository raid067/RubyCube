import { faces } from "./cube";
import { useOrientation } from "./orientation";
export function Viewer({
  cube,
  hero = false,
}: {
  cube: string;
  hero?: boolean;
}) {
  const { palette, colors } = useOrientation();
  return (
    <div
      role="img"
      aria-label={
        "Cube in URFDLB order " +
        cube +
        ". Colors in order: " +
        colors.join(", ")
      }
      className={hero ? "iso" : "net"}
    >
      {Array.from(faces, (f, i) => (
        <div key={f} className={"face f" + f}>
          {Array.from(cube.slice(i * 9, i * 9 + 9), (c, j) => (
            <span
              key={j}
              style={{ backgroundColor: palette[faces.indexOf(c)] }}
            >
              {!hero && j === 4 ? f : ""}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
