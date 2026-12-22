// Central reactive store & debounced autosave for Cyberpunk RED Adventurenator Studio

import { api } from "./api.js";

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function toast(msg, kind = "info") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

export const store = {
  srd: null,
  projectsList: [],
  project: null,
  activeView: "overview",
  // Sub-selections per editor
  activeEpisodeId: null, // or "campaign" in Beat Chart view
  selectedBeatId: null,
  selectedEdgeId: null,
  selectedLocationId: null,
  selectedNpcId: null,
  selectedEncounterId: null,
  selectedNetId: null,
  selectedFactionId: null,
  selectedHandoutId: null,
  // Autosave
  dirty: false,
  saving: false,
  _saveTimer: null,
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  emit(reason = "update") {
    for (const fn of this.listeners) fn(reason);
  },

  markDirty(immediateRender = false) {
    this.dirty = true;
    this._updateSavePill();
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.saveNow(), 900);
    if (immediateRender) this.emit("data");
    else this.emit("counts");
  },

  _updateSavePill() {
    const el = document.getElementById("save-status");
    if (!el) return;
    if (this.saving) {
      el.className = "save-pill saving";
      el.textContent = "◌ SAVING...";
    } else if (this.dirty) {
      el.className = "save-pill dirty";
      el.textContent = "● UNSAVED";
    } else {
      el.className = "save-pill saved";
      el.textContent = "● SAVED";
    }
  },

  async saveNow(showToast = false) {
    if (!this.project) return;
    clearTimeout(this._saveTimer);
    this.saving = true;
    this._updateSavePill();
    try {
      const saved = await api.saveProject(this.project.id, this.project);
      this.project.updated_at = saved.updated_at;
      this.dirty = false;
      this.saving = false;
      this._updateSavePill();
      if (showToast) toast("Project saved to disk.", "ok");
      // Refresh list metadata silently
      api.listProjects().then((d) => {
        this.projectsList = d.projects || [];
        this.emit("projects_list");
      });
    } catch (e) {
      this.saving = false;
      this._updateSavePill();
      toast(`Save failed: ${e.message}`, "err");
    }
  },

  setProject(proj) {
    this.project = proj;
    this.dirty = false;
    this.activeEpisodeId = proj.episodes?.[0]?.id || "campaign";
    this.selectedBeatId = proj.episodes?.[0]?.beat_chart?.nodes?.[0]?.id || null;
    this.selectedEdgeId = null;
    this.selectedLocationId = proj.locations?.[0]?.id || null;
    this.selectedNpcId = proj.npcs?.[0]?.id || null;
    this.selectedEncounterId = proj.encounters?.[0]?.id || null;
    this.selectedNetId = proj.net_architectures?.[0]?.id || null;
    this.selectedFactionId = proj.factions?.[0]?.id || null;
    this.selectedHandoutId = proj.handouts?.[0]?.id || null;
    this._updateSavePill();
    this.emit("project");
  },

  getActiveChart() {
    if (!this.project) return null;
    if (this.activeEpisodeId === "campaign") {
      return this.project.campaign_beat_chart;
    }
    const ep = this.project.episodes.find((e) => e.id === this.activeEpisodeId) || this.project.episodes[0];
    return ep ? ep.beat_chart : this.project.campaign_beat_chart;
  },

  getActiveEpisode() {
    if (!this.project) return null;
    return this.project.episodes.find((e) => e.id === this.activeEpisodeId) || this.project.episodes[0] || null;
  },
};

export function calcCorebookHP(body, will) {
  const b = Number(body) || 2;
  const w = Number(will) || 2;
  const hp = 10 + 5 * Math.ceil((b + w) / 2);
  return { hp, sw: Math.ceil(hp / 2), ds: b };
}
