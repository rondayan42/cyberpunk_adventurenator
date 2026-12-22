// World & Mechanics Editors: Locations & Maps, Cast & NPC Statblocks, Combat Encounters, NET Architectures, Screamsheets & Handouts

import { api } from "./api.js";
import { HERO_ART, PORTRAIT_GALLERY, getDefaultPortrait } from "./art_catalog.js";
import { calcCorebookHP, escHtml, store, toast, uid } from "./state.js";

// ============================================================================
// 05. LOCATIONS & TACTICAL MAPS
// ============================================================================
export function renderLocationsView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  const loc = p.locations.find((l) => l.id === store.selectedLocationId) || p.locations[0] || null;
  if (loc) store.selectedLocationId = loc.id;

  const zoneObj = loc ? srd.night_city_zones.find((z) => z.zone === loc.zone_type) : null;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">05 // NIGHT CITY ATLAS &amp; BATTLEMAPS</div>
        <h1>Locations &amp; Tactical Sites</h1>
        <div class="view-sub">Map every Meet, Mission Site, Safehouse, and Combat Zone with Threat Ratings, Police Response times, Cover HP, and Map images.</div>
      </div>
      <button class="btn btn-primary btn-sm" id="loc-add">+ Add Location</button>
    </div>

    <div class="split-layout">
      <div class="list-rail">
        <strong style="font-size:12px;display:block;margin-bottom:8px;">LOCATIONS (${p.locations.length})</strong>
        ${p.locations.map((l) => `
          <button class="list-item ${loc?.id === l.id ? "active" : ""}" data-loc-sel="${l.id}">
            <div class="li-title">${escHtml(l.name)}</div>
            <div class="li-meta">${escHtml(l.threat_rating)} · ${escHtml(l.district)}</div>
          </button>
        `).join("")}
      </div>

      <div>
        ${!loc ? `<div class="panel"><p style="color:var(--muted);">Add your first Night City location.</p></div>` : `
          <div class="panel panel-accent">
            <div class="panel-title">
              <span>${escHtml(loc.name)}</span>
              <button class="btn btn-danger btn-sm" id="loc-del">Delete Location</button>
            </div>
            <div class="grid-3">
              <div class="field"><label>Location Name</label><input type="text" data-loc="name" value="${escHtml(loc.name)}" /></div>
              <div class="field"><label>Zone Type (Corebook p. 295)</label>
                <select id="loc-zone">
                  ${srd.night_city_zones.map((z) => `<option value="${escHtml(z.zone)}" ${loc.zone_type === z.zone ? "selected" : ""}>${escHtml(z.zone)}</option>`).join("")}
                  <option value="Custom" ${!zoneObj ? "selected" : ""}>Custom</option>
                </select>
              </div>
              <div class="field"><label>District</label>
                <input type="text" list="loc-dist-list" data-loc="district" value="${escHtml(loc.district)}" />
                <datalist id="loc-dist-list">${(zoneObj?.districts || []).map((d) => `<option value="${escHtml(d)}">`).join("")}</datalist>
              </div>
            </div>
            <div class="grid-3">
              <div class="field"><label>Threat Rating (p. 297)</label>
                <select data-loc="threat_rating">
                  ${["Executive", "Corporate", "Moderate", "Combat", "Outskirts"].map((t) => `<option ${loc.threat_rating === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Role in Adventure</label><input type="text" data-loc="location_role" value="${escHtml(loc.location_role)}" placeholder="Hub, Meet, Mission Site..." /></div>
              <div class="field"><label>Law / Corp Response Time</label><input type="text" data-loc="response_time" value="${escHtml(loc.response_time)}" /></div>
            </div>
            <div class="field"><label>Read-Aloud Arrival Description</label><textarea class="read-aloud-input" data-loc="read_aloud">${escHtml(loc.read_aloud)}</textarea></div>
            <div class="grid-2">
              <div class="field"><label>Overview &amp; Layout</label><textarea data-loc="description">${escHtml(loc.description)}</textarea></div>
              <div class="field"><label>Security &amp; Patrols</label><textarea data-loc="security_details">${escHtml(loc.security_details)}</textarea></div>
            </div>
            <div class="grid-2">
              <div class="field"><label>Entry / Exit Points &amp; Exfil Routes</label><textarea data-loc="entry_exit_points">${escHtml(loc.entry_exit_points)}</textarea></div>
              <div class="field"><label>GM Secrets / Hidden Details</label><textarea data-loc="gm_secrets">${escHtml(loc.gm_secrets)}</textarea></div>
            </div>

            <div class="field">
              <label>Tactical Floorplan / Battlemap Image (Embedded in PDF)</label>
              <div style="display:flex;gap:8px;align-items:center;">
                <input type="file" id="loc-map-upload" accept="image/*" style="padding:4px;" />
                ${loc.map_image ? `<button class="btn btn-danger btn-sm" id="loc-map-clear">Remove Map</button>` : ""}
              </div>
              ${loc.map_image ? `<img src="${escHtml(loc.map_image)}" style="max-height:200px;margin-top:8px;border:1px solid var(--red);" />` : ""}
            </div>

            <div class="panel-title" style="margin-top:12px;">
              <span>Key Rooms, Zones &amp; Cover HP (${(loc.areas || []).length})</span>
              <button class="btn btn-cyan btn-sm" id="loc-add-area">+ Add Area / Room</button>
            </div>
            ${(loc.areas || []).map((a, i) => `
              <div style="display:grid;grid-template-columns:180px 1fr 1fr auto;gap:6px;margin-bottom:6px;">
                <input type="text" data-ar="${i}" data-ark="name" value="${escHtml(a.name)}" placeholder="Room / Zone" />
                <input type="text" data-ar="${i}" data-ark="description" value="${escHtml(a.description)}" placeholder="Description..." />
                <input type="text" data-ar="${i}" data-ark="tactical_notes" value="${escHtml(a.tactical_notes)}" placeholder="Cover HP (e.g. 25 HP Concrete), traps..." />
                <button class="btn btn-danger btn-sm" data-ar-del="${i}">✕</button>
              </div>
            `).join("")}
          </div>
        `}
      </div>
    </div>
  `;

  container.querySelector("#loc-add")?.addEventListener("click", () => {
    const nl = {
      id: uid("loc"), name: "New Night City Site", zone_type: p.primary_zone, district: p.primary_district,
      threat_rating: "Moderate", location_role: "Mission Site", read_aloud: "", description: "", security_details: "",
      response_time: "1d10 rounds", entry_exit_points: "", areas: [], linked_net_ids: [], map_image: "", gm_secrets: "",
    };
    p.locations.push(nl);
    store.selectedLocationId = nl.id;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-loc-sel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedLocationId = btn.dataset.locSel;
      renderLocationsView(container);
    });
  });

  if (loc) {
    container.querySelectorAll("[data-loc]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        loc[el.dataset.loc] = el.value;
        store.markDirty();
      });
    });
    container.querySelector("#loc-zone")?.addEventListener("change", (e) => {
      loc.zone_type = e.target.value;
      const z = srd.night_city_zones.find((x) => x.zone === loc.zone_type);
      if (z) loc.threat_rating = z.threat;
      store.markDirty(true);
    });
    container.querySelector("#loc-del")?.addEventListener("click", () => {
      p.locations = p.locations.filter((l) => l.id !== loc.id);
      store.selectedLocationId = p.locations[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#loc-add-area")?.addEventListener("click", () => {
      loc.areas.push({ id: uid("area"), name: "New Room", description: "", tactical_notes: "" });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-ar]").forEach((el) => {
      el.addEventListener("input", () => {
        loc.areas[parseInt(el.dataset.ar, 10)][el.dataset.ark] = el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-ar-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        loc.areas.splice(parseInt(btn.dataset.arDel, 10), 1);
        store.markDirty(true);
      });
    });
    container.querySelector("#loc-map-upload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const res = await api.uploadAsset(file);
        loc.map_image = res.url;
        store.markDirty(true);
        toast("Location map uploaded!", "ok");
      } catch (err) {
        toast(`Upload failed: ${err.message}`, "err");
      }
    });
    container.querySelector("#loc-map-clear")?.addEventListener("click", () => {
      loc.map_image = "";
      store.markDirty(true);
    });
  }
}

