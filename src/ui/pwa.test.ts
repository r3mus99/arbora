import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { isSharedLaunch, watchLaunchQueue } from "./pwa";

describe("PWA helpers and manifest", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("isSharedLaunch detects ?shared=1 and ignores other queries", () => {
    expect(isSharedLaunch("?shared=1")).toBe(true);
    expect(isSharedLaunch("?foo=bar&shared=1")).toBe(true);
    expect(isSharedLaunch("?shared=0")).toBe(false);
    expect(isSharedLaunch("")).toBe(false);
  });

  test("watchLaunchQueue forwards the first launched file handle", async () => {
    let consumer: ((params: { files?: { getFile(): Promise<File> }[] }) => void) | undefined;
    vi.stubGlobal("window", {
      launchQueue: { setConsumer: (fn: typeof consumer) => { consumer = fn; } },
    });
    const received: File[] = [];
    watchLaunchQueue((f) => received.push(f));
    expect(consumer).toBeTypeOf("function");

    const fakeFile = new File(["0 HEAD\n0 TRLR\n"], "family.ged", { type: "text/plain" });
    consumer!({ files: [{ getFile: async () => fakeFile }] });
    await Promise.resolve();
    expect(received).toHaveLength(1);
    expect(received[0].name).toBe("family.ged");
  });

  test("manifest.webmanifest has valid icons, share_target, and file_handlers", () => {
    const manifestPath = resolve(process.cwd(), "public/manifest.webmanifest");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      display: string;
      icons: { src: string; sizes: string; purpose: string }[];
      share_target: { action: string; method: string; enctype: string; params: { files: { name: string; accept: string[] }[] } };
      file_handlers: { action: string; accept: Record<string, string[]> }[];
    };

    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of manifest.icons) {
      const diskPath = resolve(process.cwd(), "public", icon.src.replace(/^\.\//, ""));
      expect(existsSync(diskPath), icon.src).toBe(true);
    }
    expect(existsSync(resolve(process.cwd(), "public/icons/apple-touch-icon.png"))).toBe(true);
    expect(manifest.share_target.method).toBe("POST");
    expect(manifest.share_target.action).toBe("./share-target");
    expect(manifest.share_target.params.files[0].accept).toContain(".ged");
    expect(manifest.file_handlers[0].accept["text/x-gedcom"]).toContain(".ged");
  });
});
