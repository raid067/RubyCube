import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slots, normals, faces } from "./cube";
import { useOrientation } from "./orientation";

type Props = {
  state: string;
  next: string;
  transition: string;
  reset: number;
  fallback: () => void;
};
export function Scene({ state, next, transition, reset, fallback }: Props) {
  const { palette } = useOrientation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<(s: string, n: string, t: string) => void>(() => {});
  useEffect(() => {
    const el = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
      });
    } catch {
      fallback();
      return;
    }
    const camera = new T.PerspectiveCamera(37, 1, 0.1, 60);
    camera.position.set(5, 4.6, 7);
    const controls = new OrbitControls(camera, el);
    controls.minDistance = 5;
    controls.maxDistance = 16;
    controls.enablePan = false;
    const scene = new T.Scene(),
      pivot = new T.Group();
    scene.add(pivot, new T.HemisphereLight(0xffffff, 0xc5cfff, 2));
    const light = new T.DirectionalLight(0xffffff, 2);
    light.position.set(4, 7, 6);
    scene.add(light);
    const plastic = new T.MeshStandardMaterial({ color: 0x11131a });
    const colors = palette.map(
      (color) => new T.MeshStandardMaterial({ color, roughness: 0.4 }),
    );
    const lit = palette.map(
      (color) =>
        new T.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.38,
        }),
    );
    const body = new RoundedBoxGeometry(0.99, 0.99, 0.99, 3, 0.075);
    const tile = new RoundedBoxGeometry(0.88, 0.88, 0.045, 3, 0.04);
    const blocks = new Map<string, T.Mesh>();
    const stickers = slots.map(([p, n]) => {
      let block = blocks.get(p.join());
      if (!block) {
        block = new T.Mesh(body, plastic);
        blocks.set(p.join(), block);
        block.position.fromArray(p);
        scene.add(block);
      }
      const sticker = new T.Mesh(tile, plastic);
      sticker.position.fromArray(n).multiplyScalar(0.5);
      sticker.lookAt(new T.Vector3().fromArray(n));
      block.add(sticker);
      return sticker;
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const draw = () => renderer.render(scene, camera);
    const observer = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      draw();
    });
    observer.observe(el);
    controls.addEventListener("change", draw);
    let frame = 0;
    update.current = (s, n, t) => {
      cancelAnimationFrame(frame);
      pivot.rotation.set(0, 0, 0);
      blocks.forEach((b) => scene.add(b));
      stickers.forEach((mesh, i) => {
        const index = faces.indexOf(s[i]);
        mesh.material = (faces[Math.floor(i / 9)] === n[0] ? lit : colors)[
          index
        ];
      });
      if (!t || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        draw();
        return;
      }
      const axis = new T.Vector3().fromArray(normals[faces.indexOf(t[0])]);
      blocks.forEach((b) => {
        if (b.position.dot(axis) === 1) pivot.add(b);
      });
      const start = performance.now();
      const angle =
        (Math.PI / 2) * (t.includes("2") ? 2 : t.includes("'") ? -1 : 1);
      function animate() {
        const u = Math.min(1, (performance.now() - start) / 480);
        pivot.setRotationFromAxisAngle(axis, angle * (1 - u * u * (3 - 2 * u)));
        draw();
        if (u < 1) frame = requestAnimationFrame(animate);
      }
      animate();
    };
    el.addEventListener("webglcontextlost", fallback);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("webglcontextlost", fallback);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      [plastic, ...colors, ...lit, body, tile].forEach((m) => m.dispose());
    };
  }, [reset, palette]);
  useEffect(
    () => update.current(state, next, transition),
    [state, next, transition, reset, palette],
  );
  return (
    <canvas
      ref={canvas}
      aria-label="3D cube. Drag to orbit and pinch to zoom."
      style={{ width: "100%", height: "clamp(250px,42vh,410px)" }}
    />
  );
}
