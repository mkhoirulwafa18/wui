import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const WINDOWS_BROWSER_CANDIDATES = [
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files (x86)/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
];

const MAC_BROWSER_CANDIDATES = [
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
];

const LINUX_BROWSER_CANDIDATES = [
  "/usr/bin/brave-browser",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

export function detectSystemBrowserPath() {
  if (process.env.WUI_BROWSER_PATH && fs.existsSync(process.env.WUI_BROWSER_PATH)) {
    return process.env.WUI_BROWSER_PATH;
  }

  const localAppData = process.env.LOCALAPPDATA || "";
  const extraWin = localAppData
    ? [
        path.join(localAppData, "BraveSoftware/Brave-Browser/Application/brave.exe"),
        path.join(localAppData, "Google/Chrome/Application/chrome.exe"),
      ]
    : [];

  const candidates =
    process.platform === "win32"
      ? [...extraWin, ...WINDOWS_BROWSER_CANDIDATES]
      : process.platform === "darwin"
      ? MAC_BROWSER_CANDIDATES
      : LINUX_BROWSER_CANDIDATES;

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {}
  }
  return null;
}

/**
 * Resilient Playwright browser launcher for WUI REA Lab.
 * Resolution order:
 * 1. Explicit WUI_BROWSER_PATH env
 * 2. Playwright channel: "chrome"
 * 3. Playwright channel: "msedge"
 * 4. Detected system Brave / Chrome / Edge binary
 * 5. Playwright bundled Chromium fallback
 */
export async function launchReaBrowser(options = {}) {
  const { headless = true, args = [], ...rest } = options;
  const baseArgs = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    ...args,
  ];

  const attempts = [];

  if (process.env.WUI_BROWSER_PATH && fs.existsSync(process.env.WUI_BROWSER_PATH)) {
    attempts.push({
      label: `env:${path.basename(process.env.WUI_BROWSER_PATH)}`,
      config: { headless, executablePath: process.env.WUI_BROWSER_PATH, args: baseArgs, ...rest },
    });
  }

  attempts.push(
    { label: "channel:chrome", config: { headless, channel: "chrome", args: baseArgs, ...rest } },
    { label: "channel:msedge", config: { headless, channel: "msedge", args: baseArgs, ...rest } }
  );

  const detected = detectSystemBrowserPath();
  if (detected) {
    attempts.push({
      label: `system:${path.basename(detected)}`,
      config: { headless, executablePath: detected, args: baseArgs, ...rest },
    });
  }

  attempts.push({
    label: "playwright:bundled",
    config: { headless, args: baseArgs, ...rest },
  });

  const errors = [];
  for (const attempt of attempts) {
    try {
      const browser = await chromium.launch(attempt.config);
      console.log(`[REA Browser] Launched via ${attempt.label}`);
      return browser;
    } catch (err) {
      errors.push(`${attempt.label}: ${err?.message?.split("\n")[0] || String(err)}`);
    }
  }

  throw new Error(
    `Failed to launch any Chromium browser (Chrome/Edge/Brave/Playwright). Attempts:\n${errors.join("\n")}`
  );
}
