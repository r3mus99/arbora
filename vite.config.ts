import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vitest/config";

const SKIP_PRECACHE = new Set(["sw.js", "sample.ged", "sample_ancestors.pdf", "sample_descendants.pdf", "home-preview.html", "LICENSES.md"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/** Stamps dist/sw.js with the exact built asset list and a content-derived cache version for offline PWA support. */
function arboraSwPrecache(): Plugin {
  return {
    name: "arbora-sw-precache",
    apply: "build",
    closeBundle() {
      const outDir = join(process.cwd(), "dist");
      const swPath = join(outDir, "sw.js");
      let sw: string;
      try { sw = readFileSync(swPath, "utf8"); } catch { return; }
      const files = walk(outDir)
        .map((f) => relative(outDir, f).replace(/\\/g, "/"))
        .filter((f) => !SKIP_PRECACHE.has(f))
        .sort();
      const urls = ["./", ...files.map((f) => `./${f}`)];
      const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as { version?: string };
      const hash = createHash("sha256").update(urls.join("\n")).digest("hex").slice(0, 8);
      const version = `${pkg.version || "dev"}-${hash}`;
      sw = sw.replace("__CACHE_VERSION__", version).replace("__PRECACHE_URLS__", JSON.stringify(urls));
      writeFileSync(swPath, sw, "utf8");
    },
  };
}

export default defineConfig({
  // relative paths, so the build works under https://<user>.github.io/<repo>/
  base: "./",
  plugins: [react(), arboraSwPrecache()],
  // pdf-lib with fontkit is one large chunk, loaded only after a file is opened
  build: { outDir: "dist", chunkSizeWarningLimit: 1500 },
  test: {
    include: ["src/**/*.test.ts"],
    // the poster layouts take seconds under coverage on a slow runner; the default 5 s let a test fail by a hair
    testTimeout: 30000,
    // the core is tested in full; the thresholds keep it that way (the UI has no tests yet)
    coverage: {
      include: ["src/core/**"],
      exclude: ["src/core/**/*.test.ts"],
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 97 },
    },
  },
});
