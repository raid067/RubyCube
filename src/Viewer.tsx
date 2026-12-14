import { faces } from "./cube";
export const palette = [
  "#f3f7ff",
  "#ff334f",
  "#10d99a",
  "#ffda41",
  "#ff8638",
  "#347bff",
];
export function Viewer({
  cube,
  hero = false,
}: {
  cube: string;
  hero?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={"Cube in URFDLB order " + cube}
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
