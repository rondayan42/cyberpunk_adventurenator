// Writing & Campaign Editors: Overview, Factions & Clocks, Episodes & Script Manuscript, Rewards & IP

import { api } from "./api.js";
import { COVER_GALLERY, HERO_ART } from "./art_catalog.js";
import { escHtml, store, toast, uid } from "./state.js";

// ============================================================================
// 01. OVERVIEW & MISSION BRIEF
// ============================================================================
export function renderOverviewView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p || !srd) return;

  const selectedZone = srd.night_city_zones.find((z) => z.zone === p.primary_zone) || srd.night_city_zones[0];
  const districts = selectedZone ? selectedZone.districts : [];
  const totalBeats = (p.episodes || []).reduce((acc, e) => acc + (e.beat_chart?.nodes?.length || 0), 0);
  const totalMins = (p.episodes || []).reduce((acc, e) => acc + (e.beat_chart?.nodes || []).reduce((a, b) => a + (b.duration_minutes || 30), 0), 0);
  const heroCover = p.cover_image || COVER_GALLERY[0].url;

  container.innerHTML = `
    <div class="hero-banner" style="background-image:url('${HERO_ART.nightcity}');">
      <div class="hero-banner-inner">
        <div style="display:flex;align-items:center;gap:14px;flex:1 1 260px;min-width:240px;">
          <img class="hero-cover-thumb" src="${escHtml(heroCover)}" alt="Adventure Cover" />
          <div style="flex:1;min-width:0;">
            <div class="kicker">01 // MISSION DOSSIER &amp; PREMISE · ${escHtml(p.primary_district || "NIGHT CITY")}</div>
            <h1 id="ov-hero-title">${escHtml(p.title || "Untitled Adventure")}</h1>
            <div class="view-sub" style="color:var(--ink-soft);">${escHtml(p.subtitle || "Define your scope, secret GM truth, mood, cover art, and Lifepath hooks.")}</div>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-cyan btn-sm" id="ov-gen-seed">⚡ Inspire Random Gig Seed</button>
          <button class="btn btn-primary btn-sm" id="ov-go-bc">Open Beat Chart →</button>
        </div>
      </div>
      <div class="hud-kpi-row">
        <div class="hud-kpi"><div class="k">Episodes / Gigs</div><div class="v">${(p.episodes || []).length}</div></div>
        <div class="hud-kpi" style="border-top-color:var(--cyan);"><div class="k">Beats · Est. Time</div><div class="v">${totalBeats} <span style="font-size:11px;color:var(--cyan);">~${(totalMins / 60).toFixed(1)}h</span></div></div>
        <div class="hud-kpi" style="border-top-color:var(--amber);"><div class="k">Cast &amp; Locations</div><div class="v">${(p.npcs || []).length} <span style="font-size:11px;color:var(--muted);">/ ${(p.locations || []).length} loc</span></div></div>
        <div class="hud-kpi" style="border-top-color:var(--green);"><div class="k">Firefights · NETs</div><div class="v">${(p.encounters || []).length} <span style="font-size:11px;color:var(--muted);">/ ${(p.net_architectures || []).length} net</span></div></div>
        <div class="hud-kpi"><div class="k">Props &amp; Clocks</div><div class="v">${(p.handouts || []).length} <span style="font-size:11px;color:var(--muted);">/ ${(p.clocks || []).length} clk</span></div></div>
      </div>
    </div>

    <div class="panel panel-accent">
      <div class="panel-title"><span>Identity, Scope &amp; Night City Setting</span></div>
      <div class="grid-3">
        <div class="field">
          <label>Adventure / Campaign Title</label>
          <input type="text" data-bind="title" value="${escHtml(p.title)}" />
        </div>
        <div class="field">
          <label>Subtitle</label>
          <input type="text" data-bind="subtitle" value="${escHtml(p.subtitle)}" />
        </div>
        <div class="field">
          <label>Author / GM Credit &amp; Version</label>
          <div style="display:flex;gap:6px;">
            <input type="text" data-bind="author" value="${escHtml(p.author)}" placeholder="Author" />
            <input type="text" data-bind="version" value="${escHtml(p.version)}" style="width:90px;" placeholder="v1.0" />
          </div>
        </div>
      </div>

      <div class="grid-4">
        <div class="field">
          <label>Adventure Format / Scope</label>
          <select data-bind="adventure_format">
            <option value="oneshot_screamsheet" ${p.adventure_format === "oneshot_screamsheet" ? "selected" : ""}>Screamsheet One-Shot (1 Session)</option>
            <option value="multi_session_gig" ${p.adventure_format === "multi_session_gig" ? "selected" : ""}>Multi-Session Gig (2–3 Sessions)</option>
            <option value="mini_campaign" ${p.adventure_format === "mini_campaign" ? "selected" : ""}>Mini-Campaign Arc (3–6 Episodes)</option>
            <option value="full_campaign" ${p.adventure_format === "full_campaign" ? "selected" : ""}>Full Campaign Sourcebook</option>
            <option value="sandbox_district" ${p.adventure_format === "sandbox_district" ? "selected" : ""}>Living District Sandbox</option>
          </select>
        </div>
        <div class="field">
          <label>Recommended Team Archetype (p. 390)</label>
          <select data-bind="team_archetype">
            ${srd.team_archetypes.map((t) => `<option value="${escHtml(t.name)}" ${p.team_archetype === t.name ? "selected" : ""}>${escHtml(t.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Party Size (For Encounter Balance)</label>
          <input type="number" min="1" max="10" data-bind-num="party_size" value="${p.party_size}" />
        </div>
        <div class="field">
          <label>Recommended Crew Rank</label>
          <input type="text" data-bind="recommended_rank" value="${escHtml(p.recommended_rank)}" />
        </div>
      </div>

      <div class="grid-4">
        <div class="field">
          <label>Night City Zone (Corebook p. 295)</label>
          <select id="ov-zone-select">
            ${srd.night_city_zones.map((z) => `<option value="${escHtml(z.zone)}" ${p.primary_zone === z.zone ? "selected" : ""}>${escHtml(z.zone)} (${z.threat})</option>`).join("")}
            <option value="Custom Setting" ${!srd.night_city_zones.some((z) => z.zone === p.primary_zone) ? "selected" : ""}>Custom / Other City</option>
          </select>
        </div>
        <div class="field">
          <label>Primary District / Neighborhood</label>
          <input type="text" list="nc-districts-list" data-bind="primary_district" value="${escHtml(p.primary_district)}" />
          <datalist id="nc-districts-list">
            ${districts.map((d) => `<option value="${escHtml(d)}">`).join("")}
          </datalist>
        </div>
        <div class="field">
          <label>Year / Era Setting</label>
          <input type="text" data-bind="year_setting" value="${escHtml(p.year_setting)}" />
        </div>
        <div class="field">
          <label>Genre Tags (Comma-Separated)</label>
          <input type="text" id="ov-genres" value="${escHtml((p.genre_tags || []).join(", "))}" placeholder="Heist, Investigation, NET Run" />
        </div>
      </div>

      <div class="grid-2">
        <div class="field">
          <label>Cover Tagline / Hook Quote</label>
          <input type="text" data-bind="tagline" value="${escHtml(p.tagline)}" placeholder="One punchy sentence for the PDF cover..." />
          <label style="margin-top:10px;">Upload Custom Cover Image (Optional)</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="file" id="ov-cover-upload" accept="image/*" style="padding:4px;" />
            ${p.cover_image ? `<button class="btn btn-danger btn-sm" id="ov-cover-clear">Reset to Vector</button>` : ""}
          </div>
        </div>
        <div class="field">
          <label>Built-In Cyberpunk RED Cover Art Gallery (1-Click — Embeds in PDF!)</label>
          <div class="art-gallery-grid">
            ${COVER_GALLERY.map((art) => `
              <button type="button" class="art-pick-card cover-ratio ${p.cover_image === art.url ? "active" : ""}" data-pick-cover="${escHtml(art.url)}" title="${escHtml(art.label)}">
                <img src="${escHtml(art.url)}" alt="${escHtml(art.label)}" />
                <span>${escHtml(art.label)}</span>
              </button>`).join("")}
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-title"><span>Background (Player-Safe Pitch)</span></div>
        <div class="field">
          <label>What players know before or at Session Start</label>
          <textarea class="tall" data-bind="player_pitch" placeholder="Set the stakes, the client, the city pressure...">${escHtml(p.player_pitch)}</textarea>
        </div>
        <div class="field">
          <label>Hub &amp; Campaign Framework (Essential for Multi-Session / Sandbox)</label>
          <textarea data-bind="hub_and_campaign_frame" placeholder="Anchor bar, Fixer hub, downtime rhythm, how Episodes link...">${escHtml(p.hub_and_campaign_frame)}</textarea>
        </div>
      </div>

      <div class="panel panel-accent">
        <div class="panel-title"><span>The Rest of the Story (GM Secret Truth)</span></div>
        <div class="field">
          <label>What is ACTUALLY happening behind the curtain (Tales of the RED format)</label>
          <textarea class="tall" data-bind="rest_of_the_story" placeholder="Hidden corporate plots, betrayals, secret agendas, who really pulled the trigger...">${escHtml(p.rest_of_the_story)}</textarea>
        </div>
        <div class="field">
          <label>Setting the Mood (Weather, Smells, Soundtrack, Visual Contrast — p. 391)</label>
          <textarea data-bind="atmosphere_mood" placeholder="Red-tinted acid drizzle, neon kanji, synth-noodle steam, soundtrack cues...">${escHtml(p.atmosphere_mood)}</textarea>
        </div>
      </div>
    </div>

    <div class="panel panel-cyan">
      <div class="panel-title"><span>It's Always Personal: Lifepath Hooks &amp; Role Spotlights</span></div>
      <div class="grid-2">
        <div class="field">
          <label>Lifepath Integration (Enemies, Lovers, Family Crisis, Debts)</label>
          <textarea class="tall" data-bind="lifepath_hooks" placeholder="How to tie PC Enemies, Friends, or Tragic Loves directly into this adventure...">${escHtml(p.lifepath_hooks)}</textarea>
        </div>
        <div class="field">
          <label>Content Warnings &amp; Table Safety Notes</label>
          <textarea class="tall" data-bind="content_warnings">${escHtml(p.content_warnings)}</textarea>
        </div>
      </div>

      <div class="field" style="margin-top:8px;">
        <label>Role Spotlights (Give Every Role a Moment to Shine — Corebook p. 393)</label>
        <div class="grid-2" id="ov-role-spotlights">
          ${srd.roles.map((r) => {
            const existing = (p.role_spotlights || []).find((rs) => rs.role === r.role);
            return `
              <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;">
                <span class="badge badge-mono" style="width:94px;justify-content:center;flex-shrink:0;" title="${escHtml(r.spotlight)}">${escHtml(r.role)}</span>
                <input type="text" data-role-spot="${escHtml(r.role)}" value="${escHtml(existing?.hook_or_moment || "")}" placeholder="${escHtml(r.spotlight)}" />
              </div>`;
          }).join("")}
        </div>
      </div>
    </div>
  `;

  // Bindings
  container.querySelectorAll("[data-bind]").forEach((el) => {
    el.addEventListener("input", () => {
      p[el.dataset.bind] = el.value;
      if (el.dataset.bind === "title") {
        const h1 = container.querySelector("#ov-hero-title");
        if (h1) h1.textContent = p.title || "Untitled Adventure";
      }
      store.markDirty();
    });
  });

  container.querySelectorAll("[data-pick-cover]").forEach((btn) => {
    btn.addEventListener("click", () => {
      p.cover_image = btn.dataset.pickCover;
      store.markDirty(true);
      toast("Selected Cyberpunk RED cover artwork!", "ok");
    });
  });

  container.querySelectorAll("[data-bind-num]").forEach((el) => {
    el.addEventListener("input", () => {
      p[el.dataset.bindNum] = Math.max(1, parseInt(el.value, 10) || 4);
      store.markDirty();
    });
  });

  container.querySelector("#ov-zone-select")?.addEventListener("change", (e) => {
    p.primary_zone = e.target.value;
    store.markDirty();
    renderOverviewView(container);
  });

  container.querySelector("#ov-genres")?.addEventListener("input", (e) => {
    p.genre_tags = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
    store.markDirty();
  });

  container.querySelectorAll("[data-role-spot]").forEach((el) => {
    el.addEventListener("input", () => {
      const role = el.dataset.roleSpot;
      if (!p.role_spotlights) p.role_spotlights = [];
      let found = p.role_spotlights.find((r) => r.role === role);
      if (!found) {
        found = { role, hook_or_moment: "" };
        p.role_spotlights.push(found);
      }
      found.hook_or_moment = el.value;
      store.markDirty();
    });
  });

  container.querySelector("#ov-cover-upload")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await api.uploadAsset(file);
      p.cover_image = res.url;
      store.markDirty(true);
      toast("Cover image uploaded!", "ok");
    } catch (err) {
      toast(`Upload failed: ${err.message}`, "err");
    }
  });

  container.querySelector("#ov-cover-clear")?.addEventListener("click", () => {
    p.cover_image = "";
    store.markDirty(true);
  });

  container.querySelector("#ov-gen-seed")?.addEventListener("click", async () => {
    const seed = await api.generateGigSeed();
    const note = `Client: ${seed.client}\nObjective: ${seed.objective}\nDistrict: ${seed.district} (${seed.zone} — ${seed.threat_rating})\nFaction: ${seed.faction_involved}\nTwist: ${seed.twist}`;
    if (!p.player_pitch.trim()) {
      p.player_pitch = `Hired by a ${seed.client} in ${seed.district} to ${seed.objective}.`;
      p.rest_of_the_story = `${seed.twist} (${seed.faction_involved} is heavily entangled.)`;
      p.primary_zone = seed.zone;
      p.primary_district = seed.district;
      store.markDirty(true);
      toast("Applied generated Night City gig seed!", "ok");
    } else {
      toast(`Seed: ${seed.client} wants you to ${seed.objective}. Twist: ${seed.twist}`, "info");
    }
  });

  container.querySelector("#ov-go-bc")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("studio:navigate", { detail: "beatchart" }));
  });
}

// ============================================================================
// 02. FACTIONS & TICKING CLOCKS
// ============================================================================
function renderClockSvgInline(clock) {
  const segs = Math.max(2, Math.min(12, clock.segments || 6));
  const filled = Math.max(0, Math.min(segs, clock.filled || 0));
  const size = 66, cx = 33, cy = 33, r = 28;
  const col = ["Threat", "Faction Scheme", "Mission Timer"].includes(clock.clock_type) ? "#E61E2A" : "#06B6D4";
  let paths = "";
  for (let i = 0; i < segs; i++) {
    const a0 = -Math.PI / 2 + (2 * Math.PI * i) / segs;
    const a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / segs;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const fill = i < filled ? col : "#171B29";
    paths += `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="#090A0F" stroke-width="1.8" data-clk-seg="${i + 1}" style="cursor:pointer"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${paths}<circle cx="${cx}" cy="${cy}" r="6" fill="#090A0F"/></svg>`;
}

export function renderFactionsView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  const activeFac = p.factions.find((f) => f.id === store.selectedFactionId) || p.factions[0] || null;
  if (activeFac) store.selectedFactionId = activeFac.id;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">02 // LIVING NIGHT CITY POLITICS</div>
        <h1>Factions &amp; Ticking Clocks</h1>
        <div class="view-sub">Track Megacorps, Boostergangs, Fixer Networks, inter-faction rivalries, and off-screen countdown clocks.</div>
      </div>
      <div class="btn-row">
        <button class="btn btn-amber btn-sm" id="btn-add-clock">+ Add Countdown Clock</button>
        <button class="btn btn-primary btn-sm" id="btn-add-faction">+ Add Faction</button>
      </div>
    </div>

    <!-- CLOCKS PANEL -->
    <div class="panel panel-accent">
      <div class="panel-title"><span>Countdown &amp; Faction Clocks (${p.clocks.length}) — Click segments to tick/untick</span></div>
      ${p.clocks.length === 0 ? `<p style="color:var(--muted);">No ticking clocks yet. Add one for Mission Alarms, Corp Retaliation, or Campaign Faction Schemes!</p>` : `
      <div class="grid-2">
        ${p.clocks.map((clk) => `
          <div class="panel" style="margin:0;background:var(--bg-card);display:flex;gap:14px;align-items:flex-start;" data-clk-id="${clk.id}">
            <div class="clk-svg-host" style="flex-shrink:0;" title="Click slices to fill/unfill">${renderClockSvgInline(clk)}</div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;gap:6px;margin-bottom:6px;">
                <input type="text" data-clk-field="name" value="${escHtml(clk.name)}" style="font-weight:700;" />
                <button class="btn btn-danger btn-sm" data-clk-del="${clk.id}">✕</button>
              </div>
              <div class="grid-3" style="gap:6px;margin-bottom:6px;">
                <select data-clk-field="clock_type">
                  ${["Threat", "Faction Scheme", "Mission Timer", "Investigation", "Neighborhood"].map((t) => `<option ${clk.clock_type === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
                <select data-clk-field="segments">
                  ${[4, 6, 8, 10].map((s) => `<option value="${s}" ${clk.segments === s ? "selected" : ""}>${s} Segments</option>`).join("")}
                </select>
                <div style="display:flex;align-items:center;gap:4px;">
                  <button class="btn btn-ghost btn-sm" data-clk-step="-1">−</button>
                  <span style="font-family:var(--font-mono);font-size:11px;flex:1;text-align:center;">${clk.filled}/${clk.segments}</span>
                  <button class="btn btn-ghost btn-sm" data-clk-step="1">+</button>
                </div>
              </div>
              <input type="text" data-clk-field="advance_trigger" value="${escHtml(clk.advance_trigger)}" placeholder="Advance trigger (when does it tick?)" style="margin-bottom:5px;" />
              <input type="text" data-clk-field="completion_outcome" value="${escHtml(clk.completion_outcome)}" placeholder="Outcome when clock fills..." />
            </div>
          </div>
        `).join("")}
      </div>`}
    </div>

    <!-- FACTIONS SPLIT -->
    <div class="split-layout">
      <div class="list-rail">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:12px;text-transform:uppercase;">Factions (${p.factions.length})</strong>
          <select id="fac-import-gang" style="width:130px;padding:3px 5px;font-size:11px;">
            <option value="">+ Corebook Gang</option>
            ${srd.night_city_gangs.map((g, i) => `<option value="${i}">${escHtml(g.name)}</option>`).join("")}
          </select>
        </div>
        ${p.factions.map((f) => `
          <button class="list-item ${activeFac?.id === f.id ? "active" : ""}" data-select-fac="${f.id}">
            <div class="li-title">${escHtml(f.name)}</div>
            <div class="li-meta">${escHtml(f.faction_type)} · ${escHtml(f.crew_attitude)}</div>
          </button>
        `).join("")}
        ${p.factions.length === 0 ? `<div style="color:var(--muted);font-size:12px;padding:8px;">Add Megacorps, Gangs, or Fixer syndicates.</div>` : ""}
      </div>

      <div>
        ${!activeFac ? `<div class="panel"><p style="color:var(--muted);">Select or add a Faction to map turf, leaders, goals, and faction webs.</p></div>` : `
          <div class="panel">
            <div class="panel-title">
              <span>${escHtml(activeFac.name)}</span>
              <button class="btn btn-danger btn-sm" id="btn-del-fac">Delete Faction</button>
            </div>
            <div class="grid-3">
              <div class="field"><label>Faction Name</label><input type="text" data-fac="name" value="${escHtml(activeFac.name)}" /></div>
              <div class="field"><label>Type</label>
                <select data-fac="faction_type">
                  ${["Megacorp", "Boostergang", "Nomad Clan", "Fixer Network", "Syndicate", "Law Enforcement", "Cult", "Community / Reclaimers", "Edgerunner Crew"].map((t) => `<option ${activeFac.faction_type === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Attitude Toward Crew</label>
                <select data-fac="crew_attitude">
                  ${["Allied", "Friendly", "Neutral", "Suspicious", "Hostile", "Kill on Sight"].map((a) => `<option ${activeFac.crew_attitude === a ? "selected" : ""}>${a}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="grid-2">
              <div class="field"><label>Turf / Territory</label><input type="text" data-fac="turf" value="${escHtml(activeFac.turf)}" /></div>
              <div class="field"><label>Leader / Key Face</label><input type="text" data-fac="leader" value="${escHtml(activeFac.leader)}" /></div>
            </div>
            <div class="grid-2">
              <div class="field"><label>Resources &amp; Muscle</label><textarea data-fac="resources">${escHtml(activeFac.resources)}</textarea></div>
              <div class="field"><label>Goals &amp; Agenda</label><textarea data-fac="goals">${escHtml(activeFac.goals)}</textarea></div>
            </div>
            <div class="field"><label>GM Notes</label><textarea data-fac="notes">${escHtml(activeFac.notes)}</textarea></div>

            <div class="panel-title" style="margin-top:12px;">
              <span>Inter-Faction Relations</span>
              <button class="btn btn-cyan btn-sm" id="btn-add-rel">+ Add Relation</button>
            </div>
            ${(activeFac.relations || []).map((rel, idx) => `
              <div style="display:grid;grid-template-columns:180px 130px 1fr auto;gap:8px;margin-bottom:6px;">
                <input type="text" data-rel-idx="${idx}" data-rel-k="target_faction" value="${escHtml(rel.target_faction)}" placeholder="Other Faction" />
                <select data-rel-idx="${idx}" data-rel-k="stance">
                  ${["Allied", "Trade Partner", "Rival", "Cold War", "Open War", "Subservient"].map((s) => `<option ${rel.stance === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
                <input type="text" data-rel-idx="${idx}" data-rel-k="notes" value="${escHtml(rel.notes)}" placeholder="History / secret leverage..." />
                <button class="btn btn-danger btn-sm" data-rel-del="${idx}">✕</button>
              </div>
            `).join("")}
          </div>
        `}
      </div>
    </div>
  `;

  // Clock handlers
  container.querySelector("#btn-add-clock")?.addEventListener("click", () => {
    p.clocks.push({
      id: uid("clk"), name: "New Ticking Clock", segments: 6, filled: 0,
      clock_type: "Threat", advance_trigger: "", completion_outcome: "",
    });
    store.markDirty(true);
  });

  container.querySelectorAll("[data-clk-id]").forEach((card) => {
    const clk = p.clocks.find((c) => c.id === card.dataset.clkId);
    if (!clk) return;
    card.querySelectorAll("[data-clk-seg]").forEach((segEl) => {
      segEl.addEventListener("click", () => {
        const val = parseInt(segEl.dataset.clkSeg, 10);
        clk.filled = clk.filled === val ? val - 1 : val;
        store.markDirty(true);
      });
    });
    card.querySelectorAll("[data-clk-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clk.filled = Math.max(0, Math.min(clk.segments, clk.filled + parseInt(btn.dataset.clkStep, 10)));
        store.markDirty(true);
      });
    });
    card.querySelectorAll("[data-clk-field]").forEach((inp) => {
      inp.addEventListener(inp.tagName === "SELECT" ? "change" : "input", () => {
        const k = inp.dataset.clkField;
        if (k === "segments") {
          clk.segments = parseInt(inp.value, 10);
          clk.filled = Math.min(clk.filled, clk.segments);
          store.markDirty(true);
        } else {
          clk[k] = inp.value;
          if (k === "clock_type") store.markDirty(true);
          else store.markDirty();
        }
      });
    });
    card.querySelector("[data-clk-del]")?.addEventListener("click", () => {
      p.clocks = p.clocks.filter((c) => c.id !== clk.id);
      store.markDirty(true);
    });
  });

  // Faction handlers
  container.querySelector("#btn-add-faction")?.addEventListener("click", () => {
    const nf = {
      id: uid("fac"), name: "New Night City Faction", faction_type: "Boostergang",
      turf: p.primary_district, leader: "", resources: "", goals: "", crew_attitude: "Neutral", notes: "", relations: [],
    };
    p.factions.push(nf);
    store.selectedFactionId = nf.id;
    store.markDirty(true);
  });

  container.querySelector("#fac-import-gang")?.addEventListener("change", (e) => {
    const idx = parseInt(e.target.value, 10);
    if (isNaN(idx)) return;
    const g = srd.night_city_gangs[idx];
    const nf = {
      id: uid("fac"), name: g.name, faction_type: g.type.includes("Nomad") ? "Nomad Clan" : g.type.includes("Cult") ? "Cult" : "Boostergang",
      turf: p.primary_district, leader: "", resources: g.type, goals: g.vibe, crew_attitude: "Hostile", notes: g.vibe, relations: [],
    };
    p.factions.push(nf);
    store.selectedFactionId = nf.id;
    store.markDirty(true);
    toast(`Imported ${g.name} from Corebook!`, "ok");
  });

  container.querySelectorAll("[data-select-fac]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedFactionId = btn.dataset.selectFac;
      renderFactionsView(container);
    });
  });

  if (activeFac) {
    container.querySelectorAll("[data-fac]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        activeFac[el.dataset.fac] = el.value;
        store.markDirty();
      });
    });
    container.querySelector("#btn-del-fac")?.addEventListener("click", () => {
      p.factions = p.factions.filter((f) => f.id !== activeFac.id);
      store.selectedFactionId = p.factions[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#btn-add-rel")?.addEventListener("click", () => {
      activeFac.relations.push({ target_faction: "", stance: "Rival", notes: "" });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-rel-idx]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        activeFac.relations[parseInt(el.dataset.relIdx, 10)][el.dataset.relK] = el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-rel-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFac.relations.splice(parseInt(btn.dataset.relDel, 10), 1);
        store.markDirty(true);
      });
    });
  }
}

