// Current Game Manager ("RUN TABLE // LIVE SESSION COMMAND")
// Syncs live with every Episode, Beat Chart, Clock, Faction, NPC, Encounter, NET Architecture, Location, and Handout in the active Adventure!

import { HERO_ART, PORTRAIT_GALLERY, getDefaultPortrait, renderEkgSvg } from "./art_catalog.js";
import { downloadTextFile } from "./book_compiler.js";
import {
  d,
  ensureLiveSession,
  getWoundState,
  launchNetRun,
  logSessionEvent,
  renderFirefightTab,
  renderNetRunTab,
  rollCpr1d10,
  rollCriticalInjury,
  rollDamageDice,
  spawnEncounterIntoCombat,
  syncCrewIntoCombat,
} from "./session_combat.js";
import { calcCorebookHP, escHtml, store, toast, uid } from "./state.js";

let activeSubTab = "runner";
let timerHandle = null;
let timerRunning = false;

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function renderClockMiniSvg(clock) {
  const segs = Math.max(2, Math.min(12, clock.segments || 6));
  const filled = Math.max(0, Math.min(segs, clock.filled || 0));
  const sz = 52, cx = 26, cy = 26, r = 22;
  const col = ["Threat", "Faction Scheme", "Mission Timer"].includes(clock.clock_type) ? "#E61E2A" : "#06B6D4";
  let paths = "";
  for (let i = 0; i < segs; i++) {
    const a0 = -Math.PI / 2 + (2 * Math.PI * i) / segs;
    const a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / segs;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    paths += `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${i < filled ? col : "#151926"}" stroke="#090A0F" stroke-width="1.5" data-live-clk-seg="${i + 1}" style="cursor:pointer"/>`;
  }
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}">${paths}<circle cx="${cx}" cy="${cy}" r="5" fill="#090A0F"/></svg>`;
}

// Full-Screen Spoiler-Free Player Handout Presenter Modal
function openPlayerPresenterModal(hnd) {
  const root = document.getElementById("modal-root");
  if (!root || !hnd) return;
  root.classList.remove("hidden");

  let propHtml = "";
  if (hnd.handout_type === "screamsheet") {
    const words = (hnd.masthead || "NIGHT CITY TODAY").split(" ");
    propHtml = `
      <div class="nct-preview" style="font-size:13.5px;">
        <div class="nct-top"><span>▮▮▮▮ DATA POOL // ${escHtml(hnd.timestamp)}</span><span>AGENT FEED [LIVE] 🔋 88%</span></div>
        <div class="nct-brand"><strong>${escHtml(words[0])} <span>${escHtml(words.slice(1).join(" "))}</span></strong><small style="font-family:monospace;color:#666;">YOUR NEWS, YOUR WAY</small></div>
        <div class="nct-tabs">
          ${["GOSSIP", "OPINION", "WEATHER", "TECH", "LIFESTYLE", "LOCAL", "BUSINESS", "WORLD"].map((t) => `<div class="nct-t ${t === (hnd.active_tab || "").toUpperCase() ? "active" : ""}">${t}</div>`).join("")}
        </div>
        <div class="nct-cols">
          ${(hnd.articles || []).map((a) => `
            <div style="break-inside:avoid;margin-bottom:14px;">
              <h3 style="margin:0 0 3px 0;font-size:16px;font-weight:900;">${escHtml(a.headline)}</h3>
              <div style="font-style:italic;color:#666;font-size:12px;margin-bottom:6px;">${escHtml(a.byline)}</div>
              <p style="margin:0 0 5px 0;line-height:1.45;">${escHtml(a.body).replace(/\n/g, "<br>")}</p>
              ${(a.links || []).map((l) => `<div style="color:#0369A1;font-weight:700;font-size:11.5px;">Link: ${escHtml(l)}</div>`).join("")}
            </div>`).join("")}
          ${hnd.sidebar_ad_title ? `<div style="column-span:all;background:#14151A;color:#FFF;border:2px solid #CC1E25;padding:10px;text-align:center;margin-top:8px;"><div style="font-weight:900;color:#FACC15;font-size:14px;">${escHtml(hnd.sidebar_ad_title)}</div><div>${escHtml(hnd.sidebar_ad_body)}</div></div>` : ""}
        </div>
      </div>`;
  } else if (hnd.handout_type === "agent_chat") {
    propHtml = `
      <div style="max-width:560px;margin:0 auto;background:#0C0F18;border:2px solid var(--cyan);border-radius:6px;overflow:hidden;">
        <div style="background:#161C2C;padding:10px 14px;border-bottom:2px solid var(--red);font-family:var(--font-mono);font-size:12px;color:var(--cyan);display:flex;justify-content:space-between;">
          <span>${escHtml(hnd.chat_channel)}</span><span>● E2E ENCRYPTED</span>
        </div>
        <div style="padding:16px;display:flex;flex-direction:column;gap:10px;">
          ${(hnd.messages || []).map((m) => `
            <div style="max-width:82%;align-self:${m.is_incoming ? "flex-start" : "flex-end"};background:${m.is_incoming ? "#1E2538" : "#102B36"};border-${m.is_incoming ? "left" : "right"}:3px solid ${m.is_incoming ? "var(--red)" : "var(--cyan)"};padding:10px 12px;border-radius:4px;font-size:14px;">
              <div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);margin-bottom:3px;">${escHtml(m.sender)} · ${escHtml(m.time)}</div>
              <div>${escHtml(m.text)}</div>
            </div>`).join("")}
        </div>
      </div>`;
  } else if (hnd.handout_type === "corp_memo" || hnd.handout_type === "datapool_post") {
    propHtml = `
      <div style="background:#FBF9F5;color:#111;border:2px solid #111;padding:22px;font-family:var(--font-mono);font-size:13.5px;">
        <div style="display:inline-block;border:2.5px solid #CC1E25;color:#CC1E25;font-weight:900;padding:3px 10px;margin-bottom:12px;">${escHtml(hnd.doc_classification)}</div>
        <div style="border-top:2px solid #111;border-bottom:2px solid #111;padding:8px 0;margin-bottom:12px;">
          <div><strong>FROM:</strong> ${escHtml(hnd.doc_from)}</div>
          <div><strong>TO:</strong> ${escHtml(hnd.doc_to)}</div>
          <div><strong>DATE:</strong> ${escHtml(hnd.doc_date)}</div>
          <div><strong>SUBJECT:</strong> ${escHtml(hnd.doc_subject)}</div>
        </div>
        <div style="white-space:pre-wrap;line-height:1.6;">${escHtml(hnd.doc_body)}</div>
      </div>`;
  } else {
    propHtml = hnd.image_url ? `<div style="text-align:center;"><img src="${escHtml(hnd.image_url)}" style="max-width:100%;max-height:70vh;border:2px solid var(--red);" /><p style="color:var(--muted);">${escHtml(hnd.caption)}</p></div>` : `<p style="color:var(--muted);">No image uploaded for this handout.</p>`;
  }

  root.innerHTML = `
    <div class="modal-box" style="width:900px;">
      <div class="modal-head">
        <h2>PLAYER DISPLAY // ${escHtml(hnd.title)}</h2>
        <button class="btn btn-ghost btn-sm" id="pres-close">✕ Close</button>
      </div>
      <div class="modal-body">${propHtml}</div>
    </div>
  `;
  const close = () => root.classList.add("hidden");
  root.querySelector("#pres-close").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); }, { once: true });
}

