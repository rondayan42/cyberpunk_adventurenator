// Main Router, Top Bar, Keyboard Shortcuts & Project Library / New Adventure Wizard

import { api } from "./api.js";
import { HERO_ART } from "./art_catalog.js";
import { renderBeatChartView } from "./beat_chart.js";
import { renderFactionsView, renderManuscriptView, renderOverviewView, renderRewardsView } from "./editors.js";
import { renderPdfStudioView } from "./pdf_studio.js";
import { initReferenceDrawer } from "./reference_drawer.js";
import { renderLiveSessionView } from "./session_manager.js";
import { escHtml, store, toast } from "./state.js";
import { renderEncountersView, renderHandoutsView, renderLocationsView, renderNpcsView, renderNetView } from "./world_editors.js";

const FORMAT_BADGES = {
  oneshot_screamsheet: "ONE-SHOT",
  multi_session_gig: "MULTI-SESSION",
  mini_campaign: "MINI-CAMPAIGN",
  full_campaign: "FULL CAMPAIGN",
  sandbox_district: "SANDBOX",
};

function updateHeaderAndCounts() {
  const p = store.project;
  const switcher = document.getElementById("project-switcher");
  if (switcher && store.projectsList.length) {
    switcher.innerHTML = store.projectsList
      .map((item) => `<option value="${escHtml(item.id)}" ${p?.id === item.id ? "selected" : ""}>${escHtml(item.title)}</option>`)
      .join("");
  }
  if (!p) return;

  const totalBeats = (p.episodes || []).reduce((acc, e) => acc + (e.beat_chart?.nodes?.length || 0), 0);
  const totalMins = (p.episodes || []).reduce((acc, e) => acc + (e.beat_chart?.nodes || []).reduce((a, b) => a + (b.duration_minutes || 30), 0), 0);

  document.getElementById("format-badge").textContent = FORMAT_BADGES[p.adventure_format] || "ADVENTURE";
  document.getElementById("runtime-badge").textContent = `~${(totalMins / 60).toFixed(1)} HRS`;

  const setCnt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
  setCnt("cnt-live", `S${p.live_session?.session_number || 1}`);
  setCnt("cnt-factions", (p.factions?.length || 0) + (p.clocks?.length || 0));
  setCnt("cnt-beats", totalBeats + (p.campaign_beat_chart?.nodes?.length || 0));
  setCnt("cnt-episodes", p.episodes?.length || 0);
  setCnt("cnt-locations", p.locations?.length || 0);
  setCnt("cnt-npcs", p.npcs?.length || 0);
  setCnt("cnt-encounters", p.encounters?.length || 0);
  setCnt("cnt-net", p.net_architectures?.length || 0);
  setCnt("cnt-handouts", p.handouts?.length || 0);
}

function renderActiveView() {
  const ws = document.getElementById("workspace");
  if (ws._cleanup) { ws._cleanup(); ws._cleanup = null; }

  ws.classList.toggle("canvas-mode", store.activeView === "beatchart");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === store.activeView));

  if (!store.project) {
    ws.innerHTML = `<div class="panel"><p>Loading Cyberpunk RED Adventure Studio...</p></div>`;
    return;
  }

  switch (store.activeView) {
    case "live": renderLiveSessionView(ws); break;
    case "overview": renderOverviewView(ws); break;
    case "factions": renderFactionsView(ws); break;
    case "beatchart": renderBeatChartView(ws); break;
    case "manuscript": renderManuscriptView(ws); break;
    case "locations": renderLocationsView(ws); break;
    case "npcs": renderNpcsView(ws); break;
    case "encounters": renderEncountersView(ws); break;
    case "net": renderNetView(ws); break;
    case "handouts": renderHandoutsView(ws); break;
    case "rewards": renderRewardsView(ws); break;
    case "pdf": renderPdfStudioView(ws); break;
    default: renderOverviewView(ws);
  }
}

