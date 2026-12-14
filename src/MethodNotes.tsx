import { Link } from "react-router-dom";
const notation = [
  [
    "R U F L D B",
    "Right, up, front, left, down and back. Face the named side before deciding which way is clockwise.",
  ],
  [
    "R′ · R2",
    "A prime turns counterclockwise. A 2 turns 180°. Either direction reaches the same position.",
  ],
  ["M E S", "Middle slices turn like L, D and F respectively."],
  [
    "r u f",
    "Lowercase letters turn two layers together, clockwise as viewed from the named face.",
  ],
  ["x y z", "Rotate the entire cube in the direction of R, U or F."],
];
export function MethodNotes({ lesson }: { lesson: number }) {
  if (lesson === 1)
    return (
      <details open>
        <summary>Notation reference</summary>
        <dl>
          {notation.map(([move, description]) => (
            <div key={move}>
              <dt className="font-bold mt-3">{move}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </details>
    );
  if (lesson !== 3) return null;
  return (
    <details open>
      <summary>Layer-by-layer practice</summary>
      <ol className="list-decimal ms-5 space-y-2">
        <li>
          Build the bottom cross. Check that each edge also matches its side
          center.
        </li>
        <li>
          Insert the four bottom corners, checking both side stickers in each
          slot.
        </li>
        <li>
          Insert the four middle edges. Use edges that have neither the top nor
          bottom color.
        </li>
        <li>Orient last-layer edges into a cross, then orient the corners.</li>
        <li>
          Permute the last-layer corners and edges. Finish by aligning the top
          layer with the side centers.
        </li>
      </ol>
      <Link className="textlink" to="/learn?practice=top">
        Practice the last layer
      </Link>
    </details>
  );
}