// ============================================================================
// MAIN LIVE SESSION MANAGER ENTRY
// ============================================================================
export function renderLiveSessionView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p || !srd) return;

  const ls = ensureLiveSession(p);

  const rerender = () => renderLiveSessionView(container);

  // Maintain live timer cleanly
  if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  if (timerRunning) {
    timerHandle = setInterval(() => {
      ls.elapsed_seconds = (ls.elapsed_seconds || 0) + 1;
      const el = container.querySelector("#ls-timer-val");
      if (el) el.textContent = formatTimer(ls.elapsed_seconds);
    }, 1000);
  }
  container._cleanup = () => {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  };

  const activeEp = (p.episodes || []).find((e) => e.id === ls.active_episode_id) || p.episodes?.[0] || null;
  const combatCount = (ls.combatants || []).length;
  const netLive = ls.net_run?.active ? "LIVE" : "";
  const crewState = ls.response_countdown > 0 || (ls.crew || []).some((pc) => pc.hp_current <= 0)
    ? "critical"
    : (ls.crew || []).some((pc) => pc.hp_current < Math.ceil((pc.hp_max || 30) / 2))
    ? "wounded"
    : "healthy";

  container.innerHTML = `
    <!-- PERSISTENT LIVE SESSION CYBERDECK COMMAND BANNER -->
    <div class="hero-banner hero-green ls-command-strip" style="background-image:url('${HERO_ART.liveTable}');padding:14px 16px 10px 16px;">
      <div class="ls-cmd-row" style="position:relative;z-index:2;">
        <div>
          <div class="kicker" style="color:var(--green);">00 // CURRENT GAME MANAGER — SYNCED WITH "${escHtml(p.title.toUpperCase())}"</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <span class="badge badge-green" style="gap:6px;"><span class="pulse-dot"></span> LIVE TABLE</span>
            <div title="Crew Biomonitor Telemetry (${crewState.toUpperCase()})" style="display:inline-flex;align-items:center;background:rgba(9,10,15,0.75);border:1px solid rgba(255,255,255,0.1);padding:1px 6px;border-radius:3px;">
              ${renderEkgSvg(crewState)}
            </div>
            <input type="text" id="ls-title" value="${escHtml(ls.session_title)}" style="width:190px;font-weight:800;padding:4px 8px;" />
            <input type="text" id="ls-ig-time" value="${escHtml(ls.in_game_time)}" style="width:190px;font-family:var(--font-mono);font-size:11.5px;padding:4px 8px;" title="In-Game Night City Date & Time" />
            <select id="ls-weather" style="width:175px;padding:4px 6px;font-size:12px;">
              ${["Red-Tinted Acid Drizzle", "Blood-Red Smog Overcast", "Heavy Neon Downpour", "Smoggy Golden Heat", "Ash & Dust Storm", "Clear Midnight Haze"].map((w) => `<option ${ls.weather === w ? "selected" : ""}>${w}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="btn-row">
          <div class="ls-timer-box">
            <span id="ls-timer-val" style="font-family:var(--font-mono);font-weight:900;font-size:14px;color:var(--cyan);">${formatTimer(ls.elapsed_seconds)}</span>
            <button class="btn btn-ghost btn-sm" id="ls-timer-toggle">${timerRunning ? "⏸" : "▶"}</button>
            <button class="btn btn-ghost btn-sm" id="ls-timer-reset" title="Reset Stopwatch">↺</button>
          </div>
          <div class="ls-timer-box" title="NCPD / Corporate Backup Arrival Countdown">
            <span style="font-family:var(--font-mono);font-size:10.5px;color:${ls.response_countdown > 0 ? "var(--red)" : "var(--muted)"};">
              🚨 RESP: <strong>${ls.response_countdown > 0 ? `${ls.response_countdown}R` : "OFF"}</strong>
            </span>
            <button class="btn btn-danger btn-sm" id="ls-roll-resp" title="Roll 1d10 Rounds for NCPD/Corp-Sec Arrival">1d10</button>
            ${ls.response_countdown > 0 ? `<button class="btn btn-ghost btn-sm" id="ls-clear-resp">✕</button>` : ""}
          </div>
          <button class="btn btn-amber btn-sm" id="ls-next-session" title="Archive Recap, Increment Session #, Refresh Crew LUCK">Next Session →</button>
        </div>
      </div>

      <!-- LIVE CREW VITALS TELEMETRY DOCK -->
      <div class="crew-vitals-dock">
        ${(ls.crew || []).length ? ls.crew.map((pc) => {
          const ws = getWoundState(pc.hp_current, pc.hp_max);
          const pct = Math.max(0, Math.min(100, Math.round((pc.hp_current / Math.max(1, pc.hp_max)) * 100)));
          const chipCls = pc.hp_current <= 0 ? "critical" : pc.hp_current < Math.ceil((pc.hp_max || 30) / 2) ? "wounded" : "";
          const av = pc.portrait_image || getDefaultPortrait(pc.role);
          return `
            <div class="vital-chip ${chipCls}" data-vital-jump="crew" style="cursor:pointer;" title="Click to open Crew Roster">
              <img class="avatar-sm avatar-pc" src="${escHtml(av)}" alt="${escHtml(pc.handle)}" />
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <strong style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(pc.handle)}</strong>
                  <span style="font-family:var(--font-mono);font-size:10px;color:${ws.color};font-weight:800;">${pc.hp_current}/${pc.hp_max}</span>
                </div>
                <div class="hp-bar-track" style="height:5px;margin:3px 0;"><div class="hp-bar-fill" style="width:${pct}%;background:${ws.color};"></div></div>
                <div style="font-family:var(--font-mono);font-size:9.5px;color:var(--muted);display:flex;justify-content:space-between;">
                  <span>${escHtml(pc.role)} ${pc.role_rank}</span>
                  <span>SP ${pc.body_sp} · LCK ${pc.luck_current}</span>
                </div>
              </div>
            </div>`;
        }).join("") : `
          <div class="vital-chip" style="justify-content:space-between;grid-column:1/-1;">
            <div style="font-family:var(--font-mono);font-size:11px;color:var(--ink-soft);">
              <strong style="color:var(--cyan);">BIOMONITOR STANDBY:</strong> No Edgerunner PCs linked to this table yet.
            </div>
            <div class="btn-row">
              <button class="btn btn-cyan btn-sm" id="ls-seed-crew">⚡ Load 4-PC Starter Crew</button>
              <button class="btn btn-ghost btn-sm" data-vital-jump="crew">+ Open Crew Roster</button>
            </div>
          </div>
        `}
      </div>

      <!-- SUB-TAB BAR -->
      <div class="ls-tabs" style="position:relative;z-index:2;">
        ${[
          ["runner", "🧭 Beat Runner", `${ls.completed_beat_ids.length}/${activeEp?.beat_chart?.nodes?.length || 0}`],
          ["firefight", "⚔ Firefight", combatCount ? `R${ls.combat_round} · ${combatCount}` : "0"],
          ["crew", "👥 Crew Roster", `${ls.crew.length}`],
          ["netrun", "⌘ Live NET Run", netLive || `${p.net_architectures.length}`],
          ["toolbox", "🎲 RED Toolbox", "1d10!"],
          ["world", "◫ Props & World", `${p.handouts.length}`],
          ["log", "📜 Log & Loot", `${ls.session_log.length}`],
        ].map(([k, lbl, pill]) => `
          <button class="ls-tab ${activeSubTab === k ? "active" : ""}" data-ls-tab="${k}">
            <span>${lbl}</span>
            <span class="ls-tab-pill">${pill}</span>
          </button>
        `).join("")}
      </div>
    </div>

    <div id="ls-subview"></div>
  `;

  // Header controls
  container.querySelector("#ls-title")?.addEventListener("input", (e) => { ls.session_title = e.target.value; store.markDirty(); });
  container.querySelector("#ls-ig-time")?.addEventListener("input", (e) => { ls.in_game_time = e.target.value; store.markDirty(); });
  container.querySelector("#ls-weather")?.addEventListener("change", (e) => { ls.weather = e.target.value; store.markDirty(); });

  container.querySelector("#ls-timer-toggle")?.addEventListener("click", () => {
    timerRunning = !timerRunning;
    if (!timerRunning) store.markDirty();
    rerender();
  });
  container.querySelector("#ls-timer-reset")?.addEventListener("click", () => {
    ls.elapsed_seconds = 0;
    store.markDirty();
    rerender();
  });
  container.querySelector("#ls-roll-resp")?.addEventListener("click", () => {
    const r = d(10);
    ls.response_countdown = r;
    logSessionEvent(ls, "combat", `🚨 Rolled Law/Corp Response Timer: arriving in ${r} combat rounds!`);
    toast(`🚨 Backup arriving in ${r} rounds!`, "err");
    store.markDirty();
    rerender();
  });
  container.querySelector("#ls-clear-resp")?.addEventListener("click", () => {
    ls.response_countdown = 0;
    store.markDirty();
    rerender();
  });
  container.querySelector("#ls-next-session")?.addEventListener("click", () => {
    if (!confirm(`Wrap up Session ${ls.session_number}? This refreshes Crew LUCK pools and starts Session ${ls.session_number + 1}.`)) return;
    ls.session_number++;
    ls.session_title = `Session ${ls.session_number}`;
    ls.elapsed_seconds = 0;
    timerRunning = false;
    ls.crew.forEach((pc) => { pc.luck_current = pc.luck_max; pc.session_ip = 0; });
    logSessionEvent(ls, "story", `=== STARTED SESSION ${ls.session_number} (Crew LUCK refreshed!) ===`);
    toast(`Started Session ${ls.session_number} — all Crew LUCK pools refreshed!`, "ok");
    store.markDirty();
    rerender();
  });

  container.querySelectorAll("[data-ls-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSubTab = btn.dataset.lsTab;
      rerender();
    });
  });
  container.querySelectorAll("[data-vital-jump]").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeSubTab = chip.dataset.vitalJump;
      rerender();
    });
  });
  container.querySelector("#ls-seed-crew")?.addEventListener("click", () => {
    ls.crew.push(
      { id: uid("pc"), handle: "Kestrel", player_name: "Player 1", role: "Solo", role_rank: 4, playstyle: "Warrior", ref: 8, body: 7, will: 6, move: 6, emp: 4, luck_max: 5, luck_current: 5, hp_max: 45, hp_current: 45, head_sp_max: 11, head_sp: 11, body_sp_max: 11, body_sp: 11, humanity_max: 60, humanity_current: 42, reputation: 2, eurobucks: 500, session_ip: 0, weapons_summary: "Assault Rifle (5d6), Very Heavy Pistol (4d6)", lifepath_note: "", portrait_image: "./img/portrait_solo.webp", injuries: [] },
      { id: uid("pc"), handle: "Zero-Day", player_name: "Player 2", role: "Netrunner", role_rank: 4, playstyle: "Explorer", ref: 6, body: 5, will: 7, move: 6, emp: 6, luck_max: 6, luck_current: 6, hp_max: 40, hp_current: 40, head_sp_max: 11, head_sp: 11, body_sp_max: 11, body_sp: 11, humanity_max: 60, humanity_current: 48, reputation: 1, eurobucks: 400, session_ip: 0, weapons_summary: "Heavy Pistol (3d6), Cyberdeck", lifepath_note: "", portrait_image: "./img/portrait_netrunner.webp", injuries: [] },
      { id: uid("pc"), handle: "Spanner", player_name: "Player 3", role: "Tech", role_rank: 4, playstyle: "Socializer", ref: 6, body: 6, will: 6, move: 5, emp: 6, luck_max: 6, luck_current: 6, hp_max: 40, hp_current: 40, head_sp_max: 11, head_sp: 11, body_sp_max: 11, body_sp: 11, humanity_max: 60, humanity_current: 50, reputation: 1, eurobucks: 550, session_ip: 0, weapons_summary: "Shotgun (5d6), Techtool", lifepath_note: "", portrait_image: "./img/portrait_corp.webp", injuries: [] },
      { id: uid("pc"), handle: "Silk", player_name: "Player 4", role: "Fixer", role_rank: 4, playstyle: "Roleplayer", ref: 6, body: 5, will: 6, move: 6, emp: 8, luck_max: 7, luck_current: 7, hp_max: 40, hp_current: 40, head_sp_max: 7, head_sp: 7, body_sp_max: 11, body_sp: 11, humanity_max: 80, humanity_current: 72, reputation: 3, eurobucks: 900, session_ip: 0, weapons_summary: "Excellent Heavy Pistol (3d6, +1 Atk)", lifepath_note: "", portrait_image: "./img/portrait_fixer.webp", injuries: [] },
    );
    toast("Loaded 4-PC Starter Edgerunner Crew into Biomonitor!", "ok");
    store.markDirty();
    rerender();
  });

  const subHost = container.querySelector("#ls-subview");
  switch (activeSubTab) {
    case "runner": renderBeatRunnerTab(subHost, p, srd, rerender); break;
    case "firefight": renderFirefightTab(subHost, p, srd, rerender); break;
    case "crew": renderCrewRosterTab(subHost, p, srd, rerender); break;
    case "netrun": renderNetRunTab(subHost, p, srd, rerender); break;
    case "toolbox": renderRedToolboxTab(subHost, p, srd, rerender); break;
    case "world": renderTablePropsWorldTab(subHost, p, srd, rerender); break;
    case "log": renderSessionLogTab(subHost, p, srd, rerender); break;
    default: renderBeatRunnerTab(subHost, p, srd, rerender);
  }
}

// ============================================================================
// SUB-TAB 1: BEAT RUNNER & STORY COCKPIT
// ============================================================================
function renderBeatRunnerTab(host, p, srd, rerender) {
  const ls = ensureLiveSession(p);
  const ep = (p.episodes || []).find((e) => e.id === ls.active_episode_id) || p.episodes?.[0] || null;
  const nodes = ep?.beat_chart?.nodes || [];
  const edges = ep?.beat_chart?.edges || [];
  const beat = nodes.find((n) => n.id === ls.active_beat_id) || nodes[0] || null;
  if (beat) ls.active_beat_id = beat.id;

  const outgoing = beat ? edges.filter((e) => e.source === beat.id).map((e) => ({ edge: e, target: nodes.find((n) => n.id === e.target) })).filter((x) => x.target) : [];
  const isCompleted = beat && ls.completed_beat_ids.includes(beat.id);
  const meta = beat ? (srd.beat_types[beat.type] || { label: beat.type, color: "#E61E2A" }) : null;

  const linkedNpcs = beat ? (beat.linked_npc_ids || []).map((id) => p.npcs.find((n) => n.id === id)).filter(Boolean) : [];
  const linkedLocs = beat ? (beat.linked_location_ids || []).map((id) => p.locations.find((l) => l.id === id)).filter(Boolean) : [];
  const linkedEncs = beat ? (beat.linked_encounter_ids || []).map((id) => p.encounters.find((e) => e.id === id)).filter(Boolean) : [];
  const linkedNets = beat ? (beat.linked_net_ids || []).map((id) => p.net_architectures.find((n) => n.id === id)).filter(Boolean) : [];
  const linkedHnds = beat ? (beat.linked_handout_ids || []).map((id) => p.handouts.find((h) => h.id === id)).filter(Boolean) : [];

  host.innerHTML = `
    <div class="ls-runner-grid">
      <!-- LEFT: EPISODE & BEAT TIMELINE RAIL -->
      <div class="list-rail">
        <div class="field" style="margin-bottom:8px;">
          <label>Active Episode</label>
          <select id="br-ep-sel">
            ${(p.episodes || []).map((e) => `<option value="${e.id}" ${ep?.id === e.id ? "selected" : ""}>Ep ${e.number}: ${escHtml(e.title)}</option>`).join("")}
          </select>
        </div>
        <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--muted);margin-bottom:6px;">
          BEATS (${ls.completed_beat_ids.filter((id) => nodes.some((n) => n.id === id)).length}/${nodes.length} DONE)
        </div>
        ${nodes.map((n, idx) => {
          const m = srd.beat_types[n.type] || { color: "#E61E2A", label: n.type };
          const done = ls.completed_beat_ids.includes(n.id);
          const skip = ls.skipped_beat_ids.includes(n.id);
          return `
            <button class="list-item ${beat?.id === n.id ? "active" : ""}" style="border-left-color:${m.color};opacity:${skip ? 0.5 : 1};" data-br-beat="${n.id}">
              <div class="li-title" style="${done ? "text-decoration:line-through;color:var(--green);" : ""}">
                ${done ? "✓ " : skip ? "↷ " : `#${idx + 1} `}${escHtml(n.title)}
              </div>
              <div class="li-meta" style="color:${m.color};">${m.label.toUpperCase()} · ${n.duration_minutes}m</div>
            </button>`;
        }).join("")}
      </div>

      <!-- CENTER: ACTIVE SCENE COCKPIT -->
      <div>
        ${!beat ? `<div class="panel"><p style="color:var(--muted);">No beats in this Episode yet. Add beats in the Beat Chart Flowchart!</p></div>` : `
          <div class="panel panel-accent" style="border-top-color:${meta.color};">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
              <div>
                <span class="badge" style="background:${meta.color};color:#FFF;">${meta.label.toUpperCase()} · ${escHtml(beat.subtype)}</span>
                <span class="badge badge-mono">~${beat.duration_minutes} MIN BUDGET</span>
                <h2 style="margin:6px 0 0 0;font-size:19px;">${escHtml(beat.title)}</h2>
              </div>
              <div class="btn-row">
                <button class="btn ${isCompleted ? "btn-cyan" : "btn-primary"} btn-sm" id="br-toggle-done">${isCompleted ? "✓ Completed" : "✓ Mark Beat Done"}</button>
                <button class="btn btn-ghost btn-sm" id="br-toggle-skip">${ls.skipped_beat_ids.includes(beat.id) ? "Unskip" : "Skip"}</button>
              </div>
            </div>

            ${beat.read_aloud ? `
              <div class="ls-read-aloud">
                <div class="kicker" style="margin-bottom:4px;">▶ READ ALOUD TO PLAYERS</div>
                <div>${escHtml(beat.read_aloud).replace(/\n/g, "<br>")}</div>
              </div>` : ""}

            ${beat.gm_notes ? `
              <div class="panel" style="background:var(--bg-card);padding:11px 13px;margin-bottom:10px;">
                <div class="kicker" style="color:var(--cyan);margin-bottom:4px;">GM RUNNING NOTES</div>
                <div style="line-height:1.55;">${escHtml(beat.gm_notes).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>")}</div>
              </div>` : ""}

            <!-- INTERACTIVE CLUES CHECKLIST -->
            ${(beat.clues || []).length ? `
              <div class="panel" style="background:var(--bg-card);padding:10px 12px;margin-bottom:10px;">
                <div class="kicker" style="color:var(--green);margin-bottom:6px;">KEY CLUES — CHECK OFF AS CREW DISCOVERS THEM</div>
                ${beat.clues.map((clue, ci) => {
                  const key = `${beat.id}::${ci}`;
                  const found = ls.discovered_clues.includes(key);
                  return `
                    <label style="display:flex;align-items:flex-start;gap:8px;margin-bottom:5px;cursor:pointer;${found ? "text-decoration:line-through;color:var(--muted);" : ""}">
                      <input type="checkbox" data-br-clue="${escHtml(key)}" data-clue-txt="${escHtml(clue)}" ${found ? "checked" : ""} style="width:auto;margin-top:3px;" />
                      <span>${escHtml(clue)}</span>
                    </label>`;
                }).join("")}
              </div>` : ""}

            <!-- SKILL CHECKS WITH LIVE 1D10 ROLLER -->
            ${(beat.skill_checks || []).length ? `
              <div style="margin-bottom:10px;">
                <div class="kicker" style="margin-bottom:5px;">SCENE SKILL CHECKS &amp; DVs</div>
                <table class="data-table">
                  <thead><tr><th>Skill</th><th>DV</th><th>Pass / Fail</th></tr></thead>
                  <tbody>
                    ${beat.skill_checks.map((sc) => `
                      <tr>
                        <td><strong>${escHtml(sc.skill)}</strong><br><span style="font-size:11px;color:var(--muted);">${escHtml(sc.context)}</span></td>
                        <td><span class="badge badge-red">DV${sc.dv}</span></td>
                        <td>
                          ${sc.success_text ? `<div><strong style="color:var(--green);">Pass:</strong> ${escHtml(sc.success_text)}</div>` : ""}
                          ${sc.failure_text ? `<div style="color:var(--muted);"><strong>Fail:</strong> ${escHtml(sc.failure_text)}</div>` : ""}
                        </td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>` : ""}

            ${beat.fail_forward ? `
              <div style="background:var(--amber-dim);border-left:3px solid var(--amber);padding:9px 12px;margin-bottom:10px;font-size:12.5px;">
                <strong style="color:var(--amber);">LOSING THE BEAT (FAIL FORWARD):</strong> ${escHtml(beat.fail_forward)}
              </div>` : ""}

            <!-- QUICK-LAUNCH LINKED ASSETS -->
            ${(linkedEncs.length || linkedNets.length || linkedHnds.length || linkedNpcs.length || linkedLocs.length) ? `
              <div class="panel" style="background:var(--bg-input);padding:10px 12px;margin-bottom:10px;">
                <div class="kicker" style="color:var(--cyan);margin-bottom:7px;">⚡ ONE-CLICK TABLE LAUNCHERS FOR THIS BEAT</div>
                <div class="btn-row">
                  ${linkedEncs.map((e) => `<button class="btn btn-primary btn-sm" data-launch-enc="${e.id}">⚔ Launch Firefight: ${escHtml(e.name)}</button>`).join("")}
                  ${linkedNets.map((n) => `<button class="btn btn-cyan btn-sm" data-launch-net="${n.id}">⌘ Jack Into NET: ${escHtml(n.name)}</button>`).join("")}
                  ${linkedHnds.map((h) => `<button class="btn btn-amber btn-sm" data-launch-hnd="${h.id}">◫ Show Player Handout: ${escHtml(h.title.slice(0, 26))}</button>`).join("")}
                  ${linkedNpcs.map((n) => `<button class="btn btn-ghost btn-sm" data-spawn-npc="${n.id}">+ Spawn ${escHtml(n.name)}</button>`).join("")}
                  ${linkedLocs.map((l) => `<button class="btn btn-ghost btn-sm" data-set-loc="${l.id}">⌖ Set Location: ${escHtml(l.name)}</button>`).join("")}
                </div>
              </div>` : ""}

            <!-- BRANCHING NEXT-BEAT FLOWCHART BUTTONS -->
            <div style="border-top:1px solid var(--border);padding-top:10px;">
              <div class="kicker" style="margin-bottom:6px;">NEXT BEAT BRANCHES (FROM YOUR BEAT CHART)</div>
              <div class="btn-row">
                ${outgoing.length ? outgoing.map(({ edge, target }) => {
                  const cls = edge.style === "fail_forward" ? "btn-amber" : edge.style === "branch" ? "btn-cyan" : "btn-primary";
                  return `<button class="btn ${cls} btn-sm" data-br-goto="${target.id}" data-br-edge="${escHtml(edge.label || "Continue")}">
                    ${edge.label ? `[${escHtml(edge.label)}] → ` : "→ "}${escHtml(target.title)}
                  </button>`;
                }).join("") : `<span style="color:var(--muted);font-size:12px;">End of branch — pick any Beat on the left or advance to the next Episode.</span>`}
              </div>
            </div>
          </div>
        `}
      </div>

      <!-- RIGHT: LIVE TICKING CLOCKS & QUICK GM NOTE DOCK -->
      <div>
        <div class="panel panel-accent" style="padding:12px;">
          <div class="panel-title"><span>Live Clocks (Synced!)</span></div>
          ${(p.clocks || []).length === 0 ? `<p style="color:var(--muted);font-size:12px;">No clocks in this adventure yet.</p>` : `
            ${p.clocks.map((clk) => `
              <div style="display:flex;gap:10px;align-items:center;background:var(--bg-card);border:1px solid ${clk.filled >= clk.segments ? "var(--red)" : "var(--border)"};padding:8px;margin-bottom:8px;border-radius:3px;" data-live-clk="${clk.id}">
                <div style="flex-shrink:0;">${renderClockMiniSvg(clk)}</div>
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;font-size:12.5px;">${escHtml(clk.name)}</div>
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:${clk.filled >= clk.segments ? "var(--red)" : "var(--cyan)"};">${clk.filled}/${clk.segments} ${clk.filled >= clk.segments ? "⚡ FULL!" : ""}</div>
                  <div style="font-size:11px;color:var(--muted);margin-top:2px;">${escHtml(clk.completion_outcome || clk.advance_trigger)}</div>
                </div>
              </div>`).join("")}
          `}
        </div>

        <div class="panel" style="padding:12px;">
          <div class="panel-title"><span>Quick Session Note</span></div>
          <div style="display:flex;gap:6px;">
            <input type="text" id="br-quick-note" placeholder="Log improvisation, NPC promise..." />
            <button class="btn btn-cyan btn-sm" id="br-add-note">+</button>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--ink-soft);">
            ${ls.session_log.slice(0, 6).map((e) => `<div style="border-bottom:1px solid var(--border);padding:4px 0;"><span style="font-family:var(--font-mono);color:var(--muted);">[${e.time}]</span> ${escHtml(e.text)}</div>`).join("") || `<span style="color:var(--muted);">Session events appear here automatically.</span>`}
          </div>
        </div>
      </div>
    </div>
  `;

  // Handlers
  host.querySelector("#br-ep-sel")?.addEventListener("change", (e) => {
    ls.active_episode_id = e.target.value;
    const newEp = p.episodes.find((x) => x.id === ls.active_episode_id);
    ls.active_beat_id = newEp?.beat_chart?.nodes?.[0]?.id || null;
    store.markDirty();
    rerender();
  });

  host.querySelectorAll("[data-br-beat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ls.active_beat_id = btn.dataset.brBeat;
      store.markDirty();
      rerender();
    });
  });

  if (beat) {
    host.querySelector("#br-toggle-done")?.addEventListener("click", () => {
      if (ls.completed_beat_ids.includes(beat.id)) ls.completed_beat_ids = ls.completed_beat_ids.filter((x) => x !== beat.id);
      else {
        ls.completed_beat_ids.push(beat.id);
        logSessionEvent(ls, "story", `Completed Beat: "${beat.title}"`);
      }
      store.markDirty();
      rerender();
    });

    host.querySelector("#br-toggle-skip")?.addEventListener("click", () => {
      if (ls.skipped_beat_ids.includes(beat.id)) ls.skipped_beat_ids = ls.skipped_beat_ids.filter((x) => x !== beat.id);
      else ls.skipped_beat_ids.push(beat.id);
      store.markDirty();
      rerender();
    });

    host.querySelectorAll("[data-br-clue]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const key = cb.dataset.brClue;
        if (cb.checked) {
          if (!ls.discovered_clues.includes(key)) ls.discovered_clues.push(key);
          logSessionEvent(ls, "story", `Clue Discovered: ${cb.dataset.clueTxt}`);
        } else {
          ls.discovered_clues = ls.discovered_clues.filter((x) => x !== key);
        }
        store.markDirty();
        rerender();
      });
    });

    host.querySelectorAll("[data-br-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!ls.completed_beat_ids.includes(beat.id)) ls.completed_beat_ids.push(beat.id);
        ls.active_beat_id = btn.dataset.brGoto;
        const tgt = nodes.find((n) => n.id === ls.active_beat_id);
        logSessionEvent(ls, "story", `Branch taken [${btn.dataset.brEdge}] → "${tgt?.title || "Next Beat"}"`);
        store.markDirty();
        rerender();
      });
    });

    host.querySelectorAll("[data-launch-enc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        spawnEncounterIntoCombat(p, btn.dataset.launchEnc, srd);
        activeSubTab = "firefight";
        store.markDirty();
        toast("Encounter loaded into Friday Night Firefight!", "ok");
        rerender();
      });
    });

    host.querySelectorAll("[data-launch-net]").forEach((btn) => {
      btn.addEventListener("click", () => {
        launchNetRun(p, btn.dataset.launchNet, srd);
        activeSubTab = "netrun";
        store.markDirty();
        toast("Jacked into Live NET Architecture!", "ok");
        rerender();
      });
    });

    host.querySelectorAll("[data-launch-hnd]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hnd = p.handouts.find((h) => h.id === btn.dataset.launchHnd);
        if (!hnd) return;
        if (!ls.given_handout_ids.includes(hnd.id)) {
          ls.given_handout_ids.push(hnd.id);
          logSessionEvent(ls, "story", `Distributed Handout: "${hnd.title}"`);
          store.markDirty();
        }
        openPlayerPresenterModal(hnd);
      });
    });

    host.querySelectorAll("[data-spawn-npc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const npc = p.npcs.find((n) => n.id === btn.dataset.spawnNpc);
        if (!npc) return;
        activeSubTab = "firefight";
        const side = ["Contact / Ally", "Fixer / Client"].includes(npc.tier) ? "ally" : "enemy";
        import("./session_combat.js").then((m) => {
          m.spawnNpcIntoCombat(p, npc, npc.name, side);
          store.markDirty();
          toast(`Spawned ${npc.name} into Firefight!`, "ok");
          rerender();
        });
      });
    });

    host.querySelectorAll("[data-set-loc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ls.active_location_id = btn.dataset.setLoc;
        const loc = p.locations.find((l) => l.id === ls.active_location_id);
        logSessionEvent(ls, "story", `Crew moved to location: ${loc?.name || "Unknown"}`);
        toast(`Active location: ${loc?.name}`, "info");
        store.markDirty();
      });
    });
  }

  // Live synced Clocks
  host.querySelectorAll("[data-live-clk]").forEach((card) => {
    const clk = p.clocks.find((c) => c.id === card.dataset.liveClk);
    if (!clk) return;
    card.querySelectorAll("[data-live-clk-seg]").forEach((seg) => {
      seg.addEventListener("click", () => {
        const v = parseInt(seg.dataset.liveClkSeg, 10);
        clk.filled = clk.filled === v ? v - 1 : v;
        logSessionEvent(ls, "clock", `Clock "${clk.name}" updated to ${clk.filled}/${clk.segments}${clk.filled >= clk.segments ? " — TRIGGERED!" : ""}`);
        if (clk.filled >= clk.segments) toast(`⚡ CLOCK FULL: ${clk.name}! ${clk.completion_outcome}`, "err");
        store.markDirty();
        rerender();
      });
    });
  });

  const addQuickNote = () => {
    const inp = host.querySelector("#br-quick-note");
    const txt = inp?.value.trim();
    if (!txt) return;
    logSessionEvent(ls, "note", txt);
    inp.value = "";
    store.markDirty();
    rerender();
  };
  host.querySelector("#br-add-note")?.addEventListener("click", addQuickNote);
  host.querySelector("#br-quick-note")?.addEventListener("keydown", (e) => { if (e.key === "Enter") addQuickNote(); });
}

// ============================================================================
// SUB-TAB 3: CREW ROSTER (PERSISTENT PARTY TRACKER)
// ============================================================================
function renderCrewRosterTab(host, p, srd, rerender) {
  const ls = ensureLiveSession(p);

  host.innerHTML = `
    <div class="panel panel-accent" style="padding:12px;">
      <div class="btn-row" style="justify-content:space-between;">
        <div>
          <strong>THE CREW (${ls.crew.length} EDGERUNNERS)</strong>
          <div style="font-size:12px;color:var(--muted);">Persistent PC tracker across sessions — tracks HP, Armor SP, LUCK, Humanity, Eurobucks, Reputation, Playstyle IP, and Lifepath hooks.</div>
        </div>
        <div class="btn-row">
          <button class="btn btn-cyan btn-sm" id="cr-refresh-luck">↻ Refresh All LUCK</button>
          <button class="btn btn-amber btn-sm" id="cr-sync-fight">⚔ Sync All to Firefight</button>
          <button class="btn btn-primary btn-sm" id="cr-add-pc">+ Add Edgerunner PC</button>
        </div>
      </div>
    </div>

    <div class="grid-2">
      ${ls.crew.map((pc, idx) => {
        const ws = getWoundState(pc.hp_current, pc.hp_max);
        const cyberWarn = pc.humanity_current <= 10;
        const av = pc.portrait_image || getDefaultPortrait(pc.role);
        const humPct = Math.max(0, Math.min(100, Math.round((pc.humanity_current / Math.max(1, pc.humanity_max || 60)) * 100)));
        return `
          <div class="panel" style="border-top:3px solid var(--cyan);" data-pc-idx="${idx}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <img class="avatar-md avatar-pc" src="${escHtml(av)}" alt="${escHtml(pc.handle)}" />
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <input type="text" data-pk="handle" value="${escHtml(pc.handle)}" style="width:136px;font-weight:900;" />
                    <span class="badge ${ws.badge}">${ws.state}</span>
                    ${cyberWarn ? `<span class="badge badge-red">⚠ CYBERPSYCHOSIS EDGE</span>` : ""}
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;margin-top:4px;">
                    <span style="font-family:var(--font-mono);font-size:9.5px;color:var(--muted);">HUM ${pc.humanity_current}/${pc.humanity_max}</span>
                    <div class="hum-track" style="width:120px;margin:0;"><div class="hum-fill" style="width:${humPct}%;"></div></div>
                    <span style="font-family:var(--font-mono);font-size:9.5px;color:var(--cyan);">EMP ${Math.floor((pc.humanity_current || 0) / 10)}</span>
                  </div>
                </div>
              </div>
              <button class="btn btn-danger btn-sm" data-pc-del="${idx}">✕</button>
            </div>

            <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;">
              <span style="font-family:var(--font-mono);font-size:9.5px;color:var(--muted);text-transform:uppercase;">Portrait:</span>
              ${PORTRAIT_GALLERY.map((art) => `
                <button type="button" class="art-pick-card ${av === art.url ? "active" : ""}" data-pc-art="${escHtml(art.url)}" style="width:44px;" title="${escHtml(art.label)}">
                  <img src="${escHtml(art.url)}" alt="${escHtml(art.label)}" style="height:34px;" />
                </button>`).join("")}
            </div>

            <div class="grid-4" style="gap:6px;margin-bottom:8px;">
              <div class="field" style="margin:0;"><label>Player</label><input type="text" data-pk="player_name" value="${escHtml(pc.player_name)}" /></div>
              <div class="field" style="margin:0;"><label>Role</label>
                <select data-pk="role">
                  ${srd.roles.map((r) => `<option ${pc.role === r.role ? "selected" : ""}>${r.role}</option>`).join("")}
                </select>
              </div>
              <div class="field" style="margin:0;"><label>Rank</label><input type="number" min="1" max="10" data-pkn="role_rank" value="${pc.role_rank}" /></div>
              <div class="field" style="margin:0;"><label>Playstyle (IP)</label>
                <select data-pk="playstyle">
                  ${["Warrior", "Socializer", "Explorer", "Roleplayer"].map((s) => `<option ${pc.playstyle === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="grid-4" style="gap:6px;margin-bottom:8px;">
              <div class="field" style="margin:0;"><label>HP (Cur / Max)</label>
                <div style="display:flex;gap:4px;"><input type="number" data-pkn="hp_current" value="${pc.hp_current}" /><input type="number" data-pkn="hp_max" value="${pc.hp_max}" /></div>
              </div>
              <div class="field" style="margin:0;"><label>Head / Body SP</label>
                <div style="display:flex;gap:4px;"><input type="number" data-pkn="head_sp" value="${pc.head_sp}" /><input type="number" data-pkn="body_sp" value="${pc.body_sp}" /></div>
              </div>
              <div class="field" style="margin:0;"><label>LUCK (Cur / Max)</label>
                <div style="display:flex;gap:4px;"><input type="number" data-pkn="luck_current" value="${pc.luck_current}" /><input type="number" data-pkn="luck_max" value="${pc.luck_max}" /></div>
              </div>
              <div class="field" style="margin:0;"><label>Humanity (Cur/Max)</label>
                <div style="display:flex;gap:4px;"><input type="number" data-pkn="humanity_current" value="${pc.humanity_current}" /><input type="number" data-pkn="humanity_max" value="${pc.humanity_max}" /></div>
              </div>
            </div>

            <div class="grid-4" style="gap:6px;margin-bottom:8px;">
              <div class="field" style="margin:0;"><label>REF / BODY / WILL</label>
                <div style="display:flex;gap:3px;"><input type="number" data-pkn="ref" value="${pc.ref}" title="REF" /><input type="number" data-pkn="body" value="${pc.body}" title="BODY" /><input type="number" data-pkn="will" value="${pc.will}" title="WILL" /></div>
              </div>
              <div class="field" style="margin:0;"><label>Reputation</label><input type="number" data-pkn="reputation" value="${pc.reputation}" /></div>
              <div class="field" style="margin:0;"><label>Eurobucks (eb)</label><input type="number" step="50" data-pkn="eurobucks" value="${pc.eurobucks}" /></div>
              <div class="field" style="margin:0;"><label>Session IP Earned</label><input type="number" step="10" data-pkn="session_ip" value="${pc.session_ip}" /></div>
            </div>

            <div class="field" style="margin-bottom:6px;"><label>Weapons &amp; Key Chrome</label><input type="text" data-pk="weapons_summary" value="${escHtml(pc.weapons_summary)}" /></div>
            <div class="field" style="margin:0;"><label>Lifepath Hook / GM Leverage</label><input type="text" data-pk="lifepath_note" value="${escHtml(pc.lifepath_note)}" /></div>
          </div>`;
      }).join("")}
    </div>
  `;

  host.querySelector("#cr-add-pc")?.addEventListener("click", () => {
    const { hp } = calcCorebookHP(6, 6);
    ls.crew.push({
      id: uid("pc"), handle: `Runner #${ls.crew.length + 1}`, player_name: "", role: "Solo", role_rank: 4,
      playstyle: "Warrior", ref: 7, body: 6, will: 6, move: 6, emp: 6, luck_max: 6, luck_current: 6,
      hp_max: hp, hp_current: hp, head_sp_max: 11, head_sp: 11, body_sp_max: 11, body_sp: 11,
      humanity_max: 60, humanity_current: 45, reputation: 1, eurobucks: 500, session_ip: 0,
      weapons_summary: "Very Heavy Pistol (4d6)", lifepath_note: "", portrait_image: getDefaultPortrait("Solo"), injuries: [],
    });
    store.markDirty();
    rerender();
  });

  host.querySelector("#cr-refresh-luck")?.addEventListener("click", () => {
    ls.crew.forEach((pc) => (pc.luck_current = pc.luck_max));
    toast("Refreshed all Crew LUCK pools!", "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#cr-sync-fight")?.addEventListener("click", () => {
    syncCrewIntoCombat(p);
    activeSubTab = "firefight";
    store.markDirty();
    toast("Synced Crew into Firefight Initiative!", "ok");
    rerender();
  });

  host.querySelectorAll("[data-pc-idx]").forEach((card) => {
    const pc = ls.crew[parseInt(card.dataset.pcIdx, 10)];
    if (!pc) return;
    card.querySelectorAll("[data-pk]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => { pc[el.dataset.pk] = el.value; store.markDirty(); });
    });
    card.querySelectorAll("[data-pkn]").forEach((el) => {
      el.addEventListener("input", () => { pc[el.dataset.pkn] = parseInt(el.value, 10) || 0; store.markDirty(); });
    });
    card.querySelectorAll("[data-pc-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pc.portrait_image = btn.dataset.pcArt;
        store.markDirty();
        rerender();
      });
    });
    card.querySelector("[data-pc-del]")?.addEventListener("click", () => {
      ls.crew.splice(parseInt(card.dataset.pcIdx, 10), 1);
      store.markDirty();
      rerender();
    });
  });
}

// ============================================================================
// SUB-TAB 5: CYBERPUNK RED DICE & RULES TOOLBOX
// ============================================================================
function renderRedToolboxTab(host, p, srd, rerender) {
  const ls = ensureLiveSession(p);

  host.innerHTML = `
    <div class="grid-2">
      <!-- EXPLODING 1D10 SKILL CHECK ROLLER -->
      <div class="panel panel-accent">
        <div class="panel-title"><span>Cyberpunk RED Skill Check (Exploding 10 / Imploding 1)</span></div>
        <div class="grid-3" style="gap:8px;">
          <div class="field"><label>STAT + Skill Base</label><input type="number" id="tb-base" value="12" /></div>
          <div class="field"><label>Modifiers (Wound/Luck)</label><input type="number" id="tb-mod" value="0" /></div>
          <div class="field"><label>Target DV</label>
            <select id="tb-dv">
              ${[[9, "DV 9 (Everyday)"], [13, "DV 13 (Difficult)"], [15, "DV 15 (Professional)"], [17, "DV 17 (Heroic)"], [21, "DV 21 (Incredible)"], [24, "DV 24 (Legendary)"]].map(([v, l]) => `<option value="${v}" ${v === 15 ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:8px;">
          <button class="btn btn-ghost btn-sm" data-tb-mod="-2">SW −2</button>
          <button class="btn btn-ghost btn-sm" data-tb-mod="-4">Mortal −4</button>
          <button class="btn btn-ghost btn-sm" data-tb-mod="-8">Aimed −8</button>
          <button class="btn btn-ghost btn-sm" data-tb-mod="1">Excel +1</button>
          <button class="btn btn-primary" id="tb-roll-skill">🎲 Roll 1d10 Check</button>
        </div>
        <div id="tb-skill-out" class="tb-result-box">Roll STAT + Skill + 1d10! (Natural 10 explodes +1d10; Natural 1 implodes −1d10.)</div>
      </div>

      <!-- DAMAGE DICE & CRITICAL INJURY DETECTOR -->
      <div class="panel panel-cyan">
        <div class="panel-title"><span>Damage Dice Roller (Auto-Detects 2+ Sixes Crit!)</span></div>
        <div class="btn-row" style="margin-bottom:8px;">
          ${["1d6", "2d6", "3d6", "4d6", "5d6", "6d6", "8d6"].map((expr) => `<button class="btn btn-ghost btn-sm" data-tb-dmg="${expr}">${expr}</button>`).join("")}
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <input type="text" id="tb-dmg-custom" value="5d6" style="width:100px;" />
          <button class="btn btn-primary btn-sm" id="tb-roll-dmg">🔥 Roll Damage</button>
          <button class="btn btn-amber btn-sm" id="tb-roll-crit-body">⚡ Body Crit (2d6)</button>
          <button class="btn btn-danger btn-sm" id="tb-roll-crit-head">⚡ Head Crit (2d6)</button>
        </div>
        <div id="tb-dmg-out" class="tb-result-box">2+ sixes on damage dice = Critical Injury (+5 direct bonus HP)!</div>
      </div>

      <!-- INTERACTIVE RANGED DV CALCULATOR -->
      <div class="panel">
        <div class="panel-title"><span>Ranged Attack DV Calculator (Corebook p. 173)</span></div>
        <div class="grid-2" style="gap:8px;">
          <div class="field"><label>Weapon Type</label>
            <select id="tb-rng-wpn">
              ${srd.range_dvs.map((r, i) => `<option value="${i}">${escHtml(r.weapon)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Distance (Meters / Yards)</label><input type="number" min="1" max="800" id="tb-rng-dist" value="18" /></div>
        </div>
        <div id="tb-rng-out" class="tb-result-box">Target DV: <strong>—</strong></div>
      </div>

      <!-- FACEDOWN RESOLVER & STREET ENCOUNTER / HUSTLE ROLLER -->
      <div class="panel">
        <div class="panel-title"><span>Facedown, Street Encounters &amp; Downtime Hustles</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <input type="number" id="tb-fd-pc" value="8" style="width:74px;" title="PC COOL + Rep" />
          <span style="align-self:center;font-family:var(--font-mono);font-size:11px;">vs NPC</span>
          <input type="number" id="tb-fd-npc" value="7" style="width:74px;" title="NPC COOL + Rep" />
          <button class="btn btn-amber btn-sm" id="tb-roll-fd">😎 Roll Facedown</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <select id="tb-enc-tod" style="width:125px;">
            <option value="Adventure">Adventure Table</option>
            <option value="Daytime">Core Daytime</option>
            <option value="Evening">Core Evening</option>
            <option value="Midnight">Core Midnight</option>
          </select>
          <button class="btn btn-cyan btn-sm" id="tb-roll-enc">🎲 Roll Street Encounter</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <select id="tb-hustle-role" style="width:125px;">
            ${Object.keys(srd.role_hustles || {}).map((r) => `<option>${r}</option>`).join("")}
          </select>
          <select id="tb-hustle-rank" style="width:110px;">
            <option value="0">Rank 1–4</option>
            <option value="1">Rank 5–7</option>
            <option value="2">Rank 8–10</option>
          </select>
          <button class="btn btn-ghost btn-sm" id="tb-roll-hustle">¤ Roll 7-Day Hustle</button>
        </div>
        <div id="tb-misc-out" class="tb-result-box">Roll a Facedown (COOL + Rep + 1d10), Random Street Encounter, or 7-Day Role Hustle.</div>
      </div>
    </div>
  `;

  host.querySelectorAll("[data-tb-mod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = host.querySelector("#tb-mod");
      inp.value = String((parseInt(inp.value, 10) || 0) + parseInt(btn.dataset.tbMod, 10));
    });
  });

  host.querySelector("#tb-roll-skill")?.addEventListener("click", () => {
    const base = parseInt(host.querySelector("#tb-base").value, 10) || 0;
    const mod = parseInt(host.querySelector("#tb-mod").value, 10) || 0;
    const dv = parseInt(host.querySelector("#tb-dv").value, 10) || 15;
    const r = rollCpr1d10();
    const total = base + mod + r.total;
    const beat = total > dv; // Cyberpunk RED Corebook: must BEAT the DV (strictly greater!)
    const msg = `Skill Check: Base ${base}${mod ? ` (${mod >= 0 ? "+" : ""}${mod})` : ""} + [${r.label}] = ${total} vs DV${dv} → ${beat ? "✓ SUCCESS!" : "✕ FAIL"}`;
    host.querySelector("#tb-skill-out").innerHTML = `<strong style="color:${beat ? "var(--green)" : "var(--red)"};">${escHtml(msg)}</strong>`;
    logSessionEvent(ls, "roll", msg);
    store.markDirty();
  });

  const doDmgRoll = (expr) => {
    const r = rollDamageDice(expr);
    const msg = `Damage (${expr}): [${r.rolls.join(", ")}]${r.mod ? ` + ${r.mod}` : ""} = ${r.total} DMG${r.isCrit ? " ⚡ CRITICAL INJURY! (+5 Bonus HP!)" : ""}`;
    host.querySelector("#tb-dmg-out").innerHTML = `<strong style="color:${r.isCrit ? "var(--red)" : "var(--cyan)"};">${escHtml(msg)}</strong>`;
    logSessionEvent(ls, "roll", msg);
    store.markDirty();
  };
  host.querySelectorAll("[data-tb-dmg]").forEach((b) => b.addEventListener("click", () => {
    host.querySelector("#tb-dmg-custom").value = b.dataset.tbDmg;
    doDmgRoll(b.dataset.tbDmg);
  }));
  host.querySelector("#tb-roll-dmg")?.addEventListener("click", () => doDmgRoll(host.querySelector("#tb-dmg-custom").value));

  const doCritRoll = (loc) => {
    const inj = rollCriticalInjury(srd, loc, []);
    const msg = `⚡ ${loc} Crit (2d6=${inj.roll}): ${inj.name} — ${inj.effect} (QF: ${inj.quick_fix} | Treat: ${inj.treatment})`;
    host.querySelector("#tb-dmg-out").innerHTML = `<strong style="color:var(--amber);">${escHtml(msg)}</strong>`;
    logSessionEvent(ls, "roll", msg);
    store.markDirty();
  };
  host.querySelector("#tb-roll-crit-body")?.addEventListener("click", () => doCritRoll("Body"));
  host.querySelector("#tb-roll-crit-head")?.addEventListener("click", () => doCritRoll("Head"));

  const updateRangeDv = () => {
    const w = srd.range_dvs[parseInt(host.querySelector("#tb-rng-wpn").value, 10)];
    const dist = parseInt(host.querySelector("#tb-rng-dist").value, 10) || 1;
    let dv = "N/A", band = "";
    if (dist <= 6) { dv = w.r0_6; band = "0–6m"; }
    else if (dist <= 12) { dv = w.r7_12; band = "7–12m"; }
    else if (dist <= 25) { dv = w.r13_25; band = "13–25m"; }
    else if (dist <= 50) { dv = w.r26_50; band = "26–50m"; }
    else if (dist <= 100) { dv = w.r51_100; band = "51–100m"; }
    else if (dist <= 200) { dv = w.r101_200; band = "101–200m"; }
    else if (dist <= 400) { dv = w.r201_400; band = "201–400m"; }
    else { dv = w.r401_800; band = "401–800m"; }
    host.querySelector("#tb-rng-out").innerHTML = `${escHtml(w.weapon)} at <strong>${dist}m</strong> (${band}) → Target to Beat: <strong style="color:var(--red);font-size:15px;">DV ${dv}</strong>`;
  };
  host.querySelector("#tb-rng-wpn")?.addEventListener("change", updateRangeDv);
  host.querySelector("#tb-rng-dist")?.addEventListener("input", updateRangeDv);
  updateRangeDv();

  host.querySelector("#tb-roll-fd")?.addEventListener("click", () => {
    const pcB = parseInt(host.querySelector("#tb-fd-pc").value, 10) || 0;
    const npcB = parseInt(host.querySelector("#tb-fd-npc").value, 10) || 0;
    const r1 = rollCpr1d10(), r2 = rollCpr1d10();
    const t1 = pcB + r1.total, t2 = npcB + r2.total;
    const res = t1 > t2 ? "PC WINS! Opponent backs down or suffers −2 against PC." : t2 > t1 ? "NPC WINS! PC backs down or suffers −2 against NPC." : "TIE — Tense Mexican Standoff!";
    const msg = `Facedown: PC ${t1} (${pcB}+${r1.label}) vs NPC ${t2} (${npcB}+${r2.label}) → ${res}`;
    host.querySelector("#tb-misc-out").innerHTML = `<strong style="color:var(--amber);">${escHtml(msg)}</strong>`;
    logSessionEvent(ls, "roll", msg);
    store.markDirty();
  });

  host.querySelector("#tb-roll-enc")?.addEventListener("click", () => {
    const tod = host.querySelector("#tb-enc-tod").value;
    let txt = "";
    if (tod === "Adventure" && (p.random_encounters || []).length) {
      const pick = p.random_encounters[Math.floor(Math.random() * p.random_encounters.length)];
      txt = `[${pick.roll_range}] ${pick.title}: ${pick.description} (${pick.stat_reference})`;
    } else {
      const list = srd.street_encounters[tod === "Adventure" ? "Evening" : tod] || srd.street_encounters.Evening;
      txt = `[${tod}] ${list[Math.floor(Math.random() * list.length)]}`;
    }
    host.querySelector("#tb-misc-out").innerHTML = `<strong style="color:var(--cyan);">${escHtml(txt)}</strong>`;
    logSessionEvent(ls, "story", `Rolled Street Encounter: ${txt}`);
    store.markDirty();
  });

  host.querySelector("#tb-roll-hustle")?.addEventListener("click", () => {
    const role = host.querySelector("#tb-hustle-role").value;
    const tierIdx = parseInt(host.querySelector("#tb-hustle-rank").value, 10) || 0;
    const roll = d(6);
    const entry = srd.role_hustles[role][roll - 1];
    const eb = entry.eb[tierIdx];
    const msg = `7-Day ${role} Hustle (1d6=${roll}): ${entry.text} → Earned ${eb}eb!`;
    host.querySelector("#tb-misc-out").innerHTML = `<strong style="color:var(--green);">${escHtml(msg)}</strong>`;
    logSessionEvent(ls, "loot", msg);
    store.markDirty();
  });
}

// ============================================================================
// SUB-TAB 6: TABLE PROPS, ACTIVE LOCATION & FACTIONS BOARD
// ============================================================================
function renderTablePropsWorldTab(host, p, srd, rerender) {
  const ls = ensureLiveSession(p);
  const loc = (p.locations || []).find((l) => l.id === ls.active_location_id) || p.locations?.[0] || null;

  host.innerHTML = `
    <div class="grid-2" style="align-items:start;">
      <!-- HANDOUTS DISTRIBUTION & FULLSCREEN PRESENTER -->
      <div class="panel panel-accent">
        <div class="panel-title"><span>Player Handouts &amp; Screamsheets (${p.handouts.length})</span></div>
        ${p.handouts.length === 0 ? `<p style="color:var(--muted);">No handouts created in this adventure yet.</p>` : `
          ${p.handouts.map((h) => {
            const given = ls.given_handout_ids.includes(h.id);
            return `
              <div style="background:var(--bg-card);border:1px solid ${given ? "var(--green)" : "var(--border)"};padding:10px;margin-bottom:8px;border-radius:3px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <strong>${escHtml(h.title)}</strong>
                    <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--muted);">${h.handout_type.replace("_", " ").toUpperCase()} ${given ? "· ✓ GIVEN TO PLAYERS" : ""}</div>
                  </div>
                  <div class="btn-row">
                    <button class="btn btn-amber btn-sm" data-tw-present="${h.id}">◫ Show Fullscreen</button>
                    <button class="btn btn-ghost btn-sm" data-tw-given="${h.id}">${given ? "Unmark" : "Mark Given"}</button>
                  </div>
                </div>
                ${h.gm_note ? `<div style="font-size:11.5px;color:var(--amber);margin-top:4px;">GM Note: ${escHtml(h.gm_note)}</div>` : ""}
              </div>`;
          }).join("")}
        `}
      </div>

      <!-- ACTIVE LOCATION QUICK-CARD -->
      <div class="panel panel-cyan">
        <div class="panel-title">
          <span>Active Location Card</span>
          <select id="tw-loc-sel" style="width:200px;font-size:12px;">
            ${p.locations.map((l) => `<option value="${l.id}" ${loc?.id === l.id ? "selected" : ""}>${escHtml(l.name)}</option>`).join("")}
          </select>
        </div>
        ${!loc ? `<p style="color:var(--muted);">No locations in this adventure yet.</p>` : `
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="badge badge-red">${escHtml(loc.threat_rating)} THREAT</span>
            <span class="badge badge-mono">${escHtml(loc.district)}</span>
            <span class="badge badge-amber">Resp: ${escHtml(loc.response_time)}</span>
          </div>
          ${loc.read_aloud ? `<div class="ls-read-aloud" style="font-size:12.5px;">${escHtml(loc.read_aloud)}</div>` : ""}
          ${loc.security_details ? `<p style="font-size:12.5px;"><strong>Security:</strong> ${escHtml(loc.security_details)}</p>` : ""}
          ${loc.entry_exit_points ? `<p style="font-size:12.5px;"><strong>Access / Exits:</strong> ${escHtml(loc.entry_exit_points)}</p>` : ""}
          ${loc.gm_secrets ? `<p style="font-size:12.5px;color:var(--amber);"><strong>GM Secret:</strong> ${escHtml(loc.gm_secrets)}</p>` : ""}
          ${loc.map_image ? `<img src="${escHtml(loc.map_image)}" style="max-width:100%;border:1px solid var(--red);margin-top:6px;" />` : ""}
        `}
      </div>
    </div>

    <!-- LIVE FACTION ATTITUDE ADJUSTER -->
    <div class="panel">
      <div class="panel-title"><span>Live Faction Attitudes (Synced Directly to Adventure Builder)</span></div>
      ${p.factions.length === 0 ? `<p style="color:var(--muted);">No factions defined yet.</p>` : `
        <div class="grid-3">
          ${p.factions.map((f, fi) => `
            <div style="background:var(--bg-card);border:1px solid var(--border);padding:10px;border-radius:3px;">
              <strong style="font-size:13.5px;">${escHtml(f.name)}</strong>
              <div style="font-size:11px;color:var(--muted);margin-bottom:6px;">${escHtml(f.faction_type)} · ${escHtml(f.turf)}</div>
              <select data-tw-fac="${fi}">
                ${["Allied", "Friendly", "Neutral", "Suspicious", "Hostile", "Kill on Sight"].map((a) => `<option ${f.crew_attitude === a ? "selected" : ""}>${a}</option>`).join("")}
              </select>
            </div>`).join("")}
        </div>
      `}
    </div>
  `;

  host.querySelectorAll("[data-tw-present]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = p.handouts.find((x) => x.id === btn.dataset.twPresent);
      if (h) openPlayerPresenterModal(h);
    });
  });

  host.querySelectorAll("[data-tw-given]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.twGiven;
      if (ls.given_handout_ids.includes(id)) ls.given_handout_ids = ls.given_handout_ids.filter((x) => x !== id);
      else ls.given_handout_ids.push(id);
      store.markDirty();
      rerender();
    });
  });

  host.querySelector("#tw-loc-sel")?.addEventListener("change", (e) => {
    ls.active_location_id = e.target.value;
    store.markDirty();
    rerender();
  });

  host.querySelectorAll("[data-tw-fac]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const f = p.factions[parseInt(sel.dataset.twFac, 10)];
      if (f) {
        const prev = f.crew_attitude;
        f.crew_attitude = sel.value;
        logSessionEvent(ls, "story", `Faction "${f.name}" attitude shifted: ${prev} → ${f.crew_attitude}`);
        store.markDirty();
      }
    });
  });
}

