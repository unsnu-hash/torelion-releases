"use strict";

const REPO = "unsnu-hash/torelion-releases";
const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
const RELEASES_BASE = `https://github.com/${REPO}/releases`;
const FALLBACK_TAG = "v0.1.0";

const state = {
  theme: "dark",
  shell: "ps",
  tag: FALLBACK_TAG,
  winName: `torelion-${FALLBACK_TAG}-windows-x64-setup.exe`,
  winUrl: `${RELEASES_BASE}/latest/download/torelion-${FALLBACK_TAG}-windows-x64-setup.exe`,
  apkName: `torelion-${FALLBACK_TAG}-android.apk`,
  apkUrl: `${RELEASES_BASE}/latest/download/torelion-${FALLBACK_TAG}-android.apk`,
  platform: detectPlatform(),
};

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage restriction (e.g., Tor Browser / strict privacy mode)
  }
}

function announce(message) {
  const el = document.getElementById("live-announcer");
  if (!el || !message) return;
  el.textContent = "";
  window.requestAnimationFrame(() => {
    el.textContent = message;
  });
}

function detectPlatform() {
  const ua = (navigator.userAgent || "").toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("windows") || ua.includes("win64") || ua.includes("win32")) return "windows";
  return "other";
}

function formatBytes(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return "";
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildBezelTicks() {
  const g = document.getElementById("bezel-ticks");
  if (!g) return;
  const ns = "http://www.w3.org/2000/svg";
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 72; i += 1) {
    const deg = i * 5;
    const isCardinal = deg % 90 === 0;
    const isMajor = deg % 30 === 0;
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", "130");
    line.setAttribute("x2", "130");
    line.setAttribute("y1", isCardinal ? "13" : isMajor ? "14" : "15.5");
    line.setAttribute("y2", isCardinal ? "22" : isMajor ? "20" : "18.5");
    line.setAttribute("stroke-width", isCardinal ? "1.2" : "0.85");
    line.setAttribute("stroke-opacity", isCardinal ? "0.52" : isMajor ? "0.28" : "0.14");
    line.setAttribute("transform", `rotate(${deg} 130 130)`);
    frag.appendChild(line);
  }
  g.appendChild(frag);
}

function updateVerifyCommand() {
  const cmdEl = document.getElementById("verify-cmd");
  if (!cmdEl) return;
  cmdEl.textContent =
    state.shell === "ps"
      ? `Get-FileHash .\\${state.winName} -Algorithm SHA256`
      : `sha256sum ${state.winName} ${state.apkName}`;
}

function applyPlatformRecommendation() {
  const recBtn = document.getElementById("recommended-btn");
  const recLabel = recBtn ? recBtn.querySelector("span") : null;
  const winCard = document.getElementById("card-windows");
  const apkCard = document.getElementById("card-android");
  const winRec = document.getElementById("rec-windows");
  const apkRec = document.getElementById("rec-android");

  winCard?.classList.toggle("is-recommended", state.platform === "windows");
  apkCard?.classList.toggle("is-recommended", state.platform === "android");
  winRec?.classList.toggle("hidden", state.platform !== "windows");
  apkRec?.classList.toggle("hidden", state.platform !== "android");

  if (!recBtn || !recLabel) return;
  if (state.platform === "windows") {
    recBtn.href = state.winUrl;
    recLabel.textContent = `Download Windows (${state.tag})`;
  } else if (state.platform === "android") {
    recBtn.href = state.apkUrl;
    recLabel.textContent = `Download Android (${state.tag})`;
  } else {
    recBtn.href = `${RELEASES_BASE}/latest`;
    recLabel.textContent = `Download Latest (${state.tag})`;
  }
}

function applyTheme(theme, shouldAnnounce = false) {
  state.theme = theme === "light" ? "light" : "dark";
  safeStorageSet("torelion_theme", state.theme);
  document.documentElement.setAttribute("data-theme", state.theme);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", state.theme === "light" ? "#ffffff" : "#000000");
  }

  const icon = document.getElementById("theme-icon");
  if (icon) {
    icon.textContent = state.theme === "dark" ? "◐" : "◑";
  }

  if (shouldAnnounce) {
    announce(state.theme === "dark" ? "Dark theme enabled" : "Light theme enabled");
  }
}

function parseSha256Sums(text) {
  const map = new Map();
  text.split(/\r?\n/).forEach((line) => {
    const match = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (match) {
      map.set(match[2].trim(), match[1].toLowerCase());
    }
  });
  return map;
}

function applyChecksumsFromMap(sumsMap) {
  if (!sumsMap || sumsMap.size === 0) return;
  const winShaEl = document.getElementById("win-sha");
  const apkShaEl = document.getElementById("apk-sha");

  for (const [filename, hash] of sumsMap.entries()) {
    if (filename.endsWith(".exe") && winShaEl) {
      winShaEl.textContent = hash;
    } else if (filename.endsWith(".apk") && apkShaEl) {
      apkShaEl.textContent = hash;
    }
  }
}

