// Dual-Mode API Router:
// - Primary on PC: FastAPI Python local server (file storage + Playwright Headless Chromium PDF)
// - Automatic Serverless Offline PWA on Phone / GitHub Pages / Offline: IndexedDB + Browser Book Compiler

import {
  compileAdventureBookHtml,
  downloadTextFile,
  renderBeatChartSvgClient,
  renderNetArchitectureSvgClient,
  triggerBrowserPrintPdf,
} from "./book_compiler.js";
import {
  auditProjectOffline,
  calculateNetCostSync,
  createProjectOffline,
  deleteProjectOffline,
  duplicateProjectOffline,
  exportMarkdownOffline,
  generateGigSeedOffline,
  generateNetArchOffline,
  getProjectOffline,
  getReferenceOffline,
  importProjectOffline,
  listProjectsOffline,
  saveProjectOffline,
} from "./offline_engine.js";

function compressImageDataUrl(file, maxDim = 1400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      if (file.type === "image/svg+xml" || rawUrl.length < 320_000) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const api = {
  mode: "server", // "server" (Python PC) or "offline" (Serverless Phone PWA)
  _srdCache: null,

  async detectMode() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "offline") {
      this.mode = "offline";
      return this.mode;
    }

    // Only probe the local Python FastAPI server on local/LAN hosts (or explicit ?mode=server).
    // On GitHub Pages / Cloudflare / public static hosts, boot straight into Offline PWA in 0ms!
    const host = window.location.hostname;
    const isLocalHost =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host);

    if (!isLocalHost && params.get("mode") !== "server") {
      this.mode = "offline";
      return this.mode;
    }

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1400);
      const res = await fetch("/api/reference", { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        this._srdCache = await res.json();
        this.mode = "server";
        return "server";
      }
    } catch (_) {}
    this.mode = "offline";
    return "offline";
  },

  isOffline() {
    return this.mode === "offline";
  },

  async json(url, opts = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts,
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `HTTP ${res.status}`);
    }
    return res.json();
  },

  async getReference() {
    if (this._srdCache) return this._srdCache;
    if (this.isOffline()) {
      this._srdCache = await getReferenceOffline();
      return this._srdCache;
    }
    this._srdCache = await this.json("/api/reference");
    return this._srdCache;
  },

  listProjects() {
    if (this.isOffline()) return listProjectsOffline();
    return this.json("/api/projects");
  },

  getProject(id) {
    if (this.isOffline()) return getProjectOffline(id);
    return this.json(`/api/projects/${encodeURIComponent(id)}`);
  },

  createProject(payload) {
    if (this.isOffline()) return createProjectOffline(payload);
    return this.json("/api/projects", { method: "POST", body: JSON.stringify(payload) });
  },

  importProject(payload) {
    if (this.isOffline()) return importProjectOffline(payload);
    return this.json("/api/projects/import", { method: "POST", body: JSON.stringify(payload) });
  },

  saveProject(id, project) {
    if (this.isOffline()) return saveProjectOffline(id, project);
    return this.json(`/api/projects/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(project),
    });
  },

  deleteProject(id) {
    if (this.isOffline()) return deleteProjectOffline(id);
    return this.json(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  duplicateProject(id) {
    if (this.isOffline()) return duplicateProjectOffline(id);
    return this.json(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
  },

  async auditProject(id, projectObj = null) {
    if (this.isOffline()) {
      const p = projectObj || (await getProjectOffline(id));
      return auditProjectOffline(p);
    }
    return this.json(`/api/projects/${encodeURIComponent(id)}/audit`);
  },

  generateGigSeed() {
    if (this.isOffline()) return generateGigSeedOffline();
    return this.json("/api/generators/gig-seed");
  },

  generateNetArch(difficulty = "Standard", floors = null) {
    if (this.isOffline()) return generateNetArchOffline(difficulty, floors);
    const q = new URLSearchParams({ difficulty });
    if (floors) q.set("floors", String(floors));
    return this.json(`/api/generators/net-architecture?${q.toString()}`);
  },

  async calculateNetCost(netObj) {
    if (this.isOffline()) {
      const srd = await this.getReference();
      return calculateNetCostSync(srd, netObj);
    }
    return this.json("/api/calculators/net-cost", {
      method: "POST",
      body: JSON.stringify(netObj),
    });
  },

  async uploadAsset(file) {
    if (this.isOffline()) {
      const url = await compressImageDataUrl(file);
      return { url };
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
    return this.json("/api/assets/upload", {
      method: "POST",
      body: JSON.stringify({ filename: file.name || "upload.png", data_base64: dataUrl }),
    });
  },

  async getNetSvg(projectId, netObj, theme = "noir_dark") {
    if (this.isOffline()) {
      const srd = await this.getReference();
      return renderNetArchitectureSvgClient(netObj, srd, theme);
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/net/${encodeURIComponent(netObj.id)}.svg?theme=${encodeURIComponent(theme)}&t=${Date.now()}`);
    if (!res.ok) throw new Error("SVG render failed");
    return res.text();
  },

  async downloadBeatChartSvg(project, activeEpisodeId, theme = "official_red") {
    if (this.isOffline()) {
      const chart = activeEpisodeId === "campaign"
        ? project.campaign_beat_chart
        : (project.episodes.find((e) => e.id === activeEpisodeId)?.beat_chart || project.episodes[0]?.beat_chart);
      const svg = renderBeatChartSvgClient(chart, theme);
      downloadTextFile(svg, `${project.id}_beat_chart.svg`, "image/svg+xml;charset=utf-8");
      return;
    }
    const url = `/api/projects/${encodeURIComponent(project.id)}/beat-chart.svg?episode_id=${encodeURIComponent(activeEpisodeId)}&theme=${encodeURIComponent(theme)}`;
    window.open(url, "_blank");
  },

  async previewHtml(project, pdfOptions) {
    if (this.isOffline()) {
      const srd = await this.getReference();
      return compileAdventureBookHtml(project, pdfOptions, srd);
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/preview-html`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pdfOptions),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.text();
  },

  async exportPdf(project, pdfOptions) {
    if (this.isOffline()) {
      const srd = await this.getReference();
      const html = compileAdventureBookHtml(project, pdfOptions, srd);
      triggerBrowserPrintPdf(html);
      return { printed: true };
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/export-pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pdfOptions),
    });
    if (!res.ok) throw new Error(await res.text());
    const blob = await res.blob();
    const fname = res.headers.get("X-Saved-Filename") || "cyberpunk_red_adventure.pdf";
    return { blob, filename: fname, printed: false };
  },

  async downloadHtmlBook(project, pdfOptions) {
    const html = await this.previewHtml(project, pdfOptions);
    const slug = (project.title || "cyberpunk_adventure").replace(/[^a-zA-Z0-9]+/g, "_").toLowerCase();
    downloadTextFile(html, `${slug}_book.html`, "text/html;charset=utf-8");
  },

  exportMarkdown(project) {
    if (this.isOffline()) {
      const md = exportMarkdownOffline(project);
      downloadTextFile(md, `${project.id}.md`, "text/markdown;charset=utf-8");
      return;
    }
    window.open(`/api/projects/${encodeURIComponent(project.id)}/export-markdown`, "_blank");
  },
};
