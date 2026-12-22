// REST API client for Cyberpunk RED Adventurenator Studio

export const api = {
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

  getReference() {
    return this.json("/api/reference");
  },

  listProjects() {
    return this.json("/api/projects");
  },

  getProject(id) {
    return this.json(`/api/projects/${encodeURIComponent(id)}`);
  },

  createProject(payload) {
    return this.json("/api/projects", { method: "POST", body: JSON.stringify(payload) });
  },

  importProject(payload) {
    return this.json("/api/projects/import", { method: "POST", body: JSON.stringify(payload) });
  },

  saveProject(id, project) {
    return this.json(`/api/projects/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(project),
    });
  },

  deleteProject(id) {
    return this.json(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  duplicateProject(id) {
    return this.json(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
  },

  auditProject(id) {
    return this.json(`/api/projects/${encodeURIComponent(id)}/audit`);
  },

  generateGigSeed() {
    return this.json("/api/generators/gig-seed");
  },

  generateNetArch(difficulty = "Standard", floors = null) {
    const q = new URLSearchParams({ difficulty });
    if (floors) q.set("floors", String(floors));
    return this.json(`/api/generators/net-architecture?${q.toString()}`);
  },

  calculateNetCost(netObj) {
    return this.json("/api/calculators/net-cost", {
      method: "POST",
      body: JSON.stringify(netObj),
    });
  },

  async uploadAsset(file) {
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

  async previewHtml(projectId, pdfOptions) {
    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/preview-html`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pdfOptions),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.text();
  },

  async exportPdf(projectId, pdfOptions) {
    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/export-pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pdfOptions),
    });
    if (!res.ok) throw new Error(await res.text());
    const blob = await res.blob();
    const fname = res.headers.get("X-Saved-Filename") || "cyberpunk_red_adventure.pdf";
    return { blob, filename: fname };
  },
};