function openProjectLibraryModal() {
  const root = document.getElementById("modal-root");
  const srd = store.srd;
  root.classList.remove("hidden");

  root.innerHTML = `
    <div class="modal-box">
      <div class="modal-head">
        <h2>PROJECT LIBRARY &amp; NEW ADVENTURE WIZARD</h2>
        <button class="btn btn-ghost btn-sm" id="mod-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="panel panel-accent">
          <div class="panel-title"><span>Create New Cyberpunk RED Adventure or Campaign</span></div>
          <div class="grid-2">
            <div class="field"><label>Title</label><input type="text" id="new-title" placeholder="e.g. Chrome Reckoning, Neon Dust..." /></div>
            <div class="field"><label>Author</label><input type="text" id="new-author" value="Gamemaster" /></div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label>Adventure Blueprint &amp; Beat Chart Template</label>
              <select id="new-tpl">
                ${Object.entries(srd.adventure_templates).map(([k, t]) => `<option value="${k}">${escHtml(t.name)} (${escHtml(t.duration)})</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>Scope / Format</label>
              <select id="new-fmt">
                <option value="">Use Template Default</option>
                <option value="oneshot_screamsheet">Screamsheet One-Shot</option>
                <option value="multi_session_gig">Multi-Session Gig</option>
                <option value="mini_campaign">Mini-Campaign Arc (Multiple Episodes)</option>
                <option value="full_campaign">Full Campaign Sourcebook</option>
                <option value="sandbox_district">Living District Sandbox</option>
              </select>
            </div>
          </div>
          <div class="btn-row" style="justify-content:space-between;">
            <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
              ⬆ Import Adventure JSON
              <input type="file" id="import-json-input" accept=".json" style="display:none;" />
            </label>
            <button class="btn btn-primary" id="btn-create-proj">+ Create &amp; Open Project</button>
          </div>
        </div>

        <div class="panel-title" style="margin-top:14px;"><span>Your Saved Projects (${store.projectsList.length})</span></div>
        <div class="proj-card-grid">
          ${store.projectsList.map((item) => `
            <div class="proj-visual-card ${store.project?.id === item.id ? "active" : ""}">
              <img class="proj-visual-thumb" src="${escHtml(item.cover_image || HERO_ART.nightcity)}" alt="" />
              <div style="flex:1;min-width:0;">
                <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span>${escHtml(item.title)}</span>
                  <span class="badge badge-red">${FORMAT_BADGES[item.adventure_format] || item.adventure_format}</span>
                </div>
                <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--muted);margin:4px 0 8px 0;">
                  ${escHtml(item.primary_district)} · ${item.episode_count} Ep · ${item.beat_count} Beats · ${item.npc_count} NPCs
                </div>
                <div class="btn-row">
                  <button class="btn btn-cyan btn-sm" data-open-proj="${item.id}">Open</button>
                  <button class="btn btn-ghost btn-sm" data-dup-proj="${item.id}">Duplicate</button>
                  <button class="btn btn-danger btn-sm" data-del-proj="${item.id}">Delete</button>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;

  const close = () => root.classList.add("hidden");
  root.querySelector("#mod-close").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); });

  root.querySelector("#btn-create-proj").addEventListener("click", async () => {
    const title = root.querySelector("#new-title").value.trim() || "Untitled Night City Gig";
    const author = root.querySelector("#new-author").value.trim() || "Gamemaster";
    const template_key = root.querySelector("#new-tpl").value;
    const adventure_format = root.querySelector("#new-fmt").value || null;
    try {
      const created = await api.createProject({ title, author, template_key, adventure_format });
      const list = await api.listProjects();
      store.projectsList = list.projects || [];
      store.setProject(created);
      close();
      toast(`Created "${created.title}"!`, "ok");
    } catch (err) {
      toast(`Failed to create project: ${err.message}`, "err");
    }
  });

  root.querySelector("#import-json-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const imported = await api.importProject(parsed);
      const list = await api.listProjects();
      store.projectsList = list.projects || [];
      store.setProject(imported);
      close();
      toast(`Imported "${imported.title}"!`, "ok");
    } catch (err) {
      toast(`Import failed: ${err.message}`, "err");
    }
  });

  root.querySelectorAll("[data-open-proj]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (store.dirty) await store.saveNow(false);
      const proj = await api.getProject(btn.dataset.openProj);
      store.setProject(proj);
      close();
    });
  });

  root.querySelectorAll("[data-dup-proj]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const dup = await api.duplicateProject(btn.dataset.dupProj);
      const list = await api.listProjects();
      store.projectsList = list.projects || [];
      store.setProject(dup);
      close();
      toast(`Duplicated as "${dup.title}"!`, "ok");
    });
  });

  root.querySelectorAll("[data-del-proj]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (store.projectsList.length <= 1) {
        toast("Cannot delete your only remaining project.", "err");
        return;
      }
      if (!confirm("Delete this project permanently?")) return;
      await api.deleteProject(btn.dataset.delProj);
      const list = await api.listProjects();
      store.projectsList = list.projects || [];
      if (store.project?.id === btn.dataset.delProj && store.projectsList.length) {
        const first = await api.getProject(store.projectsList[0].id);
        store.setProject(first);
      }
      openProjectLibraryModal();
      toast("Project deleted.", "info");
    });
  });
}

async function boot() {
  initReferenceDrawer();

  // Mobile sidebar drawer controls
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  const closeMobileMenu = () => {
    sidebar?.classList.remove("open");
    backdrop?.classList.add("hidden");
  };
  document.getElementById("btn-mobile-menu")?.addEventListener("click", () => {
    const opening = !sidebar?.classList.contains("open");
    sidebar?.classList.toggle("open", opening);
    backdrop?.classList.toggle("hidden", !opening);
  });
  backdrop?.addEventListener("click", closeMobileMenu);

  // Navigation buttons
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.activeView = btn.dataset.view;
      closeMobileMenu();
      renderActiveView();
    });
  });

  window.addEventListener("studio:navigate", (e) => {
    store.activeView = e.detail;
    closeMobileMenu();
    renderActiveView();
  });

  document.getElementById("btn-save")?.addEventListener("click", () => store.saveNow(true));
  document.getElementById("btn-run-table")?.addEventListener("click", () => {
    store.activeView = "live";
    closeMobileMenu();
    renderActiveView();
  });
  document.getElementById("btn-quick-pdf")?.addEventListener("click", () => {
    store.activeView = "pdf";
    closeMobileMenu();
    renderActiveView();
  });
  document.getElementById("btn-projects")?.addEventListener("click", () => { closeMobileMenu(); openProjectLibraryModal(); });
  document.getElementById("btn-open-library")?.addEventListener("click", () => { closeMobileMenu(); openProjectLibraryModal(); });

  document.getElementById("project-switcher")?.addEventListener("change", async (e) => {
    if (store.dirty) await store.saveNow(false);
    const proj = await api.getProject(e.target.value);
    store.setProject(proj);
  });

  // Ctrl+S shortcut
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      store.saveNow(true);
    }
  });

  store.subscribe((reason) => {
    updateHeaderAndCounts();
    if (reason === "project" || reason === "data") {
      renderActiveView();
    }
  });

  // Register Offline PWA Service Worker (safely bypasses /api/* when running on PC Python server)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        nw?.addEventListener("statechange", () => {
          if (nw.state === "installed" && api.isOffline()) {
            toast("Offline cache ready — safe to use in Airplane Mode!", "ok");
          }
        });
      });
    }).catch(() => {});
  }

  // Detect Mode: PC Python Server (primary for PC) vs Serverless Offline PWA (Phone / GitHub Pages)
  try {
    const mode = await api.detectMode();
    const badge = document.getElementById("mode-badge");
    if (badge) {
      if (mode === "offline") {
        badge.className = "badge badge-cyan hide-sm";
        badge.textContent = "OFFLINE PWA";
        badge.title = "Serverless Device Storage (IndexedDB) + Browser Print-to-PDF";
      } else {
        badge.className = "badge badge-green hide-sm";
        badge.textContent = "PC SERVER";
        badge.title = "Local Python FastAPI Server + Playwright Headless Chromium PDF";
      }
    }

    const [srd, listRes] = await Promise.all([api.getReference(), api.listProjects()]);
    store.srd = srd;
    store.projectsList = listRes.projects || [];
    if (store.projectsList.length) {
      const first = await api.getProject(store.projectsList[0].id);
      store.setProject(first);
    } else {
      const created = await api.createProject({ title: "New Night City Gig" });
      store.projectsList = (await api.listProjects()).projects || [];
      store.setProject(created);
    }
  } catch (err) {
    toast(`Startup error: ${err.message}`, "err");
  }
}

boot();