// ============================================================================
// 06. CAST & NPC STATBLOCK FORGE (Corebook Full + 3-Goon Method + Presets)
// ============================================================================
export function renderNpcsView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  const npc = p.npcs.find((n) => n.id === store.selectedNpcId) || p.npcs[0] || null;
  if (npc) store.selectedNpcId = npc.id;

  const statKeys = ["INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"];

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">06 // DRAMATIS PERSONAE &amp; STATBLOCK FORGE</div>
        <h1>Cast &amp; Opposition</h1>
        <div class="view-sub">Build Corebook / Danger Gal Dossier full statblocks, JonJonTheWise 3-Goon fast blocks, or narrative contacts with 1-click official presets.</div>
      </div>
      <div class="btn-row">
        <select id="npc-preset-sel" style="width:220px;">
          <option value="">+ Spawn Corebook Preset...</option>
          ${srd.npc_presets.map((pr) => `<option value="${pr.preset_id}">[${pr.tier}] ${escHtml(pr.name)}</option>`).join("")}
        </select>
        <button class="btn btn-primary btn-sm" id="npc-add-blank">+ Blank NPC</button>
      </div>
    </div>

    <div class="split-layout">
      <div class="list-rail">
        <strong style="font-size:12px;display:block;margin-bottom:8px;">CAST (${p.npcs.length})</strong>
        ${p.npcs.map((n) => {
          const av = n.portrait_image || getDefaultPortrait(n.role, n.tier);
          const avCls = ["Contact / Ally", "Fixer / Client"].includes(n.tier) ? "avatar-ally" : "";
          return `
          <button class="list-item ${npc?.id === n.id ? "active" : ""}" style="display:flex;align-items:center;gap:9px;" data-npc-sel="${n.id}">
            <img class="avatar-sm ${avCls}" style="${avCls ? "" : "border-color:var(--red);"}" src="${escHtml(av)}" alt="" />
            <div style="min-width:0;flex:1;">
              <div class="li-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(n.name)}</div>
              <div class="li-meta">${escHtml(n.tier)} · ${n.statblock_mode === "three_goon" ? `CN +${n.combat_number}` : `HP ${n.hp}`} · SP ${n.body_sp}</div>
            </div>
          </button>`;
        }).join("")}
      </div>

      <div>
        ${!npc ? `<div class="panel"><p style="color:var(--muted);">Spawn a Corebook Mook/Boss preset or create a custom NPC.</p></div>` : `
          <div class="panel panel-accent">
            <div class="panel-title">
              <div style="display:flex;align-items:center;gap:12px;">
                <img class="avatar-lg ${["Contact / Ally", "Fixer / Client"].includes(npc.tier) ? "avatar-ally" : ""}" src="${escHtml(npc.portrait_image || getDefaultPortrait(npc.role, npc.tier))}" alt="${escHtml(npc.name)}" />
                <div>
                  <div style="font-size:16px;font-weight:900;">${escHtml(npc.name)} <span class="badge badge-red">${escHtml(npc.tier)}</span></div>
                  <div style="font-family:var(--font-mono);font-size:11px;color:var(--muted);margin-top:3px;">${escHtml(npc.role || "Edgerunner")}${npc.faction_name ? ` · ${escHtml(npc.faction_name)}` : ""}</div>
                </div>
              </div>
              <div class="btn-row">
                <button class="btn btn-cyan btn-sm" id="npc-calc-hp" title="Corebook Formula: 10 + 5 * ceil((BODY+WILL)/2)">Auto-Calc HP</button>
                <button class="btn btn-danger btn-sm" id="npc-del">Delete NPC</button>
              </div>
            </div>

            <div class="grid-2" style="margin-bottom:10px;align-items:end;">
              <div class="field" style="margin:0;">
                <label>Archetype Portrait Gallery (1-Click — Syncs with Firefight &amp; PDF)</label>
                <div class="art-gallery-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
                  ${PORTRAIT_GALLERY.map((art) => `
                    <button type="button" class="art-pick-card ${npc.portrait_image === art.url ? "active" : ""}" data-npc-pick-art="${escHtml(art.url)}">
                      <img src="${escHtml(art.url)}" alt="${escHtml(art.label)}" style="height:56px;" />
                      <span>${escHtml(art.label)}</span>
                    </button>`).join("")}
                </div>
              </div>
              <div class="field" style="margin:0;">
                <label>Or Upload Custom Character Portrait</label>
                <div style="display:flex;gap:6px;align-items:center;">
                  <input type="file" id="npc-portrait-upload" accept="image/*" style="padding:4px;" />
                  ${npc.portrait_image ? `<button class="btn btn-ghost btn-sm" id="npc-portrait-clear">Auto</button>` : ""}
                </div>
              </div>
            </div>

            <div class="grid-4">
              <div class="field"><label>Name</label><input type="text" data-npc="name" value="${escHtml(npc.name)}" /></div>
              <div class="field"><label>Handle / Alias</label><input type="text" data-npc="handle" value="${escHtml(npc.handle)}" /></div>
              <div class="field"><label>Threat Tier</label>
                <select data-npc="tier">
                  ${["Mook", "Lieutenant", "Mini-Boss", "Boss", "Contact / Ally", "Fixer / Client", "Civilian"].map((t) => `<option ${npc.tier === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Statblock Style</label>
                <select id="npc-mode">
                  <option value="full" ${npc.statblock_mode === "full" ? "selected" : ""}>Full Corebook / Danger Gal</option>
                  <option value="three_goon" ${npc.statblock_mode === "three_goon" ? "selected" : ""}>3-Goon Method (Combat Number)</option>
                  <option value="narrative" ${npc.statblock_mode === "narrative" ? "selected" : ""}>Narrative / Non-Combat Contact</option>
                </select>
              </div>
            </div>

            <div class="grid-3">
              <div class="field"><label>Role</label><input type="text" data-npc="role" value="${escHtml(npc.role)}" /></div>
              <div class="field"><label>Role Ability Rank</label><input type="number" min="0" max="10" data-npc-num="role_rank" value="${npc.role_rank}" /></div>
              <div class="field"><label>Faction / Affiliation</label><input type="text" data-npc="faction_name" value="${escHtml(npc.faction_name)}" /></div>
            </div>

            ${npc.statblock_mode === "three_goon" ? `
              <div class="panel" style="background:var(--red-dim);border-color:var(--red);padding:10px;margin-bottom:12px;">
                <div class="grid-4">
                  <div class="field" style="margin:0;"><label>Combat Number (CN)</label><input type="number" data-npc-num="combat_number" value="${npc.combat_number}" /></div>
                  <div class="field" style="margin:0;"><label>Hit Points (HP)</label><input type="number" data-npc-num="hp" value="${npc.hp}" /></div>
                  <div class="field" style="margin:0;"><label>Head / Body SP</label>
                    <div style="display:flex;gap:4px;">
                      <input type="number" data-npc-num="head_sp" value="${npc.head_sp}" />
                      <input type="number" data-npc-num="body_sp" value="${npc.body_sp}" />
                    </div>
                  </div>
                  <div class="field" style="margin:0;"><label>Armor Name</label><input type="text" data-npc="armor_name" value="${escHtml(npc.armor_name)}" /></div>
                </div>
              </div>
            ` : `
              ${npc.statblock_mode === "full" ? `
              <div class="stat-row-10">
                ${statKeys.map((k) => `
                  <div class="stat-box">
                    <label>${k}</label>
                    <input type="number" min="0" max="16" data-stat="${k}" value="${npc.stats[k] ?? 0}" />
                  </div>
                `).join("")}
              </div>` : ""}
              <div class="grid-4" style="grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:10px;">
                <div class="field" style="margin:0;"><label>HP</label><input type="number" data-npc-num="hp" value="${npc.hp}" /></div>
                <div class="field" style="margin:0;"><label>Seriously Wounded</label><input type="number" data-npc-num="seriously_wounded" value="${npc.seriously_wounded}" /></div>
                <div class="field" style="margin:0;"><label>Death Save</label><input type="number" data-npc-num="death_save" value="${npc.death_save}" /></div>
                <div class="field" style="margin:0;"><label>Head SP</label><input type="number" data-npc-num="head_sp" value="${npc.head_sp}" /></div>
                <div class="field" style="margin:0;"><label>Body SP</label><input type="number" data-npc-num="body_sp" value="${npc.body_sp}" /></div>
                <div class="field" style="margin:0;"><label>Armor</label><input type="text" data-npc="armor_name" value="${escHtml(npc.armor_name)}" /></div>
              </div>
            `}

            <!-- WEAPONS -->
            <div class="panel-title">
              <span>Weapons (${(npc.weapons || []).length})</span>
              <button class="btn btn-cyan btn-sm" id="npc-add-wpn">+ Add Weapon</button>
            </div>
            ${(npc.weapons || []).map((w, i) => `
              <div style="display:grid;grid-template-columns:1.4fr 76px 60px 70px 96px 1fr auto;gap:6px;margin-bottom:6px;">
                <input type="text" data-w="${i}" data-wk="name" value="${escHtml(w.name)}" placeholder="Weapon" />
                <input type="text" data-w="${i}" data-wk="damage" value="${escHtml(w.damage)}" placeholder="4d6" />
                <input type="number" data-w="${i}" data-wk="rof" value="${w.rof}" title="ROF" />
                <input type="text" data-w="${i}" data-wk="ammo" value="${escHtml(w.ammo)}" placeholder="Ammo" />
                <select data-w="${i}" data-wk="quality">
                  ${["Poor", "Standard", "Excellent"].map((q) => `<option ${w.quality === q ? "selected" : ""}>${q}</option>`).join("")}
                </select>
                <input type="text" data-w="${i}" data-wk="notes" value="${escHtml(w.notes)}" placeholder="Notes..." />
                <button class="btn btn-danger btn-sm" data-w-del="${i}">✕</button>
              </div>
            `).join("")}

            <div class="field" style="margin-top:8px;"><label>Pre-Calculated Skill Bases (STAT + Skill)</label><textarea style="min-height:58px;" data-npc="skill_bases">${escHtml(npc.skill_bases)}</textarea></div>
            <div class="grid-2">
              <div class="field"><label>Cyberware &amp; Special Equipment</label><textarea style="min-height:58px;" data-npc="cyberware_gear">${escHtml(npc.cyberware_gear)}</textarea></div>
              <div class="field"><label>Cyberdeck Programs (If Netrunner)</label><textarea style="min-height:58px;" data-npc="cyberdeck_programs">${escHtml(npc.cyberdeck_programs)}</textarea></div>
            </div>

            <div class="panel-title" style="margin-top:10px;"><span>Three-Dimensional Character ("Play Your Enemies Smarter" — p. 392)</span></div>
            <div class="grid-2">
              <div class="field"><label>Appearance &amp; Style</label><textarea style="min-height:56px;" data-npc="appearance">${escHtml(npc.appearance)}</textarea></div>
              <div class="field"><label>Motivation &amp; Goals</label><textarea style="min-height:56px;" data-npc="motivation">${escHtml(npc.motivation)}</textarea></div>
              <div class="field"><label>Fears, Weaknesses &amp; Leverage</label><textarea style="min-height:56px;" data-npc="fears_weaknesses">${escHtml(npc.fears_weaknesses)}</textarea></div>
              <div class="field"><label>Combat Tactics &amp; Retreat</label><textarea style="min-height:56px;" data-npc="tactics">${escHtml(npc.tactics)}</textarea></div>
              <div class="field"><label>Signature Quote</label><input type="text" data-npc="quotes" value="${escHtml(npc.quotes)}" /></div>
              <div class="field"><label>Loot / Salvage Carried</label><input type="text" data-npc="loot" value="${escHtml(npc.loot)}" /></div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;

  container.querySelector("#npc-preset-sel")?.addEventListener("change", (e) => {
    const pid = e.target.value;
    if (!pid) return;
    const pr = srd.npc_presets.find((x) => x.preset_id === pid);
    if (!pr) return;
    const clone = JSON.parse(JSON.stringify(pr));
    delete clone.preset_id;
    clone.id = uid("npc");
    clone.handle = "";
    clone.faction_name = "";
    clone.statblock_mode = "full";
    clone.appearance = ""; clone.personality = ""; clone.motivation = ""; clone.fears_weaknesses = ""; clone.secrets = ""; clone.tactics = ""; clone.quotes = ""; clone.loot = ""; clone.portrait_image = "";
    p.npcs.push(clone);
    store.selectedNpcId = clone.id;
    store.markDirty(true);
    toast(`Spawned official Corebook ${pr.name} statblock!`, "ok");
  });

  container.querySelector("#npc-add-blank")?.addEventListener("click", () => {
    const n = {
      id: uid("npc"), name: "New Edgerunner / NPC", handle: "", tier: "Mook", role: "Solo", role_rank: 0,
      faction_name: "", statblock_mode: "full", combat_number: 10,
      stats: { INT: 5, REF: 6, DEX: 5, TECH: 4, COOL: 5, WILL: 5, LUCK: 0, MOVE: 5, BODY: 5, EMP: 4 },
      hp: 35, seriously_wounded: 18, death_save: 5, armor_name: "Light Armorjack", head_sp: 11, body_sp: 11,
      weapons: [{ name: "Very Heavy Pistol", damage: "4d6", rof: 1, ammo: "8", quality: "Standard", notes: "" }],
      skill_bases: "Athletics 10, Brawling 10, Evasion 10, Handgun 12, Perception 9", cyberware_gear: "Agent",
      cyberdeck_programs: "", appearance: "", personality: "", motivation: "", fears_weaknesses: "", secrets: "", tactics: "", quotes: "", loot: "", portrait_image: "",
    };
    p.npcs.push(n);
    store.selectedNpcId = n.id;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-npc-sel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedNpcId = btn.dataset.npcSel;
      renderNpcsView(container);
    });
  });

  if (npc) {
    container.querySelectorAll("[data-npc]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        npc[el.dataset.npc] = el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-npc-num]").forEach((el) => {
      el.addEventListener("input", () => {
        npc[el.dataset.npcNum] = parseInt(el.value, 10) || 0;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-stat]").forEach((el) => {
      el.addEventListener("input", () => {
        npc.stats[el.dataset.stat] = parseInt(el.value, 10) || 0;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-npc-pick-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        npc.portrait_image = btn.dataset.npcPickArt;
        store.markDirty(true);
      });
    });
    container.querySelector("#npc-portrait-upload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const res = await api.uploadAsset(file);
        npc.portrait_image = res.url;
        store.markDirty(true);
        toast("NPC portrait uploaded!", "ok");
      } catch (err) {
        toast(`Upload failed: ${err.message}`, "err");
      }
    });
    container.querySelector("#npc-portrait-clear")?.addEventListener("click", () => {
      npc.portrait_image = "";
      store.markDirty(true);
    });
    container.querySelector("#npc-mode")?.addEventListener("change", (e) => {
      npc.statblock_mode = e.target.value;
      store.markDirty(true);
    });
    container.querySelector("#npc-calc-hp")?.addEventListener("click", () => {
      const { hp, sw, ds } = calcCorebookHP(npc.stats.BODY, npc.stats.WILL);
      npc.hp = hp; npc.seriously_wounded = sw; npc.death_save = ds;
      store.markDirty(true);
      toast(`Auto-calculated Corebook HP: ${hp} (SW ${sw}, Death Save ${ds})`, "ok");
    });
    container.querySelector("#npc-del")?.addEventListener("click", () => {
      p.npcs = p.npcs.filter((n) => n.id !== npc.id);
      store.selectedNpcId = p.npcs[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#npc-add-wpn")?.addEventListener("click", () => {
      npc.weapons.push({ name: "Heavy Pistol", damage: "3d6", rof: 2, ammo: "8", quality: "Standard", notes: "" });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-w]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const w = npc.weapons[parseInt(el.dataset.w, 10)];
        w[el.dataset.wk] = el.dataset.wk === "rof" ? (parseInt(el.value, 10) || 1) : el.value;
        store.markDirty();
      });
    });
    container.querySelectorAll("[data-w-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        npc.weapons.splice(parseInt(btn.dataset.wDel, 10), 1);
        store.markDirty(true);
      });
    });
  }
}