// ============================================================================
// 04. EPISODES & SCENE MANUSCRIPT (Synced 1:1 with Beat Charts!)
// ============================================================================
export function renderManuscriptView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  if (!p.episodes.length) {
    p.episodes.push({
      id: uid("ep"), number: 1, title: "Episode 1: The Gig", subtitle: "",
      episode_type: "gig", status: "draft", synopsis: "", gm_prep_notes: "", opening_read_aloud: "",
      pay_tier: "typical", custom_pay_eb: 1000, beat_chart: { nodes: [], edges: [], layout_direction: "LR" },
    });
  }

  const ep = store.getActiveEpisode() || p.episodes[0];
  store.activeEpisodeId = ep.id;
  const beats = ep.beat_chart.nodes || [];
  let activeBeat = beats.find((b) => b.id === store.selectedBeatId) || beats[0] || null;
  if (activeBeat) store.selectedBeatId = activeBeat.id;

  const beatTypeMeta = activeBeat ? (srd.beat_types[activeBeat.type] || srd.beat_types.development) : null;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">04 // EPISODES &amp; SCENE SCRIPT (SYNCED WITH BEAT CHARTS)</div>
        <h1>Episodes &amp; Manuscript</h1>
        <div class="view-sub">Manage unlimited Episodes/Gigs for campaigns or one-shots, and write Read-Aloud boxes, GM Notes, Skill DVs, Clues, and Contingencies for every Beat.</div>
      </div>
      <div class="btn-row">
        <button class="btn btn-cyan btn-sm" id="ms-open-flowchart">⬡ Edit in Beat Chart Flowchart</button>
        <button class="btn btn-primary btn-sm" id="ms-add-episode">+ Add Episode / Gig</button>
      </div>
    </div>

    <!-- EPISODE TABS -->
    <div class="panel" style="padding:10px 12px;margin-bottom:14px;">
      <div class="btn-row" style="justify-content:space-between;">
        <div class="btn-row">
          ${p.episodes.map((e) => `
            <button class="btn btn-sm ${e.id === ep.id ? "btn-primary" : "btn-ghost"}" data-ms-ep="${e.id}">
              Ep ${e.number}: ${escHtml(e.title)} (${e.beat_chart.nodes.length})
            </button>
          `).join("")}
        </div>
        ${p.episodes.length > 1 ? `<button class="btn btn-danger btn-sm" id="ms-del-ep">Delete Episode</button>` : ""}
      </div>

      <div class="grid-4" style="margin-top:10px;">
        <div class="field" style="margin:0;"><label>Episode Title</label><input type="text" data-ep="title" value="${escHtml(ep.title)}" /></div>
        <div class="field" style="margin:0;"><label>Subtitle</label><input type="text" data-ep="subtitle" value="${escHtml(ep.subtitle)}" /></div>
        <div class="field" style="margin:0;"><label>Episode Type</label>
          <select data-ep="episode_type">
            ${[["gig", "Gig / Mission"], ["chapter", "Campaign Chapter"], ["sandbox_thread", "Sandbox Thread"], ["interlude", "Downtime / Interlude"]].map(([k, l]) => `<option value="${k}" ${ep.episode_type === k ? "selected" : ""}>${l}</option>`).join("")}
          </select>
        </div>
        <div class="field" style="margin:0;"><label>Status</label>
          <select data-ep="status">
            ${["draft", "in_progress", "playtested", "final"].map((s) => `<option value="${s}" ${ep.status === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="grid-2" style="margin-top:8px;">
        <div class="field" style="margin:0;"><label>Episode Synopsis</label><textarea style="min-height:52px;" data-ep="synopsis">${escHtml(ep.synopsis)}</textarea></div>
        <div class="field" style="margin:0;"><label>GM Prep &amp; Pacing Notes</label><textarea style="min-height:52px;" data-ep="gm_prep_notes">${escHtml(ep.gm_prep_notes)}</textarea></div>
      </div>
    </div>

    <!-- SPLIT: BEAT LIST + FULL SCENE WRITER -->
    <div class="split-layout">
      <div class="list-rail">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:12px;">SCENES / BEATS (${beats.length})</strong>
          <button class="btn btn-primary btn-sm" id="ms-add-beat">+ Beat</button>
        </div>
        ${beats.map((b, idx) => {
          const meta = srd.beat_types[b.type] || { color: "#E61E2A", label: b.type };
          return `
            <button class="list-item ${activeBeat?.id === b.id ? "active" : ""}" style="border-left-color:${meta.color};" data-ms-beat="${b.id}">
              <div class="li-title">#${idx + 1} ${escHtml(b.title)}</div>
              <div class="li-meta" style="color:${meta.color};">${meta.label.toUpperCase()} · ${escHtml(b.subtype)} · ${b.duration_minutes}m</div>
            </button>
          `;
        }).join("")}
      </div>

      <div>
        ${!activeBeat ? `<div class="panel"><p style="color:var(--muted);">Add a Beat to start writing this Episode's scenes.</p></div>` : `
          <div class="panel panel-accent" style="border-top-color:${beatTypeMeta.color};">
            <div class="panel-title">
              <span>${escHtml(activeBeat.title)}</span>
              <div class="btn-row">
                <button class="btn btn-ghost btn-sm" id="ms-move-up" title="Move Up in Manuscript Order">↑</button>
                <button class="btn btn-ghost btn-sm" id="ms-move-dn" title="Move Down in Manuscript Order">↓</button>
                <button class="btn btn-danger btn-sm" id="ms-del-beat">Delete Beat</button>
              </div>
            </div>

            <div class="grid-4">
              <div class="field"><label>Scene / Beat Title</label><input type="text" data-bt="title" value="${escHtml(activeBeat.title)}" /></div>
              <div class="field"><label>Beat Type</label>
                <select id="ms-beat-type">
                  ${Object.entries(srd.beat_types).map(([k, v]) => `<option value="${k}" ${activeBeat.type === k ? "selected" : ""}>${v.label}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Corebook Beat Subtype</label>
                <select data-bt="subtype">
                  ${beatTypeMeta.subtypes.map((st) => `<option value="${escHtml(st.name)}" ${activeBeat.subtype === st.name ? "selected" : ""}>${escHtml(st.name)}</option>`).join("")}
                  ${!beatTypeMeta.subtypes.some((st) => st.name === activeBeat.subtype) ? `<option value="${escHtml(activeBeat.subtype)}" selected>${escHtml(activeBeat.subtype)}</option>` : ""}
                </select>
              </div>
              <div class="field"><label>Table Time (min)</label><input type="number" step="5" min="5" data-bt-num="duration_minutes" value="${activeBeat.duration_minutes}" /></div>
            </div>

            <div class="field">
              <label>One-Line Summary (Shown on Flowchart Card)</label>
              <input type="text" data-bt="summary" value="${escHtml(activeBeat.summary)}" />
            </div>

            <div class="field">
              <label>Read-Aloud Boxed Text (2nd-Person Sensory Prose — Formatted in Red Callout Box in PDF)</label>
              <textarea class="read-aloud-input" data-bt="read_aloud" placeholder="Steam curls off the rain-slick neon pavement as...">${escHtml(activeBeat.read_aloud)}</textarea>
            </div>

            <div class="field">
              <label>GM Scene Script &amp; Running Notes</label>
              <textarea class="tall" data-bt="gm_notes" placeholder="What happens in this scene, NPC reactions, tactical beats, hidden choices...">${escHtml(activeBeat.gm_notes)}</textarea>
            </div>

            <div class="field">
              <label>Losing the Beat / Failing Forward Contingency (Corebook p. 408)</label>
              <textarea data-bt="fail_forward" placeholder="What happens if players fail their rolls, trigger alarms, or go totally off-script?">${escHtml(activeBeat.fail_forward)}</textarea>
            </div>

            <div class="field">
              <label>Key Clues &amp; Revelations (One Per Line)</label>
              <textarea id="ms-clues" placeholder="Each line becomes a bulleted clue in the PDF runbook...">${escHtml((activeBeat.clues || []).join("\n"))}</textarea>
            </div>

            <!-- SKILL CHECKS / DV TABLE -->
            <div class="panel-title" style="margin-top:12px;">
              <span>Skill Checks &amp; DVs (${(activeBeat.skill_checks || []).length})</span>
              <button class="btn btn-cyan btn-sm" id="ms-add-chk">+ Add Skill Check</button>
            </div>
            ${(activeBeat.skill_checks || []).map((sc, idx) => `
              <div style="background:var(--bg-card);border:1px solid var(--border);padding:8px;border-radius:3px;margin-bottom:6px;">
                <div style="display:grid;grid-template-columns:160px 92px 1fr auto;gap:6px;margin-bottom:6px;">
                  <input type="text" data-sc="${idx}" data-sck="skill" value="${escHtml(sc.skill)}" placeholder="Skill (e.g. Perception)" />
                  <select data-sc="${idx}" data-sck="dv">
                    ${[9, 13, 15, 17, 21, 24].map((dv) => `<option value="${dv}" ${sc.dv === dv ? "selected" : ""}>DV ${dv}</option>`).join("")}
                  </select>
                  <input type="text" data-sc="${idx}" data-sck="context" value="${escHtml(sc.context)}" placeholder="When / What triggers this check..." />
                  <button class="btn btn-danger btn-sm" data-sc-del="${idx}">✕</button>
                </div>
                <div class="grid-2" style="gap:6px;">
                  <input type="text" data-sc="${idx}" data-sck="success_text" value="${escHtml(sc.success_text)}" placeholder="On Success..." />
                  <input type="text" data-sc="${idx}" data-sck="failure_text" value="${escHtml(sc.failure_text)}" placeholder="On Failure / Consequence..." />
                </div>
              </div>
            `).join("")}

            <!-- ENTITY LINKS -->
            <div class="panel-title" style="margin-top:14px;"><span>Linked Assets Appearing in This Scene</span></div>
            <div class="grid-2">
              <div>
                <label style="font-size:10.5px;color:var(--muted);font-family:var(--font-mono);display:block;margin-bottom:4px;">LOCATIONS</label>
                <div class="chip-list">
                  ${p.locations.map((l) => `<button class="chip-toggle ${(activeBeat.linked_location_ids || []).includes(l.id) ? "on" : ""}" data-link-kind="linked_location_ids" data-link-id="${l.id}">${escHtml(l.name)}</button>`).join("") || `<span style="color:var(--muted);font-size:11px;">No locations yet</span>`}
                </div>
              </div>
              <div>
                <label style="font-size:10.5px;color:var(--muted);font-family:var(--font-mono);display:block;margin-bottom:4px;">NPCS</label>
                <div class="chip-list">
                  ${p.npcs.map((n) => `<button class="chip-toggle ${(activeBeat.linked_npc_ids || []).includes(n.id) ? "on" : ""}" data-link-kind="linked_npc_ids" data-link-id="${n.id}">${escHtml(n.name)}</button>`).join("") || `<span style="color:var(--muted);font-size:11px;">No NPCs yet</span>`}
                </div>
              </div>
              <div>
                <label style="font-size:10.5px;color:var(--muted);font-family:var(--font-mono);display:block;margin-bottom:4px;">NET ARCHITECTURES &amp; ENCOUNTERS</label>
                <div class="chip-list">
                  ${p.net_architectures.map((n) => `<button class="chip-toggle ${(activeBeat.linked_net_ids || []).includes(n.id) ? "on" : ""}" data-link-kind="linked_net_ids" data-link-id="${n.id}">NET: ${escHtml(n.name)}</button>`).join("")}
                  ${p.encounters.map((e) => `<button class="chip-toggle ${(activeBeat.linked_encounter_ids || []).includes(e.id) ? "on" : ""}" data-link-kind="linked_encounter_ids" data-link-id="${e.id}">FNF: ${escHtml(e.name)}</button>`).join("")}
                </div>
              </div>
              <div>
                <label style="font-size:10.5px;color:var(--muted);font-family:var(--font-mono);display:block;margin-bottom:4px;">HANDOUTS &amp; CLOCKS</label>
                <div class="chip-list">
                  ${p.handouts.map((h) => `<button class="chip-toggle ${(activeBeat.linked_handout_ids || []).includes(h.id) ? "on" : ""}" data-link-kind="linked_handout_ids" data-link-id="${h.id}">PROP: ${escHtml(h.title.slice(0, 22))}</button>`).join("")}
                  ${p.clocks.map((c) => `<button class="chip-toggle ${(activeBeat.linked_clock_ids || []).includes(c.id) ? "on" : ""}" data-link-kind="linked_clock_ids" data-link-id="${c.id}">CLK: ${escHtml(c.name)}</button>`).join("")}
                </div>
              </div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;

  // Episode actions
  container.querySelector("#ms-open-flowchart")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("studio:navigate", { detail: "beatchart" }));
  });
  container.querySelector("#ms-add-episode")?.addEventListener("click", () => {
    const num = p.episodes.length + 1;
    const h = { id: uid("beat"), type: "hook", subtype: "Looming Threat", title: `Episode ${num} Hook`, duration_minutes: 30, x: 100, y: 200, summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [], linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [] };
    const c = { id: uid("beat"), type: "climax", subtype: "Final Battle", title: `Episode ${num} Climax`, duration_minutes: 45, x: 440, y: 200, summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [], linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [] };
    const r = { id: uid("beat"), type: "resolution", subtype: "Ending Cliffhanger", title: `Episode ${num} Resolution`, duration_minutes: 30, x: 780, y: 200, summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [], linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [] };
    const newEp = {
      id: uid("ep"), number: num, title: `Episode ${num}: New Gig`, subtitle: "",
      episode_type: "gig", status: "draft", synopsis: "", gm_prep_notes: "", opening_read_aloud: "",
      pay_tier: "typical", custom_pay_eb: 1000,
      beat_chart: {
        nodes: [h, c, r],
        edges: [
          { id: uid("edge"), source: h.id, target: c.id, label: "Escalate", style: "main" },
          { id: uid("edge"), source: c.id, target: r.id, label: "Aftermath", style: "main" },
        ],
        layout_direction: "LR",
      },
    };
    p.episodes.push(newEp);
    store.activeEpisodeId = newEp.id;
    store.selectedBeatId = h.id;
    store.markDirty(true);
    toast(`Added Episode ${num}!`, "ok");
  });

  container.querySelector("#ms-del-ep")?.addEventListener("click", () => {
    if (p.episodes.length <= 1) return;
    if (!confirm(`Delete ${ep.title}?`)) return;
    p.episodes = p.episodes.filter((e) => e.id !== ep.id);
    p.episodes.forEach((e, i) => (e.number = i + 1));
    store.activeEpisodeId = p.episodes[0].id;
    store.selectedBeatId = p.episodes[0].beat_chart.nodes[0]?.id || null;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-ms-ep]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.activeEpisodeId = btn.dataset.msEp;
      const targetEp = store.getActiveEpisode();
      store.selectedBeatId = targetEp?.beat_chart?.nodes?.[0]?.id || null;
      renderManuscriptView(container);
    });
  });

  container.querySelectorAll("[data-ep]").forEach((el) => {
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      ep[el.dataset.ep] = el.value;
      store.markDirty();
    });
  });

  container.querySelector("#ms-add-beat")?.addEventListener("click", () => {
    const last = beats[beats.length - 1];
    const nextType = !last ? "hook" : last.type === "development" ? "cliffhanger" : "development";
    const sub = srd.beat_types[nextType].subtypes[0].name;
    const nb = {
      id: uid("beat"), type: nextType, subtype: sub, title: "New Scene Beat",
      duration_minutes: 30, x: last ? last.x + 290 : 100, y: last ? last.y : 200,
      summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [],
      linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [],
    };
    ep.beat_chart.nodes.push(nb);
    if (last) ep.beat_chart.edges.push({ id: uid("edge"), source: last.id, target: nb.id, label: "", style: "main" });
    store.selectedBeatId = nb.id;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-ms-beat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedBeatId = btn.dataset.msBeat;
      renderManuscriptView(container);
    });
  });

  if (activeBeat) {
    container.querySelectorAll("[data-bt]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        activeBeat[el.dataset.bt] = el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-bt-num]").forEach((el) => {
      el.addEventListener("input", () => {
        activeBeat[el.dataset.btNum] = Math.max(5, parseInt(el.value, 10) || 30);
        store.markDirty();
      });
    });
    container.querySelector("#ms-beat-type")?.addEventListener("change", (e) => {
      activeBeat.type = e.target.value;
      activeBeat.subtype = srd.beat_types[activeBeat.type]?.subtypes?.[0]?.name || "";
      store.markDirty(true);
    });
    container.querySelector("#ms-clues")?.addEventListener("input", (e) => {
      activeBeat.clues = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
      store.markDirty();
    });
    container.querySelector("#ms-del-beat")?.addEventListener("click", () => {
      ep.beat_chart.nodes = ep.beat_chart.nodes.filter((b) => b.id !== activeBeat.id);
      ep.beat_chart.edges = ep.beat_chart.edges.filter((ed) => ed.source !== activeBeat.id && ed.target !== activeBeat.id);
      store.selectedBeatId = ep.beat_chart.nodes[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#ms-move-up")?.addEventListener("click", () => {
      const i = beats.findIndex((b) => b.id === activeBeat.id);
      if (i > 0) {
        [beats[i - 1], beats[i]] = [beats[i], beats[i - 1]];
        store.markDirty(true);
      }
    });
    container.querySelector("#ms-move-dn")?.addEventListener("click", () => {
      const i = beats.findIndex((b) => b.id === activeBeat.id);
      if (i >= 0 && i < beats.length - 1) {
        [beats[i + 1], beats[i]] = [beats[i], beats[i + 1]];
        store.markDirty(true);
      }
    });
    container.querySelector("#ms-add-chk")?.addEventListener("click", () => {
      activeBeat.skill_checks.push({ id: uid("chk"), skill: "Perception", dv: 13, context: "", success_text: "", failure_text: "" });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-sc]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const sc = activeBeat.skill_checks[parseInt(el.dataset.sc, 10)];
        sc[el.dataset.sck] = el.dataset.sck === "dv" ? parseInt(el.value, 10) : el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-sc-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBeat.skill_checks.splice(parseInt(btn.dataset.scDel, 10), 1);
        store.markDirty(true);
      });
    });
    container.querySelectorAll("[data-link-kind]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.linkKind;
        const id = btn.dataset.linkId;
        if (!activeBeat[k]) activeBeat[k] = [];
        if (activeBeat[k].includes(id)) activeBeat[k] = activeBeat[k].filter((x) => x !== id);
        else activeBeat[k].push(id);
        store.markDirty(true);
      });
    });
  }
}

// ============================================================================
// 10. REWARDS, LOOT, IP & AFTERMATH
// ============================================================================
export function renderRewardsView(container) {
  const p = store.project;
  if (!p) return;
  const r = p.rewards;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">10 // EUROBUCKS, SALVAGE &amp; PLAYSTYLE I.P.</div>
        <h1>Rewards, Loot &amp; Aftermath</h1>
        <div class="view-sub">Corebook Job Payout benchmarks (p. 381), Loot Ledger, Playstyle Improvement Points (p. 409–411), Reputation, and Sequel Hooks.</div>
      </div>
    </div>

    <div class="panel panel-accent">
      <div class="panel-title"><span>Contract Payout &amp; Improvement Points</span></div>
      <div class="grid-4">
        <div class="field">
          <label>Corebook Job Tier (p. 381)</label>
          <select id="rw-tier">
            ${["Easy (500eb)", "Typical (1,000eb)", "Dangerous (2,000eb)", "Custom"].map((t) => `<option ${r.job_tier === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Base Pay per Edgerunner (eb)</label><input type="number" step="50" data-rw-num="base_payout_per_pc" value="${r.base_payout_per_pc}" /></div>
        <div class="field"><label>Upfront Advance (eb)</label><input type="number" step="50" data-rw-num="advance_eb" value="${r.advance_eb}" /></div>
        <div class="field">
          <label>Recommended IP Range (10–80)</label>
          <div style="display:flex;gap:6px;">
            <input type="number" step="10" min="10" max="80" data-rw-num="recommended_ip_min" value="${r.recommended_ip_min}" />
            <input type="number" step="10" min="10" max="80" data-rw-num="recommended_ip_max" value="${r.recommended_ip_max}" />
          </div>
        </div>
      </div>
      <div class="grid-2">
        <div class="field"><label>Bonus Objectives &amp; Hazard Pay</label><textarea data-rw="bonus_payouts">${escHtml(r.bonus_payouts)}</textarea></div>
        <div class="field"><label>Fixer Cut / Payment Terms</label><textarea data-rw="fixer_cut_notes">${escHtml(r.fixer_cut_notes)}</textarea></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-title">
        <span>Loot, Gear, Cyberware Salvage &amp; Intel (${r.loot_items.length})</span>
        <button class="btn btn-cyan btn-sm" id="rw-add-loot">+ Add Loot Item</button>
      </div>
      ${r.loot_items.length === 0 ? `<p style="color:var(--muted);">No salvage items listed yet.</p>` : `
      <table class="data-table">
        <thead><tr><th>Item Name</th><th>Category</th><th>Price Category</th><th>Location / Holder</th><th>Notes</th><th></th></tr></thead>
        <tbody>
          ${r.loot_items.map((it, i) => `
            <tr>
              <td><input type="text" data-lt="${i}" data-ltk="name" value="${escHtml(it.name)}" /></td>
              <td>
                <select data-lt="${i}" data-ltk="category">
                  ${["Weapon", "Armor", "Cyberware", "Program / Cyberdeck", "Gear", "Contraband", "Data / Intel", "Vehicle"].map((c) => `<option ${it.category === c ? "selected" : ""}>${c}</option>`).join("")}
                </select>
              </td>
              <td>
                <select data-lt="${i}" data-ltk="price_category">
                  ${["Cheap (10eb)", "Everyday (20eb)", "Costly (50eb)", "Premium (100eb)", "Expensive (500eb)", "Very Expensive (1,000eb)", "Luxury (5,000eb)", "Super Luxury (10,000eb+)"].map((pc) => `<option ${it.price_category === pc ? "selected" : ""}>${pc}</option>`).join("")}
                </select>
              </td>
              <td><input type="text" data-lt="${i}" data-ltk="location_or_holder" value="${escHtml(it.location_or_holder)}" /></td>
              <td><input type="text" data-lt="${i}" data-ltk="notes" value="${escHtml(it.notes)}" /></td>
              <td><button class="btn btn-danger btn-sm" data-lt-del="${i}">✕</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table>`}
    </div>

    <div class="panel panel-cyan">
      <div class="panel-title"><span>Playstyle Improvement Point Benchmarks (Corebook p. 409)</span></div>
      <div class="grid-2">
        <div class="field"><label>Warrior Playstyle Milestone</label><input type="text" data-rw="ip_warrior_note" value="${escHtml(r.ip_warrior_note)}" placeholder="Standout combat / tactical exploit..." /></div>
        <div class="field"><label>Socializer Playstyle Milestone</label><input type="text" data-rw="ip_socializer_note" value="${escHtml(r.ip_socializer_note)}" placeholder="Crew teamwork / coordination highlight..." /></div>
        <div class="field"><label>Explorer Playstyle Milestone</label><input type="text" data-rw="ip_explorer_note" value="${escHtml(r.ip_explorer_note)}" placeholder="Key clue / hidden floor / secret uncovered..." /></div>
        <div class="field"><label>Roleplayer Playstyle Milestone</label><input type="text" data-rw="ip_roleplayer_note" value="${escHtml(r.ip_roleplayer_note)}" placeholder="In-character choice / moral dilemma..." /></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-title"><span>Reputation, Fallout &amp; The Infinite Game</span></div>
      <div class="grid-2">
        <div class="field"><label>Reputation Events (+/- Rep)</label><textarea data-rw="reputation_events">${escHtml(r.reputation_events)}</textarea></div>
        <div class="field"><label>Sequel Hooks ("The Infinite Game")</label><textarea data-rw="sequel_hooks">${escHtml(r.sequel_hooks)}</textarea></div>
        <div class="field"><label>Consequences on Success</label><textarea data-rw="consequences_success">${escHtml(r.consequences_success)}</textarea></div>
        <div class="field"><label>Consequences on Failure</label><textarea data-rw="consequences_failure">${escHtml(r.consequences_failure)}</textarea></div>
      </div>
    </div>
  `;

  container.querySelector("#rw-tier")?.addEventListener("change", (e) => {
    r.job_tier = e.target.value;
    if (r.job_tier.includes("500")) r.base_payout_per_pc = 500;
    else if (r.job_tier.includes("1,000")) r.base_payout_per_pc = 1000;
    else if (r.job_tier.includes("2,000")) r.base_payout_per_pc = 2000;
    store.markDirty(true);
  });
  container.querySelectorAll("[data-rw]").forEach((el) => {
    el.addEventListener("input", () => {
      r[el.dataset.rw] = el.value;
      store.markDirty();
    });
  });
  container.querySelectorAll("[data-rw-num]").forEach((el) => {
    el.addEventListener("input", () => {
      r[el.dataset.rwNum] = parseInt(el.value, 10) || 0;
      store.markDirty();
    });
  });
  container.querySelector("#rw-add-loot")?.addEventListener("click", () => {
    r.loot_items.push({ id: uid("loot"), name: "New Salvage Item", category: "Gear", price_category: "Expensive (500eb)", location_or_holder: "", notes: "" });
    store.markDirty(true);
  });
  container.querySelectorAll("[data-lt]").forEach((el) => {
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      r.loot_items[parseInt(el.dataset.lt, 10)][el.dataset.ltk] = el.value;
      store.markDirty();
    });
  });
  container.querySelectorAll("[data-lt-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      r.loot_items.splice(parseInt(btn.dataset.ltDel, 10), 1);
      store.markDirty(true);
    });
  });
}
