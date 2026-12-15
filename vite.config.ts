import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
// Disable the pinned MediaPipe diagnostics flush. Model execution stays local.
const localVision = {
  name: "rubycube-local-vision",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!id.includes("/@mediapipe/tasks-vision/vision_bundle.mjs")) return;
    const endpoint = code.indexOf("https://odml.pa.googleapis.com/v1/log");
    const start = code.lastIndexOf("flush(t,e){", endpoint);
    const end = code.indexOf("}}};class ", endpoint);
    if (endpoint < 0 || start < 0 || end < 0) {
      throw Error(
        "Review the MediaPipe telemetry hook before updating the SDK.",
      );
    }
    return (
      code.slice(0, start) +
      "flush(t){this.i.length=0;t?.()}" +
      code.slice(end + 2)
    );
  },
};
export default defineConfig(({ mode }) => ({
  build: mode === "hosted" ? { outDir: "dist-hosted" } : {},
  optimizeDeps: { exclude: ["@mediapipe/tasks-vision"] },
  plugins: [
    localVision,
    react(),
    tailwind(),
    ...(mode === "hosted" ? [] : [viteSingleFile()]),
  ],
}));