// ============================================================================
// 07. COMBAT ENCOUNTERS & BALANCE CALCULATOR
// ============================================================================
function calcEncounterRating(enc, partySize) {
  const weights = { Mook: 1, Lieutenant: 2, "Mini-Boss": 3, Boss: 4 };
  const power = (enc.units || []).reduce((acc, u) => acc + (weights[u.tier] || 1) * (u.quantity || 1), 0);
  const ratio = power / Math.max(1, partySize || 4);
  if (power === 0) return { power, ratio: 0, label: "Empty", cls: "badge-mono" };
  if (ratio <= 0.75) return { power, ratio, label: "Skirmish / Easy", cls: "badge-green" };
  if (ratio <= 1.25) return { power, ratio, label: "Balanced (Standard)", cls: "badge-cyan" };
  if (ratio <= 1.75) return { power, ratio, label: "Dangerous / Climactic", cls: "badge-amber" };
  return { power, ratio, label: "Deadly / Overwhelming", cls: "badge-red" };
}

export function renderEncountersView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  const enc = p.encounters.find((e) => e.id === store.selectedEncounterId) || p.encounters[0] || null;
  if (enc) store.selectedEncounterId = enc.id;
  const bal = enc ? calcEncounterRating(enc, p.party_size) : null;

  container.innerHTML = `
    <div class="hero-banner" style="background-image:url('${HERO_ART.firefight}');">
      <div class="hero-banner-inner">
        <div>
          <div class="kicker">07 // FRIDAY NIGHT FIREFIGHT &amp; STREET TABLES</div>
          <h1>Combat Encounters</h1>
          <div class="view-sub" style="color:var(--ink-soft);">Automatic Corebook Balance Math (1 Mook = 1 PC · 1 Lt = 2 PCs · 1 Mini-Boss = 3 PCs · 1 Boss = 4 PCs) for your ${p.party_size}-PC Crew.</div>
        </div>
        <button class="btn btn-primary btn-sm" id="enc-add">+ New Encounter</button>
      </div>
    </div>

    <div class="split-layout">
      <div class="list-rail">
        <strong style="font-size:12px;display:block;margin-bottom:8px;">ENCOUNTERS (${p.encounters.length})</strong>
        ${p.encounters.map((e) => {
          const b = calcEncounterRating(e, p.party_size);
          return `
            <button class="list-item ${enc?.id === e.id ? "active" : ""}" data-enc-sel="${e.id}">
              <div class="li-title">${escHtml(e.name)}</div>
              <div class="li-meta">${escHtml(e.encounter_type)} · ${b.label} (${b.power} vs ${p.party_size})</div>
            </button>
          `;
        }).join("")}
      </div>

      <div>
        ${!enc ? `<div class="panel"><p style="color:var(--muted);">Create a tactical encounter to balance forces and note terrain, morale, and non-combat bypasses.</p></div>` : `
          <div class="panel panel-accent">
            <div class="panel-title">
              <span>${escHtml(enc.name)} <span class="badge ${bal.cls}">${bal.label} (${bal.power} Enemy Pts vs ${p.party_size} PCs)</span></span>
              <button class="btn btn-danger btn-sm" id="enc-del">Delete</button>
            </div>
            <div class="grid-3">
              <div class="field"><label>Encounter Name</label><input type="text" data-enc="name" value="${escHtml(enc.name)}" /></div>
              <div class="field"><label>Type</label>
                <select data-enc="encounter_type">
                  ${["Ambush", "Battle", "Skirmish", "Chase / Dogfight", "Boss Fight", "Social / Standoff", "Hazard / Trap"].map((t) => `<option ${enc.encounter_type === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Location</label>
                <select data-enc="location_id">
                  <option value="">(Unlinked)</option>
                  ${p.locations.map((l) => `<option value="${l.id}" ${enc.location_id === l.id ? "selected" : ""}>${escHtml(l.name)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="panel-title" style="margin-top:8px;">
              <span>Opposition Forces</span>
              <div class="btn-row">
                <select id="enc-add-from-cast" style="width:200px;">
                  <option value="">+ Add From Cast...</option>
                  ${p.npcs.map((n) => `<option value="${n.id}">${escHtml(n.name)} (${n.tier})</option>`).join("")}
                </select>
                <button class="btn btn-cyan btn-sm" id="enc-add-unit">+ Custom Unit</button>
              </div>
            </div>

            ${(enc.units || []).map((u, i) => `
              <div style="display:grid;grid-template-columns:1.4fr 120px 70px 1fr auto;gap:6px;margin-bottom:6px;">
                <input type="text" data-u="${i}" data-uk="name" value="${escHtml(u.name)}" />
                <select data-u="${i}" data-uk="tier">
                  ${["Mook", "Lieutenant", "Mini-Boss", "Boss"].map((t) => `<option ${u.tier === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
                <input type="number" min="1" data-u="${i}" data-uk="quantity" value="${u.quantity}" />
                <input type="text" data-u="${i}" data-uk="role_in_fight" value="${escHtml(u.role_in_fight)}" placeholder="Flanker, Sniper, Overwatch..." />
                <button class="btn btn-danger btn-sm" data-u-del="${i}">✕</button>
              </div>
            `).join("")}

            <div class="grid-2" style="margin-top:10px;">
              <div class="field"><label>Trigger Condition</label><textarea data-enc="trigger">${escHtml(enc.trigger)}</textarea></div>
              <div class="field"><label>Terrain, Cover &amp; Environmental Tactics</label><textarea data-enc="environment_tactics">${escHtml(enc.environment_tactics)}</textarea></div>
              <div class="field"><label>Reinforcements &amp; Escalation</label><textarea data-enc="reinforcements">${escHtml(enc.reinforcements)}</textarea></div>
              <div class="field"><label>Morale, Retreat &amp; Non-Combat Bypass</label><textarea data-enc="non_combat_resolution">${escHtml(enc.non_combat_resolution)}</textarea></div>
            </div>
          </div>
        `}

        <!-- REGIONAL RANDOM ENCOUNTER TABLE -->
        <div class="panel panel-cyan">
          <div class="panel-title">
            <span>Regional Street Random Encounter Table (${p.random_encounters.length})</span>
            <div class="btn-row">
              <button class="btn btn-ghost btn-sm" id="re-seed-core">+ Seed from Corebook Table</button>
              <button class="btn btn-cyan btn-sm" id="re-add">+ Add Row</button>
            </div>
          </div>
          ${p.random_encounters.length === 0 ? `<p style="color:var(--muted);">Useful for sandboxes, travel, or keeping the action from dragging (Corebook p. 417).</p>` : `
            <table class="data-table">
              <thead><tr><th style="width:76px;">Roll</th><th style="width:105px;">Time</th><th>Title</th><th>Description &amp; Stat Ref</th><th></th></tr></thead>
              <tbody>
                ${p.random_encounters.map((re, i) => `
                  <tr>
                    <td><input type="text" data-re="${i}" data-rek="roll_range" value="${escHtml(re.roll_range)}" /></td>
                    <td>
                      <select data-re="${i}" data-rek="time_of_day">
                        ${["Any", "Daytime", "Evening", "Midnight"].map((t) => `<option ${re.time_of_day === t ? "selected" : ""}>${t}</option>`).join("")}
                      </select>
                    </td>
                    <td><input type="text" data-re="${i}" data-rek="title" value="${escHtml(re.title)}" /></td>
                    <td>
                      <input type="text" data-re="${i}" data-rek="description" value="${escHtml(re.description)}" style="margin-bottom:4px;" />
                      <input type="text" data-re="${i}" data-rek="stat_reference" value="${escHtml(re.stat_reference)}" placeholder="Corebook stat ref..." style="font-size:11px;" />
                    </td>
                    <td><button class="btn btn-danger btn-sm" data-re-del="${i}">✕</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          `}
        </div>
      </div>
    </div>
  `;

  container.querySelector("#enc-add")?.addEventListener("click", () => {
    const ne = {
      id: uid("enc"), name: "New Firefight", location_id: p.locations[0]?.id || null,
      encounter_type: "Battle", trigger: "", environment_tactics: "", reinforcements: "", retreat_morale: "", non_combat_resolution: "",
      units: [{ id: uid("unit"), npc_id: null, name: "Boosterganger", tier: "Mook", quantity: p.party_size, role_in_fight: "Frontline", notes: "" }],
    };
    p.encounters.push(ne);
    store.selectedEncounterId = ne.id;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-enc-sel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedEncounterId = btn.dataset.encSel;
      renderEncountersView(container);
    });
  });

  if (enc) {
    container.querySelectorAll("[data-enc]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        enc[el.dataset.enc] = el.value || null;
        store.markDirty();
      });
    });
    container.querySelector("#enc-del")?.addEventListener("click", () => {
      p.encounters = p.encounters.filter((e) => e.id !== enc.id);
      store.selectedEncounterId = p.encounters[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#enc-add-from-cast")?.addEventListener("change", (e) => {
      const n = p.npcs.find((x) => x.id === e.target.value);
      if (!n) return;
      const tier = ["Mook", "Lieutenant", "Mini-Boss", "Boss"].includes(n.tier) ? n.tier : "Mook";
      enc.units.push({ id: uid("unit"), npc_id: n.id, name: n.name, tier, quantity: tier === "Mook" ? 2 : 1, role_in_fight: "", notes: "" });
      store.markDirty(true);
    });
    container.querySelector("#enc-add-unit")?.addEventListener("click", () => {
      enc.units.push({ id: uid("unit"), npc_id: null, name: "Security Operative", tier: "Mook", quantity: 2, role_in_fight: "", notes: "" });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-u]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const u = enc.units[parseInt(el.dataset.u, 10)];
        u[el.dataset.uk] = el.dataset.uk === "quantity" ? Math.max(1, parseInt(el.value, 10) || 1) : el.value;
        store.markDirty(true);
      });
    });
    container.querySelectorAll("[data-u-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        enc.units.splice(parseInt(btn.dataset.uDel, 10), 1);
        store.markDirty(true);
      });
    });
  }

  container.querySelector("#re-add")?.addEventListener("click", () => {
    const n = p.random_encounters.length + 1;
    p.random_encounters.push({ id: uid("re"), roll_range: `${n}`, title: "Street Incident", time_of_day: "Evening", threat_rating: "Moderate", description: "", stat_reference: "" });
    store.markDirty(true);
  });
  container.querySelector("#re-seed-core")?.addEventListener("click", () => {
    const samples = srd.street_encounters.Evening.slice(0, 3);
    samples.forEach((txt, idx) => {
      p.random_encounters.push({
        id: uid("re"), roll_range: `${idx * 2 + 1}-${idx * 2 + 2}`, title: txt.split(":")[0].slice(0, 32),
        time_of_day: "Evening", threat_rating: "Moderate", description: txt, stat_reference: "Corebook p. 419-424",
      });
    });
    store.markDirty(true);
    toast("Added 3 Night City street encounters!", "ok");
  });
  container.querySelectorAll("[data-re]").forEach((el) => {
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      p.random_encounters[parseInt(el.dataset.re, 10)][el.dataset.rek] = el.value;
      store.markDirty();
    });
  });
  container.querySelectorAll("[data-re-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      p.random_encounters.splice(parseInt(btn.dataset.reDel, 10), 1);
      store.markDirty(true);
    });
  });
}