// ============================================================================
// SUB-TAB 7: SESSION LOG, LIVE LOOT & RECAP EXPORT
// ============================================================================
function renderSessionLogTab(host, p, srd, rerender) {
  const ls = ensureLiveSession(p);
  const totalLootEb = (ls.session_loot || []).reduce((a, x) => a + (x.value_eb || 0), 0);

  host.innerHTML = `
    <div class="grid-2" style="align-items:start;">
      <!-- CHRONOLOGICAL SESSION LOG -->
      <div class="panel panel-accent">
        <div class="panel-title">
          <span>Session Timeline Log (${ls.session_log.length})</span>
          <div class="btn-row">
            <button class="btn btn-cyan btn-sm" id="sl-export-recap">⬇ Export Recap (.md)</button>
            <button class="btn btn-danger btn-sm" id="sl-clear-log">Clear Log</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input type="text" id="sl-note-inp" placeholder="Record key player choice, NPC promise, debt..." />
          <button class="btn btn-primary btn-sm" id="sl-note-add">Add Entry</button>
        </div>
        <div style="max-height:420px;overflow-y:auto;">
          ${ls.session_log.map((entry, idx) => {
            const badgeCls = entry.category === "combat" ? "badge-red" : entry.category === "net" ? "badge-cyan" : entry.category === "clock" ? "badge-amber" : entry.category === "loot" ? "badge-green" : "badge-mono";
            return `
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:12.2px;">
                <div>
                  <span style="font-family:var(--font-mono);color:var(--muted);font-size:11px;">[${escHtml(entry.time)}]</span>
                  <span class="badge ${badgeCls}" style="font-size:9.5px;margin:0 4px;">${entry.category}</span>
                  <span>${escHtml(entry.text)}</span>
                </div>
                <button class="btn btn-ghost btn-sm" data-log-del="${idx}" style="padding:1px 5px;">✕</button>
              </div>`;
          }).join("") || `<p style="color:var(--muted);">No events logged yet. Combat rolls, Beat transitions, Clock ticks, and manual notes log here automatically!</p>`}
        </div>
      </div>

      <!-- LIVE LOOT & GM SCRATCHPAD -->
      <div>
        <div class="panel panel-cyan">
          <div class="panel-title">
            <span>Session Loot &amp; Eddies (${totalLootEb.toLocaleString()}eb Total)</span>
            <button class="btn btn-cyan btn-sm" id="sl-add-loot">+ Add Loot</button>
          </div>
          ${(ls.session_loot || []).map((lt, i) => `
            <div style="display:grid;grid-template-columns:1.3fr 100px 85px auto;gap:5px;margin-bottom:6px;">
              <input type="text" data-sl="${i}" data-slk="item" value="${escHtml(lt.item)}" placeholder="Item / Payout" />
              <input type="text" data-sl="${i}" data-slk="holder" value="${escHtml(lt.holder)}" placeholder="Holder" />
              <input type="number" step="50" data-sl="${i}" data-slk="value_eb" value="${lt.value_eb}" />
              <button class="btn btn-danger btn-sm" data-sl-del="${i}">✕</button>
            </div>
          `).join("") || `<p style="color:var(--muted);font-size:12px;">Track salvaged guns, data shards, and mid-session payouts.</p>`}
        </div>

        <div class="panel">
          <div class="panel-title"><span>GM Live Scratchpad (Improvised Names, Leads &amp; Next-Session Prep)</span></div>
          <textarea id="sl-scratchpad" class="tall" placeholder="Jot down improvised fixer names, debts owed, promises made, cliffhangers for next session...">${escHtml(ls.gm_scratchpad)}</textarea>
        </div>
      </div>
    </div>
  `;

  const pushNote = () => {
    const inp = host.querySelector("#sl-note-inp");
    if (!inp?.value.trim()) return;
    logSessionEvent(ls, "note", inp.value.trim());
    inp.value = "";
    store.markDirty();
    rerender();
  };
  host.querySelector("#sl-note-add")?.addEventListener("click", pushNote);
  host.querySelector("#sl-note-inp")?.addEventListener("keydown", (e) => { if (e.key === "Enter") pushNote(); });

  host.querySelectorAll("[data-log-del]").forEach((b) => {
    b.addEventListener("click", () => {
      ls.session_log.splice(parseInt(b.dataset.logDel, 10), 1);
      store.markDirty();
      rerender();
    });
  });

  host.querySelector("#sl-clear-log")?.addEventListener("click", () => {
    if (!confirm("Clear Session Log entries?")) return;
    ls.session_log = [];
    store.markDirty();
    rerender();
  });

  host.querySelector("#sl-add-loot")?.addEventListener("click", () => {
    ls.session_loot.push({ id: uid("sloot"), item: "Salvaged Item / Credit Chip", holder: "Crew Pool", value_eb: 500, notes: "" });
    store.markDirty();
    rerender();
  });

  host.querySelectorAll("[data-sl]").forEach((el) => {
    el.addEventListener("input", () => {
      const it = ls.session_loot[parseInt(el.dataset.sl, 10)];
      it[el.dataset.slk] = el.dataset.slk === "value_eb" ? (parseInt(el.value, 10) || 0) : el.value;
      store.markDirty();
    });
  });
  host.querySelectorAll("[data-sl-del]").forEach((b) => {
    b.addEventListener("click", () => { ls.session_loot.splice(parseInt(b.dataset.slDel, 10), 1); store.markDirty(); rerender(); });
  });

  host.querySelector("#sl-scratchpad")?.addEventListener("input", (e) => {
    ls.gm_scratchpad = e.target.value;
    store.markDirty();
  });

  host.querySelector("#sl-export-recap")?.addEventListener("click", () => {
    const lines = [
      `# ${p.title} — ${ls.session_title} Recap`,
      `- **In-Game Time:** ${ls.in_game_time} (${ls.weather})`,
      `- **Table Runtime:** ${formatTimer(ls.elapsed_seconds)}`,
      "",
      "## Crew Status",
      ...ls.crew.map((pc) => `- **${pc.handle}** (${pc.role} ${pc.role_rank}): HP ${pc.hp_current}/${pc.hp_max}, SP ${pc.head_sp}/${pc.body_sp}, Humanity ${pc.humanity_current}/${pc.humanity_max}, ${pc.eurobucks}eb, Session IP: ${pc.session_ip}`),
      "",
      "## Active Clocks",
      ...(p.clocks || []).map((c) => `- **${c.name}**: ${c.filled}/${c.segments}`),
      "",
      "## Session Loot",
      ...(ls.session_loot || []).map((l) => `- ${l.item} (${l.value_eb}eb) — ${l.holder}`),
      "",
      "## Timeline Log",
      ...[...ls.session_log].reverse().map((e) => `- [${e.time}] (${e.category}) ${e.text}`),
      "",
      "## GM Scratchpad",
      ls.gm_scratchpad || "(None)",
    ];
    downloadTextFile(lines.join("\n"), `${p.id}_session_${ls.session_number}_recap.md`, "text/markdown;charset=utf-8");
    toast("Exported Session Recap Markdown!", "ok");
  });
}
