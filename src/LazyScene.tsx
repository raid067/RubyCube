import { lazy, Suspense, type ComponentProps } from "react";
const SceneView = lazy(() =>
  import("./Scene").then((m) => ({ default: m.Scene })),
);
export function Scene(props: ComponentProps<typeof SceneView>) {
  return (
    <Suspense fallback={<p role="status">Loading 3D cube…</p>}>
      <SceneView {...props} />
    </Suspense>
  );
}