// ============================================================================
// 08. NET ARCHITECTURE DESIGNER (Elevator Floors + 3d6 Generator + Cost Calc)
// ============================================================================
export function renderNetView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p) return;

  const net = p.net_architectures.find((n) => n.id === store.selectedNetId) || p.net_architectures[0] || null;
  if (net) store.selectedNetId = net.id;

  const diffMeta = net ? srd.net_difficulty[net.difficulty] : null;

  container.innerHTML = `
    <div class="hero-banner hero-cyan" style="background-image:url('${HERO_ART.netrun}');">
      <div class="hero-banner-inner">
        <div>
          <div class="kicker" style="color:var(--cyan);">08 // CYBERSPACE ELEVATOR ARCHITECTURES (COREBOOK p. 209–218)</div>
          <h1>NET Architectures &amp; Black ICE</h1>
          <div class="view-sub" style="color:var(--ink-soft);">Build branching vertical NET subnets, auto-roll using the official 3d6 tables, price Home Security 2045 costs, and preview vector SVG diagrams.</div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary btn-sm" id="net-add">+ New NET Architecture</button>
        </div>
      </div>
    </div>

    <div class="split-layout">
      <div class="list-rail">
        <strong style="font-size:12px;display:block;margin-bottom:8px;">SUBNETS (${p.net_architectures.length})</strong>
        ${p.net_architectures.map((n) => `
          <button class="list-item ${net?.id === n.id ? "active" : ""}" data-net-sel="${n.id}">
            <div class="li-title">${escHtml(n.name)}</div>
            <div class="li-meta">${n.difficulty} · ${n.floors.length} Floors · Demon: ${n.demon}</div>
          </button>
        `).join("")}
      </div>

      <div>
        ${!net ? `<div class="panel"><p style="color:var(--muted);">Create a NET Architecture for your Netrunner to crack!</p></div>` : `
          <div class="panel panel-accent">
            <div class="panel-title">
              <span>${escHtml(net.name)}</span>
              <div class="btn-row">
                <button class="btn btn-cyan btn-sm" id="net-roll-3d6">🎲 Roll Official 3d6 Architecture</button>
                <button class="btn btn-danger btn-sm" id="net-del">Delete</button>
              </div>
            </div>

            <div class="grid-4">
              <div class="field"><label>Architecture Name</label><input type="text" data-net="name" value="${escHtml(net.name)}" /></div>
              <div class="field"><label>Difficulty Rating (p. 210)</label>
                <select id="net-diff">
                  ${["Basic", "Standard", "Uncommon", "Advanced"].map((d) => `<option ${net.difficulty === d ? "selected" : ""}>${d} (DV${srd.net_difficulty[d].dv})</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Demon Installed (1 per 6 floors)</label>
                <select id="net-demon">
                  ${["None", "Imp", "Efreet", "Balron"].map((d) => `<option value="${d}" ${net.demon === d ? "selected" : ""}>${d}${d !== "None" ? ` (REZ ${srd.demons[d].rez} · INTF ${srd.demons[d].interface})` : ""}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Installed Location</label>
                <select data-net="location_id">
                  <option value="">(Unlinked)</option>
                  ${p.locations.map((l) => `<option value="${l.id}" ${net.location_id === l.id ? "selected" : ""}>${escHtml(l.name)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div id="net-cost-strip" class="btn-row" style="background:var(--bg-input);border:1px solid var(--border);padding:8px 12px;margin-bottom:12px;font-family:var(--font-mono);font-size:11.5px;">
              <span>Fighting Chance: <strong>Interface ${diffMeta.fighting_chance_interface}</strong></span>
              <span>·</span>
              <span style="color:var(--amber);">Lethal Risk: <strong>Interface ${diffMeta.danger_interface}</strong></span>
              <span>·</span>
              <span id="net-cost-total" style="color:var(--cyan);">Calculating eb cost...</span>
            </div>

            <div class="grid-2">
              <div class="field"><label>Physical Access Points (Meatspace)</label><input type="text" data-net="access_points" value="${escHtml(net.access_points)}" /></div>
              <div class="field"><label>Demon Triggers / Meatspace Notes</label><input type="text" data-net="demon_triggers" value="${escHtml(net.demon_triggers)}" /></div>
            </div>

            <div class="grid-2" style="align-items:start;">
              <div>
                <div class="panel-title">
                  <span>Floors (${net.floors.length})</span>
                  <button class="btn btn-cyan btn-sm" id="net-add-floor">+ Add Floor</button>
                </div>
                ${net.floors.map((fl, i) => `
                  <div style="background:var(--bg-card);border:1px solid var(--border);border-left:3px solid ${fl.node_type === "Black ICE" ? "var(--red)" : fl.node_type === "Control Node" ? "var(--amber)" : fl.node_type === "File" ? "var(--green)" : "var(--cyan)"};padding:8px;margin-bottom:6px;border-radius:3px;">
                    <div class="net-floor-row" style="display:grid;grid-template-columns:54px 96px 115px 68px auto;gap:5px;margin-bottom:5px;">
                      <input type="number" min="1" data-fl="${i}" data-flk="floor_number" value="${fl.floor_number}" title="Floor #" />
                      <select data-fl="${i}" data-flk="branch">
                        ${["Main", "Branch A", "Branch B"].map((b) => `<option ${fl.branch === b ? "selected" : ""}>${b}</option>`).join("")}
                      </select>
                      <select data-fl="${i}" data-flk="node_type">
                        ${["Password", "File", "Control Node", "Black ICE", "Empty"].map((t) => `<option ${fl.node_type === t ? "selected" : ""}>${t}</option>`).join("")}
                      </select>
                      ${fl.node_type === "Black ICE" ? `<span class="badge badge-red" style="justify-content:center;">ICE</span>` : `
                        <select data-fl="${i}" data-flk="dv">
                          ${[6, 8, 10, 12].map((dv) => `<option value="${dv}" ${fl.dv === dv ? "selected" : ""}>DV${dv}</option>`).join("")}
                        </select>
                      `}
                      <button class="btn btn-danger btn-sm" data-fl-del="${i}">✕</button>
                    </div>

                    ${fl.node_type === "Black ICE" ? `
                      <div class="chip-list" style="margin-bottom:5px;">
                        ${Object.keys(srd.black_ice).map((ice) => `
                          <button class="chip-toggle ${(fl.black_ice || []).includes(ice) ? "on" : ""}" data-fl-ice="${i}" data-ice-name="${ice}" style="padding:2px 6px;font-size:10.5px;">${ice}</button>
                        `).join("")}
                      </div>
                    ` : fl.node_type === "Control Node" ? `
                      <div style="margin-bottom:5px;">
                        <select data-fl="${i}" data-flk="defense_type">
                          <option value="">(Custom Meatspace Device)</option>
                          ${srd.defenses.map((d) => `<option value="${escHtml(d.name)}" ${fl.defense_type === d.name ? "selected" : ""}>${escHtml(d.name)} (${d.category}, ${d.cost}eb)</option>`).join("")}
                        </select>
                      </div>
                    ` : ""}

                    <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:5px;">
                      <input type="text" data-fl="${i}" data-flk="label" value="${escHtml(fl.label)}" placeholder="Floor Label" />
                      <input type="text" data-fl="${i}" data-flk="details" value="${escHtml(fl.details)}" placeholder="File contents, defense effect, password clue..." />
                    </div>
                  </div>
                `).join("")}
              </div>

              <!-- LIVE VECTOR SVG PREVIEW -->
              <div class="panel" style="margin:0;background:#0D0F16;">
                <div class="panel-title"><span>Live Elevator Diagram Preview</span></div>
                <div id="net-svg-preview" style="min-height:220px;display:flex;justify-content:center;align-items:center;color:var(--muted);">Loading vector diagram...</div>
              </div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;

  async function refreshNetVisuals() {
    if (!net) return;
    try {
      const cost = await api.calculateNetCost(net);
      const costEl = container.querySelector("#net-cost-total");
      if (costEl) {
        costEl.innerHTML = `Market Cost: <strong>${cost.total_eb.toLocaleString()}eb</strong> · ${cost.portable ? "Portable Backpack" : "Fixed Rack"} · Control Nodes ${cost.control_nodes_used}/${cost.max_control_nodes}`;
      }
      await store.saveNow(false);
      const svg = await api.getNetSvg(p.id, net, "noir_dark");
      const host = container.querySelector("#net-svg-preview");
      if (host) host.innerHTML = svg;
    } catch (_) {}
  }

  if (net) refreshNetVisuals();

  container.querySelector("#net-add")?.addEventListener("click", () => {
    const nn = {
      id: uid("net"), name: "New Facility Subnet", location_id: p.locations[0]?.id || null,
      difficulty: "Standard", access_points: "Security desk terminal.", demon: "Imp",
      demon_triggers: "Targets unbadged intruders.", meatspace_notes: "",
      floors: [
        { id: uid("flr"), floor_number: 1, branch: "Main", branch_from_floor: null, node_type: "Password", label: "Password", dv: 8, black_ice: [], details: "Lobby password", defense_type: "" },
        { id: uid("flr"), floor_number: 2, branch: "Main", branch_from_floor: null, node_type: "Black ICE", label: "Wisp", dv: null, black_ice: ["Wisp"], details: "", defense_type: "" },
        { id: uid("flr"), floor_number: 3, branch: "Main", branch_from_floor: null, node_type: "Control Node", label: "Control Node (Cameras)", dv: 8, black_ice: [], details: "Loops security feeds", defense_type: "Observation Cameras" },
        { id: uid("flr"), floor_number: 4, branch: "Main", branch_from_floor: null, node_type: "File", label: "Vault File", dv: 8, black_ice: [], details: "Valuable data payload", defense_type: "" },
      ],
    };
    p.net_architectures.push(nn);
    store.selectedNetId = nn.id;
    store.markDirty(true);
  });

  container.querySelectorAll("[data-net-sel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedNetId = btn.dataset.netSel;
      renderNetView(container);
    });
  });

  if (net) {
    container.querySelector("#net-roll-3d6")?.addEventListener("click", async () => {
      try {
        const gen = await api.generateNetArch(net.difficulty);
        net.floors = gen.floors;
        net.demon = gen.demon;
        net.demon_triggers = gen.demon_triggers;
        store.markDirty(true);
        toast(`Rolled ${gen.floors.length}-floor ${net.difficulty} NET Architecture (${gen.cost.total_eb.toLocaleString()}eb)!`, "ok");
      } catch (err) {
        toast(`Generator failed: ${err.message}`, "err");
      }
    });
    container.querySelector("#net-diff")?.addEventListener("change", (e) => {
      net.difficulty = e.target.value.split(" ")[0];
      store.markDirty(true);
    });
    container.querySelector("#net-demon")?.addEventListener("change", (e) => {
      net.demon = e.target.value;
      store.markDirty(true);
    });
    container.querySelectorAll("[data-net]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        net[el.dataset.net] = el.value || null;
        store.markDirty();
      });
    });
    container.querySelector("#net-del")?.addEventListener("click", () => {
      p.net_architectures = p.net_architectures.filter((n) => n.id !== net.id);
      store.selectedNetId = p.net_architectures[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#net-add-floor")?.addEventListener("click", () => {
      const nextF = Math.max(0, ...net.floors.map((f) => f.floor_number)) + 1;
      net.floors.push({
        id: uid("flr"), floor_number: nextF, branch: "Main", branch_from_floor: null,
        node_type: "File", label: "Encrypted File", dv: srd.net_difficulty[net.difficulty].dv,
        black_ice: [], details: "", defense_type: "",
      });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-fl]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const fl = net.floors[parseInt(el.dataset.fl, 10)];
        const k = el.dataset.flk;
        if (k === "floor_number" || k === "dv") fl[k] = parseInt(el.value, 10);
        else fl[k] = el.value;
        if (k === "branch" && fl.branch !== "Main" && !fl.branch_from_floor) fl.branch_from_floor = 2;
        if (k === "defense_type" && fl.defense_type) fl.label = `Control Node (${fl.defense_type})`;
        if (k === "node_type") {
          if (fl.node_type === "Black ICE") { fl.dv = null; fl.black_ice = ["Hellhound"]; fl.label = "Hellhound"; }
          else { fl.dv = srd.net_difficulty[net.difficulty].dv; fl.black_ice = []; fl.label = fl.node_type; }
          store.markDirty(true);
          return;
        }
        store.markDirty();
        if (["branch", "floor_number", "dv", "defense_type"].includes(k)) refreshNetVisuals();
      });
    });
    container.querySelectorAll("[data-fl-ice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fl = net.floors[parseInt(btn.dataset.flIce, 10)];
        const ice = btn.dataset.iceName;
        if (!fl.black_ice) fl.black_ice = [];
        if (fl.black_ice.includes(ice)) fl.black_ice = fl.black_ice.filter((x) => x !== ice);
        else if (fl.black_ice.length < 3) fl.black_ice.push(ice);
        fl.label = fl.black_ice.join(", ") || "Black ICE";
        store.markDirty(true);
      });
    });
    container.querySelectorAll("[data-fl-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        net.floors.splice(parseInt(btn.dataset.flDel, 10), 1);
        store.markDirty(true);
      });
    });
  }
}

// ============================================================================
// 09. SCREAMSHEETS & PLAYER HANDOUTS (With Live Authentic NCT Preview!)
// ============================================================================
export function renderHandoutsView(container) {
  const p = store.project;
  if (!p) return;

  const hnd = p.handouts.find((h) => h.id === store.selectedHandoutId) || p.handouts[0] || null;
  if (hnd) store.selectedHandoutId = hnd.id;

  const renderLivePreview = (h) => {
    if (!h) return "";
    if (h.handout_type === "screamsheet") {
      const words = (h.masthead || "NIGHT CITY TODAY").split(" ");
      return `
        <div class="nct-preview">
          <div class="nct-top"><span>▮▮▮▮ DATA POOL // ${escHtml(h.timestamp)}</span><span>AGENT LIVE 🔋 88%</span></div>
          <div class="nct-brand"><strong>${escHtml(words[0])} <span>${escHtml(words.slice(1).join(" "))}</span></strong><small style="font-family:monospace;color:#666;">YOUR NEWS, YOUR WAY</small></div>
          <div class="nct-tabs">
            ${["GOSSIP", "OPINION", "WEATHER", "TECH", "LIFESTYLE", "LOCAL", "BUSINESS", "WORLD"].map((t) => `<div class="nct-t ${t === (h.active_tab || "").toUpperCase() ? "active" : ""}">${t}</div>`).join("")}
          </div>
          <div class="nct-cols">
            ${(h.articles || []).map((a) => `
              <div style="break-inside:avoid;margin-bottom:12px;">
                <h4 style="margin:0 0 2px 0;font-size:13.5px;font-weight:900;">${escHtml(a.headline)}</h4>
                <div style="font-style:italic;color:#666;font-size:11px;margin-bottom:5px;">${escHtml(a.byline)}</div>
                <p style="margin:0 0 4px 0;line-height:1.4;">${escHtml(a.body).replace(/\n/g, "<br>")}</p>
                ${(a.links || []).map((l) => `<div style="color:#0369A1;font-weight:700;font-size:10.5px;">Link: ${escHtml(l)}</div>`).join("")}
              </div>
            `).join("")}
            ${h.sidebar_ad_title ? `
              <div style="column-span:all;background:#14151A;color:#FFF;border:2px solid #CC1E25;padding:8px;text-align:center;margin-top:8px;">
                <div style="font-weight:900;color:#FACC15;">${escHtml(h.sidebar_ad_title)}</div>
                <div style="font-size:11px;">${escHtml(h.sidebar_ad_body)}</div>
              </div>` : ""}
          </div>
        </div>
      `;
    }
    if (h.handout_type === "agent_chat") {
      return `
        <div style="background:#0C0F18;border:2px solid var(--cyan);border-radius:6px;overflow:hidden;">
          <div style="background:#161C2C;padding:8px 12px;border-bottom:2px solid var(--red);font-family:var(--font-mono);font-size:11px;color:var(--cyan);display:flex;justify-content:space-between;">
            <span>${escHtml(h.chat_channel)}</span><span>● E2E</span>
          </div>
          <div style="padding:12px;display:flex;flex-direction:column;gap:8px;">
            ${(h.messages || []).map((m) => `
              <div style="max-width:82%;align-self:${m.is_incoming ? "flex-start" : "flex-end"};background:${m.is_incoming ? "#1E2538" : "#102B36"};border-${m.is_incoming ? "left" : "right"}:3px solid ${m.is_incoming ? "var(--red)" : "var(--cyan)"};padding:8px 10px;border-radius:4px;">
                <div style="font-family:var(--font-mono);font-size:9.5px;color:var(--muted);margin-bottom:2px;">${escHtml(m.sender)} · ${escHtml(m.time)}</div>
                <div>${escHtml(m.text)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }
    if (h.handout_type === "corp_memo" || h.handout_type === "datapool_post") {
      return `
        <div style="background:#FBF9F5;color:#111;border:2px solid #111;padding:16px;font-family:var(--font-mono);font-size:12px;">
          <div style="display:inline-block;border:2px solid #CC1E25;color:#CC1E25;font-weight:900;padding:2px 8px;margin-bottom:10px;">${escHtml(h.doc_classification)}</div>
          <div style="border-top:2px solid #111;border-bottom:2px solid #111;padding:6px 0;margin-bottom:10px;">
            <div><strong>FROM:</strong> ${escHtml(h.doc_from)}</div>
            <div><strong>TO:</strong> ${escHtml(h.doc_to)}</div>
            <div><strong>DATE:</strong> ${escHtml(h.doc_date)}</div>
            <div><strong>SUBJECT:</strong> ${escHtml(h.doc_subject)}</div>
          </div>
          <div style="white-space:pre-wrap;line-height:1.5;">${escHtml(h.doc_body)}</div>
        </div>
      `;
    }
    return h.image_url ? `<img src="${escHtml(h.image_url)}" style="max-width:100%;border:1px solid var(--red);" /><p style="text-align:center;color:var(--muted);">${escHtml(h.caption)}</p>` : `<p style="color:var(--muted);">Upload an image prop to preview it here.</p>`;
  };

  container.innerHTML = `
    <div class="view-header">
      <div>
        <div class="kicker">09 // NIGHT CITY TODAY SCREAMSHEETS &amp; IN-WORLD PROPS</div>
        <h1>Screamsheets &amp; Handouts</h1>
        <div class="view-sub">Design tear-out Night City Today Screamsheets, Encrypted Agent ZChats, Leaked Corp Memos, and Image Props—printable as a Spoiler-Free Player Packet!</div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" id="hnd-add-scream">+ Screamsheet</button>
        <button class="btn btn-cyan btn-sm" id="hnd-add-chat">+ Agent ZChat</button>
        <button class="btn btn-amber btn-sm" id="hnd-add-memo">+ Corp Memo</button>
        <button class="btn btn-ghost btn-sm" id="hnd-add-img">+ Image Prop</button>
      </div>
    </div>

    <div class="split-layout">
      <div class="list-rail">
        <strong style="font-size:12px;display:block;margin-bottom:8px;">HANDOUTS (${p.handouts.length})</strong>
        ${p.handouts.map((h) => `
          <button class="list-item ${hnd?.id === h.id ? "active" : ""}" data-hnd-sel="${h.id}">
            <div class="li-title">${escHtml(h.title)}</div>
            <div class="li-meta">${h.handout_type.replace("_", " ").toUpperCase()}</div>
          </button>
        `).join("")}
      </div>

      <div>
        ${!hnd ? `<div class="panel"><p style="color:var(--muted);">Add a Screamsheet or ZChat briefing to immerse your players!</p></div>` : `
          <div class="grid-2" style="align-items:start;">
            <div class="panel panel-accent">
              <div class="panel-title">
                <span>Edit Handout</span>
                <button class="btn btn-danger btn-sm" id="hnd-del">Delete</button>
              </div>
              <div class="field"><label>Handout Title</label><input type="text" data-h="title" value="${escHtml(hnd.title)}" /></div>

              ${hnd.handout_type === "screamsheet" ? `
                <div class="grid-3">
                  <div class="field"><label>Masthead</label><input type="text" data-h="masthead" value="${escHtml(hnd.masthead)}" /></div>
                  <div class="field"><label>Timestamp</label><input type="text" data-h="timestamp" value="${escHtml(hnd.timestamp)}" /></div>
                  <div class="field"><label>Active Red Tab</label>
                    <select data-h="active_tab">
                      ${["GOSSIP", "OPINION", "WEATHER", "TECH", "LIFESTYLE", "LOCAL", "BUSINESS", "WORLD"].map((t) => `<option ${hnd.active_tab === t ? "selected" : ""}>${t}</option>`).join("")}
                    </select>
                  </div>
                </div>
                <div class="panel-title"><span>Articles (${hnd.articles.length})</span><button class="btn btn-cyan btn-sm" id="hnd-add-art">+ Article</button></div>
                ${hnd.articles.map((a, i) => `
                  <div style="background:var(--bg-card);border:1px solid var(--border);padding:8px;margin-bottom:8px;border-radius:3px;">
                    <div style="display:flex;gap:6px;margin-bottom:5px;">
                      <input type="text" data-art="${i}" data-artk="headline" value="${escHtml(a.headline)}" placeholder="Headline" style="font-weight:700;" />
                      <button class="btn btn-danger btn-sm" data-art-del="${i}">✕</button>
                    </div>
                    <input type="text" data-art="${i}" data-artk="byline" value="${escHtml(a.byline)}" placeholder="by Jackie McGee" style="margin-bottom:5px;" />
                    <textarea data-art="${i}" data-artk="body" style="min-height:80px;margin-bottom:5px;">${escHtml(a.body)}</textarea>
                    <input type="text" data-art-links="${i}" value="${escHtml((a.links || []).join(" | "))}" placeholder="Hypertext Links separated by | (e.g. Corp Scandal | Missing Doc)" />
                  </div>
                `).join("")}
                <div class="grid-2">
                  <div class="field"><label>In-World Ad Headline</label><input type="text" data-h="sidebar_ad_title" value="${escHtml(hnd.sidebar_ad_title)}" /></div>
                  <div class="field"><label>Ad Copy</label><input type="text" data-h="sidebar_ad_body" value="${escHtml(hnd.sidebar_ad_body)}" /></div>
                </div>
              ` : hnd.handout_type === "agent_chat" ? `
                <div class="field"><label>Channel Header</label><input type="text" data-h="chat_channel" value="${escHtml(hnd.chat_channel)}" /></div>
                <div class="panel-title"><span>Messages (${hnd.messages.length})</span><button class="btn btn-cyan btn-sm" id="hnd-add-msg">+ Message</button></div>
                ${hnd.messages.map((m, i) => `
                  <div style="display:grid;grid-template-columns:110px 64px 72px 1fr auto;gap:5px;margin-bottom:5px;">
                    <input type="text" data-msg="${i}" data-msgk="sender" value="${escHtml(m.sender)}" />
                    <input type="text" data-msg="${i}" data-msgk="time" value="${escHtml(m.time)}" />
                    <select data-msg="${i}" data-msgk="is_incoming">
                      <option value="true" ${m.is_incoming ? "selected" : ""}>In</option>
                      <option value="false" ${!m.is_incoming ? "selected" : ""}>Out</option>
                    </select>
                    <input type="text" data-msg="${i}" data-msgk="text" value="${escHtml(m.text)}" />
                    <button class="btn btn-danger btn-sm" data-msg-del="${i}">✕</button>
                  </div>
                `).join("")}
              ` : hnd.handout_type === "corp_memo" || hnd.handout_type === "datapool_post" ? `
                <div class="field"><label>Classification Stamp</label><input type="text" data-h="doc_classification" value="${escHtml(hnd.doc_classification)}" /></div>
                <div class="grid-2">
                  <div class="field"><label>From</label><input type="text" data-h="doc_from" value="${escHtml(hnd.doc_from)}" /></div>
                  <div class="field"><label>To</label><input type="text" data-h="doc_to" value="${escHtml(hnd.doc_to)}" /></div>
                  <div class="field"><label>Date</label><input type="text" data-h="doc_date" value="${escHtml(hnd.doc_date)}" /></div>
                  <div class="field"><label>Subject</label><input type="text" data-h="doc_subject" value="${escHtml(hnd.doc_subject)}" /></div>
                </div>
                <div class="field"><label>Document Body</label><textarea class="tall" data-h="doc_body">${escHtml(hnd.doc_body)}</textarea></div>
              ` : `
                <div class="field"><label>Upload Handout Image</label><input type="file" id="hnd-img-upload" accept="image/*" /></div>
                <div class="field"><label>Caption</label><input type="text" data-h="caption" value="${escHtml(hnd.caption)}" /></div>
              `}

              <div class="field" style="margin-top:8px;"><label>GM Distribution Note (Hidden in Player-Only Packet)</label><input type="text" data-h="gm_note" value="${escHtml(hnd.gm_note)}" /></div>
            </div>

            <div class="panel">
              <div class="panel-title"><span>Live Table Prop Preview</span></div>
              <div id="hnd-live-preview">${renderLivePreview(hnd)}</div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;

  const updatePreview = () => {
    const el = container.querySelector("#hnd-live-preview");
    if (el && hnd) el.innerHTML = renderLivePreview(hnd);
  };

  const addHandout = (type, defaults) => {
    const nh = {
      id: uid("hnd"), title: defaults.title, handout_type: type, player_facing: true,
      masthead: "NIGHT CITY TODAY", timestamp: "10:15 PM", active_tab: "LOCAL",
      articles: defaults.articles || [], sidebar_ad_title: "", sidebar_ad_body: "",
      chat_channel: "ENCRYPTED ZCHAT // BURNER", messages: defaults.messages || [],
      doc_classification: "CONFIDENTIAL // EYES ONLY", doc_from: "", doc_to: "", doc_date: "2045-08-14", doc_subject: "", doc_body: "",
      image_url: "", caption: "", gm_note: "",
    };
    p.handouts.push(nh);
    store.selectedHandoutId = nh.id;
    store.markDirty(true);
  };

  container.querySelector("#hnd-add-scream")?.addEventListener("click", () => addHandout("screamsheet", {
    title: "Night City Today — Breaking News",
    articles: [{ id: uid("art"), headline: "HEADLINE THAT HOOKS THE CREW", byline: "by Jackie McGee", body: "Write in-world Night City reporting here...", links: ["Related Lead #1"] }],
  }));
  container.querySelector("#hnd-add-chat")?.addEventListener("click", () => addHandout("agent_chat", {
    title: "Encrypted Agent ZChat",
    messages: [{ sender: "FIXER", time: "23:10", text: "Got a job. Meet at midnight.", is_incoming: true }],
  }));
  container.querySelector("#hnd-add-memo")?.addEventListener("click", () => addHandout("corp_memo", { title: "Leaked Corporate Memo" }));
  container.querySelector("#hnd-add-img")?.addEventListener("click", () => addHandout("image_prop", { title: "Visual Prop / Blueprint" }));

  container.querySelectorAll("[data-hnd-sel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.selectedHandoutId = btn.dataset.hndSel;
      renderHandoutsView(container);
    });
  });

  if (hnd) {
    container.querySelectorAll("[data-h]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        hnd[el.dataset.h] = el.value;
        store.markDirty();
        updatePreview();
      });
    });
    container.querySelector("#hnd-del")?.addEventListener("click", () => {
      p.handouts = p.handouts.filter((h) => h.id !== hnd.id);
      store.selectedHandoutId = p.handouts[0]?.id || null;
      store.markDirty(true);
    });
    container.querySelector("#hnd-add-art")?.addEventListener("click", () => {
      hnd.articles.push({ id: uid("art"), headline: "NEW STORY", byline: "by Jericho Hunt", body: "", links: [] });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-art]").forEach((el) => {
      el.addEventListener("input", () => {
        hnd.articles[parseInt(el.dataset.art, 10)][el.dataset.artk] = el.value;
        store.markDirty();
        updatePreview();
      });
    });
    container.querySelectorAll("[data-art-links]").forEach((el) => {
      el.addEventListener("input", () => {
        hnd.articles[parseInt(el.dataset.artLinks, 10)].links = el.value.split("|").map((s) => s.trim()).filter(Boolean);
        store.markDirty();
        updatePreview();
      });
    });
    container.querySelectorAll("[data-art-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hnd.articles.splice(parseInt(btn.dataset.artDel, 10), 1);
        store.markDirty(true);
      });
    });
    container.querySelector("#hnd-add-msg")?.addEventListener("click", () => {
      hnd.messages.push({ sender: "CONTACT", time: "23:15", text: "", is_incoming: true });
      store.markDirty(true);
    });
    container.querySelectorAll("[data-msg]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const m = hnd.messages[parseInt(el.dataset.msg, 10)];
        m[el.dataset.msgk] = el.dataset.msgk === "is_incoming" ? el.value === "true" : el.value;
        store.markDirty();
        updatePreview();
      });
    });
    container.querySelectorAll("[data-msg-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hnd.messages.splice(parseInt(btn.dataset.msgDel, 10), 1);
        store.markDirty(true);
      });
    });
    container.querySelector("#hnd-img-upload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const res = await api.uploadAsset(file);
        hnd.image_url = res.url;
        store.markDirty(true);
        toast("Prop image uploaded!", "ok");
      } catch (err) {
        toast(`Upload failed: ${err.message}`, "err");
      }
    });
  }
}