async function fetchTextSafe(url) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function decodeManifestPayload(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (typeof raw.version === "string" && raw.version.trim()) {
    return raw;
  }
  if (
    raw.encoding === "gzip+json" &&
    typeof raw.payloadBase64 === "string" &&
    typeof DecompressionStream === "function"
  ) {
    try {
      const bin = atob(raw.payloadBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      const text = await new Response(stream).text();
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function filenameFromUrl(url) {
  if (typeof url !== "string" || !url) return "";
  try {
    const parts = new URL(url).pathname.split("/");
    return parts[parts.length - 1] || "";
  } catch {
    return "";
  }
}

async function hydrateReleaseData() {
  const metaEl = document.getElementById("release-meta");
  const winLink = document.getElementById("win-download");
  const apkLink = document.getElementById("apk-download");
  const winSizeEl = document.getElementById("win-size");
  const apkSizeEl = document.getElementById("apk-size");
  const winShaEl = document.getElementById("win-sha");
  const apkShaEl = document.getElementById("apk-sha");

  const [localSums, localManifestRaw, apiRelease] = await Promise.all([
    fetchTextSafe("./SHA256SUMS.txt"),
    fetchJsonSafe("./update-manifest.json"),
    fetchJsonSafe(API_LATEST),
  ]);

  if (localSums) {
    applyChecksumsFromMap(parseSha256Sums(localSums));
  }

  const localManifest = await decodeManifestPayload(localManifestRaw);
  if (localManifest && typeof localManifest.version === "string" && localManifest.version.trim()) {
    const rawTag =
      typeof localManifest.tag === "string" && localManifest.tag.trim()
        ? localManifest.tag.trim()
        : localManifest.version.trim();
    const mTag = rawTag.startsWith("v") ? rawTag : `v${rawTag}`;
    state.tag = mTag;
    if (metaEl) {
      metaEl.textContent = `${mTag} · GitHub Releases`;
    }
    if (typeof localManifest.winUrl === "string" && localManifest.winUrl.startsWith("https://")) {
      state.winUrl = localManifest.winUrl;
      state.winName = filenameFromUrl(localManifest.winUrl) || state.winName;
      if (winLink) winLink.href = state.winUrl;
    }
    if (typeof localManifest.apkUrl === "string" && localManifest.apkUrl.startsWith("https://")) {
      state.apkUrl = localManifest.apkUrl;
      state.apkName = filenameFromUrl(localManifest.apkUrl) || state.apkName;
      if (apkLink) apkLink.href = state.apkUrl;
    }
    if (typeof localManifest.apkSizeBytes === "number" && apkSizeEl) {
      const formatted = formatBytes(localManifest.apkSizeBytes);
      if (formatted) apkSizeEl.textContent = formatted;
    }
    if (typeof localManifest.winSha256 === "string" && /^[a-fA-F0-9]{64}$/.test(localManifest.winSha256) && winShaEl && winShaEl.textContent === "—") {
      winShaEl.textContent = localManifest.winSha256.toLowerCase();
    }
    if (typeof localManifest.apkSha256 === "string" && /^[a-fA-F0-9]{64}$/.test(localManifest.apkSha256) && apkShaEl && apkShaEl.textContent === "—") {
      apkShaEl.textContent = localManifest.apkSha256.toLowerCase();
    }
  }

  if (apiRelease && typeof apiRelease.tag_name === "string" && apiRelease.tag_name.trim()) {
    state.tag = apiRelease.tag_name.trim();
    const published = apiRelease.published_at ? apiRelease.published_at.slice(0, 10) : "";
    if (metaEl) {
      metaEl.textContent = published
        ? `${state.tag} · ${published} · GitHub Releases`
        : `${state.tag} · GitHub Releases`;
    }

    const assets = Array.isArray(apiRelease.assets) ? apiRelease.assets : [];
    const winAsset = assets.find((a) => a.name && a.name.endsWith(".exe"));
    const apkAsset = assets.find((a) => a.name && a.name.endsWith(".apk"));

    if (winAsset) {
      state.winName = winAsset.name;
      state.winUrl = winAsset.browser_download_url;
      if (winLink) winLink.href = state.winUrl;
      if (winSizeEl && winAsset.size) winSizeEl.textContent = formatBytes(winAsset.size);
    }

    if (apkAsset) {
      state.apkName = apkAsset.name;
      state.apkUrl = apkAsset.browser_download_url;
      if (apkLink) apkLink.href = state.apkUrl;
      if (apkSizeEl && apkAsset.size) apkSizeEl.textContent = formatBytes(apkAsset.size);
    }
  }

  updateVerifyCommand();
  applyPlatformRecommendation();
}

function initShellTabs() {
  const tabs = Array.from(document.querySelectorAll(".tab-btn"));
  if (tabs.length === 0) return;

  function activateTab(tab, focusTab = false) {
    state.shell = tab.getAttribute("data-shell") === "sh" ? "sh" : "ps";
    tabs.forEach((btn) => {
      const isSelected = btn === tab;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
      btn.setAttribute("tabindex", isSelected ? "0" : "-1");
    });
    updateVerifyCommand();
    if (focusTab) tab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => activateTab(tab, false));
    tab.addEventListener("keydown", (e) => {
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        activateTab(tabs[nextIdx], true);
      }
    });
  });
}

function initCopyButtons() {
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy");
      const targetEl = targetId ? document.getElementById(targetId) : null;
      const text = targetEl ? (targetEl.textContent || "").trim() : "";
      if (!text || text === "—") return;

      try {
        await navigator.clipboard.writeText(text);
        btn.classList.add("copied");
        btn.textContent = "Copied";
        announce("Copied to clipboard");
        window.setTimeout(() => {
          btn.classList.remove("copied");
          btn.textContent = "Copy";
        }, 1500);
      } catch {
        // Ignore if clipboard API is unavailable
      }
    });
  });
}

function initControls() {
  buildBezelTicks();
  applyTheme(safeStorageGet("torelion_theme") || "dark", false);
  applyPlatformRecommendation();
  updateVerifyCommand();

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });
  }

  initShellTabs();
  initCopyButtons();
}

document.addEventListener("DOMContentLoaded", () => {
  initControls();
  hydrateReleaseData();
});
