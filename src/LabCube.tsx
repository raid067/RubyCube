import { useState } from "react";
import { Scene } from "./LazyScene";
import { Viewer } from "./Viewer";
import { faces } from "./cube";
export function LabCube({
  cube,
  turn,
  doubles = false,
}: {
  cube: string;
  doubles?: boolean;
  turn: (m: string) => void;
}) {
  const [flat, set] = useState(false),
    [transition, animate] = useState(""),
    [reset, recenter] = useState(0);
  function move(m: string) {
    animate(m);
    turn(m);
  }
  return (
    <div
      tabIndex={0}
      aria-label="Cube controls"
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey)
          return;
        const key = e.key.toUpperCase();
        if (key.length === 1 && faces.includes(key)) {
          e.preventDefault();
          move(key + (e.shiftKey ? "'" : ""));
        }
      }}
    >
      <div className="row">
        <button
          onClick={() => {
            animate("");
            set(!flat);
          }}
        >
          {flat ? "3D view" : "2D net"}
        </button>
        {!flat && (
          <button
            onClick={() => {
              animate("");
              recenter(reset + 1);
            }}
          >
            Reset view
          </button>
        )}
      </div>
      {flat ? (
        <Viewer cube={cube} />
      ) : (
        <Scene
          state={cube}
          next=""
          transition={transition}
          reset={reset}
          fallback={() => set(true)}
          onTurn={move}
        />
      )}
      <p>
        Drag to orbit. Tap a face to turn it clockwise. Shift-click reverses it.
        Focus the cube and press R, U, F, L, D or B. Hold Shift for a prime.
      </p>
      <div className="flex flex-wrap gap-2">
        {Array.from(faces)
          .flatMap((f) => (doubles ? [f, f + "'", f + "2"] : [f, f + "'"]))
          .map((m) => (
            <button key={m} onClick={() => move(m)}>
              {m}
            </button>
          ))}
      </div>
    </div>
  );
}
