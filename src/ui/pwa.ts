/* PWA helpers: Service Worker registration, OS File Handling launchQueue, Web Share Target URL check, and install prompt. */
import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface LaunchFileHandle {
  getFile(): Promise<File>;
}

interface LaunchParams {
  files?: LaunchFileHandle[];
}

interface LaunchQueue {
  setConsumer(consumer: (params: LaunchParams) => void): void;
}

declare global {
  interface Window {
    launchQueue?: LaunchQueue;
  }
  interface Navigator {
    standalone?: boolean;
  }
}

/** Registers the offline Service Worker in production builds (never interferes with Vite HMR in dev). */
export function registerServiceWorker(prod: boolean, baseUrl: string): void {
  if (!prod || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(`${baseUrl}sw.js`).catch(() => {
      /* offline caching is optional; private windows or restricted origins may block registration */
    });
  });
}

/** Whether the page was opened via the Web Share Target redirect (?shared=1). */
export function isSharedLaunch(search = typeof location === "undefined" ? "" : location.search): boolean {
  return new URLSearchParams(search).get("shared") === "1";
}

/** Removes the ?shared=1 flag from the address bar so a reload does not re-trigger share handling. */
export function clearSharedParam(): void {
  if (typeof location === "undefined" || typeof history === "undefined") return;
  const url = new URL(location.href);
  if (!url.searchParams.has("shared")) return;
  url.searchParams.delete("shared");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
}

/** Whether Arbora is running as an installed standalone PWA. */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches === true || navigator.standalone === true;
}

/** Listens for .ged files opened via OS File Handling API (desktop / Android installed PWA). */
export function watchLaunchQueue(onFile: (file: File) => void): void {
  if (typeof window === "undefined" || !window.launchQueue) return;
  window.launchQueue.setConsumer((params) => {
    const first = params.files?.[0];
    if (!first) return;
    void first.getFile().then(onFile).catch(() => { /* ignore unreadable handle */ });
  });
}

/** Captures the browser's install prompt so the UI can offer a clean "Install app" button. */
export function useInstallPrompt(): { canInstall: boolean; install: () => Promise<void> } {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setDeferred(null);
  }, [deferred]);

  return { canInstall: !!deferred && !isStandalone(), install };
}
