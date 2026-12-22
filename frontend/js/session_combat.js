// Live Session Combat, Corebook Dice/Injury Engine & Live NET Run Console
// Implements exact Cyberpunk RED Core Rulebook rules:
// - Exploding 10s / Imploding 1s on 1d10
// - Armor SP Subtraction & Ablation (Normal -1, AP -2, Melee Halves SP, Head Aimed x2 / Cracked Skull x3, Direct Ignores SP)
// - Wound States (Lightly, Seriously -2, Mortally -4 + Death Save, Dead)
// - 2d6 Body & Head Critical Injuries (+5 Direct Bonus Damage, Base Death Save Penalty)
// - Live NET Architecture Floor-by-Floor Run with Black ICE REZ & Demon Actions

import { HERO_ART, getDefaultPortrait } from "./art_catalog.js";
import { escHtml, store, toast, uid } from "./state.js";

export const STATUS_CONDITIONS = [
  "In Cover",
  "Prone",
  "On Fire (2 HP)",
  "Deadly Fire (4 HP)",
  "Grappled",
  "Suppressed",
  "Flashbanged",
  "Speedware (+Init)",
  "Black Lace (Ignore SW)",
  "Unconscious",
  "Stabilized",
];

export function ensureLiveSession(project) {
  if (!project.live_session || typeof project.live_session !== "object") {
    project.live_session = {};
  }
  const ls = project.live_session;
  if (ls.session_number == null) ls.session_number = 1;
  if (!ls.session_title) ls.session_title = `Session ${ls.session_number}`;
  if (!ls.in_game_time) ls.in_game_time = "2045-10-19 // 23:00 (Night)";
  if (!ls.weather) ls.weather = "Red-Tinted Acid Drizzle";
  if (ls.elapsed_seconds == null) ls.elapsed_seconds = 0;
  if (!ls.active_episode_id && project.episodes?.length) ls.active_episode_id = project.episodes[0].id;
  const ep = (project.episodes || []).find((e) => e.id === ls.active_episode_id) || project.episodes?.[0];
  if (!ls.active_beat_id && ep?.beat_chart?.nodes?.length) ls.active_beat_id = ep.beat_chart.nodes[0].id;
  if (!ls.active_location_id && project.locations?.length) ls.active_location_id = project.locations[0].id;
  if (!Array.isArray(ls.completed_beat_ids)) ls.completed_beat_ids = [];
  if (!Array.isArray(ls.skipped_beat_ids)) ls.skipped_beat_ids = [];
  if (!Array.isArray(ls.discovered_clues)) ls.discovered_clues = [];
  if (!Array.isArray(ls.given_handout_ids)) ls.given_handout_ids = [];
  if (ls.response_countdown == null) ls.response_countdown = 0;
  if (!ls.combat_round) ls.combat_round = 1;
  if (ls.turn_index == null) ls.turn_index = 0;
  if (!Array.isArray(ls.crew)) ls.crew = [];
  if (!Array.isArray(ls.combatants)) ls.combatants = [];
  if (!Array.isArray(ls.cover_objects)) ls.cover_objects = [];
  if (!ls.net_run || typeof ls.net_run !== "object") {
    ls.net_run = {
      active: false, net_id: null, netrunner_name: "Netrunner", interface_rank: 4,
      net_actions_max: 3, net_actions_left: 3, current_floor: 1, current_branch: "Main",
      demon_rez_max: 0, demon_rez_current: 0, demon_actions_left: 0,
      cracked_floor_ids: [], controlled_floor_ids: [], copied_floor_ids: [], virus_planted: "", ice_instances: [],
    };
  }
  if (!Array.isArray(ls.session_loot)) ls.session_loot = [];
  if (!Array.isArray(ls.session_log)) ls.session_log = [];
  if (ls.gm_scratchpad == null) ls.gm_scratchpad = "";
  return ls;
}

export function logSessionEvent(ls, category, text) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  ls.session_log.unshift({ id: uid("log"), time: `${hh}:${mm}`, category, text });
  if (ls.session_log.length > 200) ls.session_log.length = 200;
}

// ---------------------------------------------------------------------------
// Exact Cyberpunk RED Dice Engine
// ---------------------------------------------------------------------------

export function d(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollCpr1d10() {
  const first = d(10);
  if (first === 10) {
    const bonus = d(10);
    return { total: 10 + bonus, first, second: bonus, crit: "success", label: `10! + ${bonus} = ${10 + bonus}` };
  }
  if (first === 1) {
    const penalty = d(10);
    return { total: 1 - penalty, first, second: penalty, crit: "fail", label: `1! − ${penalty} = ${1 - penalty}` };
  }
  return { total: first, first, second: 0, crit: null, label: String(first) };
}

export function rollDamageDice(expr = "3d6") {
  const clean = String(expr || "3d6").toLowerCase().replace(/\s+/g, "");
  const m = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  const count = m ? Math.min(20, Math.max(1, parseInt(m[1], 10))) : 3;
  const sides = m ? Math.min(100, Math.max(2, parseInt(m[2], 10))) : 6;
  const mod = m && m[3] ? parseInt(m[3], 10) : 0;
  const rolls = [];
  for (let i = 0; i < count; i++) rolls.push(d(sides));
  const sixes = sides === 6 ? rolls.filter((x) => x === 6).length : 0;
  const total = rolls.reduce((a, b) => a + b, 0) + mod;
  return { count, sides, mod, rolls, total, sixes, isCrit: sixes >= 2 };
}

export function getWoundState(hpCur, hpMax, isDead = false) {
  if (isDead) return { state: "DEAD", penalty: -99, badge: "badge-red", color: "#991B1B" };
  const swThresh = Math.ceil((hpMax || 30) / 2);
  if (hpCur <= 0) return { state: "MORTALLY WOUNDED (-4)", penalty: -4, badge: "badge-red", color: "#E61E2A" };
  if (hpCur < swThresh) return { state: "SERIOUSLY WOUNDED (-2)", penalty: -2, badge: "badge-amber", color: "#F59E0B" };
  if (hpCur < hpMax) return { state: "LIGHTLY WOUNDED", penalty: 0, badge: "badge-cyan", color: "#06B6D4" };
  return { state: "HEALTHY", penalty: 0, badge: "badge-green", color: "#10B981" };
}

export function rollCriticalInjury(srd, location = "Body", existing = []) {
  const table = location === "Head" ? srd.critical_injuries_head : srd.critical_injuries_body;
  const haveNames = new Set((existing || []).map((i) => i.name));
  let roll = d(6) + d(6);
  let entry = table[String(roll)] || table[roll];
  for (let tries = 0; tries < 10 && entry && haveNames.has(entry.name); tries++) {
    roll = d(6) + d(6);
    entry = table[String(roll)] || table[roll];
  }
  return {
    id: uid("inj"),
    location,
    roll,
    name: entry.name,
    effect: entry.effect,
    quick_fix: entry.quick_fix,
    treatment: entry.treatment,
    death_save_mod: entry.death_save_mod || 0,
    quick_fixed: false,
  };
}

export function syncCombatantToCrew(project, cmb) {
  if (cmb.side !== "pc" || !cmb.source_id) return;
  const pc = (project.live_session?.crew || []).find((c) => c.id === cmb.source_id);
  if (!pc) return;
  pc.hp_current = cmb.hp_current;
  pc.head_sp = cmb.head_sp;
  pc.body_sp = cmb.body_sp;
  pc.injuries = JSON.parse(JSON.stringify(cmb.injuries || []));
}

export function applyDamageToCombatant(project, cmb, rawDmg, hitMode = "body") {
  const ls = project.live_session;
  const dmg = Math.max(0, parseInt(rawDmg, 10) || 0);
  const wasMortal = cmb.hp_current <= 0;
  let spUsed = 0;
  let pen = 0;
  let ablated = 0;
  let locLabel = "Body";

  if (hitMode === "direct") {
    pen = dmg;
    locLabel = "Direct (Ignores SP)";
  } else if (hitMode === "head") {
    locLabel = "Aimed Head";
    spUsed = cmb.head_sp;
    const rawPen = Math.max(0, dmg - spUsed);
    const hasCrackedSkull = (cmb.injuries || []).some((i) => !i.quick_fixed && i.name === "Cracked Skull");
    const mult = hasCrackedSkull ? 3 : 2;
    pen = rawPen * mult;
    if (rawPen > 0) {
      ablated = 1;
      cmb.head_sp = Math.max(0, cmb.head_sp - 1);
    }
  } else if (hitMode === "melee") {
    locLabel = "Melee (Half SP)";
    spUsed = Math.ceil(cmb.body_sp / 2);
    pen = Math.max(0, dmg - spUsed);
    if (pen > 0) {
      ablated = 1;
      cmb.body_sp = Math.max(0, cmb.body_sp - 1);
    }
  } else if (hitMode === "ap") {
    locLabel = "Armor-Piercing";
    spUsed = cmb.body_sp;
    pen = Math.max(0, dmg - spUsed);
    if (pen > 0) {
      ablated = 2;
      cmb.body_sp = Math.max(0, cmb.body_sp - 2);
    }
  } else {
    locLabel = "Body Ranged";
    spUsed = cmb.body_sp;
    pen = Math.max(0, dmg - spUsed);
    if (pen > 0) {
      ablated = 1;
      cmb.body_sp = Math.max(0, cmb.body_sp - 1);
    }
  }

  cmb.hp_current = Math.max(0, cmb.hp_current - pen);
  let extraMsg = "";
  if (wasMortal && pen > 0) {
    cmb.death_save_penalty = (cmb.death_save_penalty || 0) + 1;
    extraMsg = " [Damaged while Mortally Wounded: +1 Death Save Penalty & suffers Critical Injury!]";
  }
  syncCombatantToCrew(project, cmb);

  const summary = pen > 0
    ? `${cmb.name} hit (${locLabel}, raw ${dmg} vs SP ${spUsed}) → −${pen} HP (${cmb.hp_current}/${cmb.hp_max})${ablated ? `, SP ablated −${ablated}` : ""}${extraMsg}`
    : `${cmb.name}'s armor stopped the hit (${locLabel}, raw ${dmg} vs SP ${spUsed})!`;

  logSessionEvent(ls, "combat", summary);
  return { pen, ablated, summary };
}

// ---------------------------------------------------------------------------
// Spawners (Adventure Encounters, Cast NPCs, Crew PCs, Corebook Presets)
// ---------------------------------------------------------------------------

function makeWeaponsFromNpc(npc) {
  return (npc.weapons || []).map((w) => {
    const ammoNum = parseInt(w.ammo, 10);
    return {
      name: w.name,
      damage: w.damage || "3d6",
      rof: w.rof || 1,
      ammo_max: isNaN(ammoNum) ? 0 : ammoNum,
      ammo_current: isNaN(ammoNum) ? 0 : ammoNum,
      notes: w.notes || "",
    };
  });
}

export function spawnNpcIntoCombat(project, npc, labelOverride = null, side = "enemy") {
  const ls = ensureLiveSession(project);
  const ref = npc.stats?.REF || 6;
  const initRoll = rollCpr1d10();
  const cmb = {
    id: uid("cmb"),
    source_id: npc.id || null,
    name: labelOverride || npc.name,
    side,
    tier: npc.tier || "Mook",
    initiative: ref + initRoll.total,
    ref,
    body: npc.stats?.BODY || 5,
    move: npc.stats?.MOVE || 5,
    combat_number: npc.combat_number || 10,
    hp_max: npc.hp || 30,
    hp_current: npc.hp || 30,
    head_sp_max: npc.head_sp ?? 7,
    head_sp: npc.head_sp ?? 7,
    body_sp_max: npc.body_sp ?? 7,
    body_sp: npc.body_sp ?? 7,
    death_save_penalty: 0,
    is_dead: false,
    statuses: [],
    injuries: [],
    weapons: makeWeaponsFromNpc(npc),
    portrait_image: npc.portrait_image || getDefaultPortrait(npc.role, npc.tier),
    notes: npc.tactics || npc.skill_bases?.slice(0, 90) || "",
  };
  ls.combatants.push(cmb);
  return cmb;
}

export function syncCrewIntoCombat(project) {
  const ls = ensureLiveSession(project);
  let added = 0;
  for (const pc of ls.crew) {
    const exists = ls.combatants.find((c) => c.side === "pc" && c.source_id === pc.id);
    if (exists) {
      exists.name = pc.handle;
      exists.hp_max = pc.hp_max;
      exists.hp_current = pc.hp_current;
      exists.head_sp = pc.head_sp;
      exists.body_sp = pc.body_sp;
      exists.portrait_image = pc.portrait_image || exists.portrait_image || getDefaultPortrait(pc.role);
      continue;
    }
    const initRoll = rollCpr1d10();
    ls.combatants.push({
      id: uid("cmb"),
      source_id: pc.id,
      name: pc.handle,
      side: "pc",
      tier: `${pc.role} ${pc.role_rank}`,
      initiative: (pc.ref || 6) + initRoll.total,
      ref: pc.ref || 6,
      body: pc.body || 5,
      move: pc.move || 5,
      combat_number: 12,
      hp_max: pc.hp_max || 40,
      hp_current: pc.hp_current ?? (pc.hp_max || 40),
      head_sp_max: pc.head_sp_max ?? 11,
      head_sp: pc.head_sp ?? 11,
      body_sp_max: pc.body_sp_max ?? 11,
      body_sp: pc.body_sp ?? 11,
      death_save_penalty: (pc.injuries || []).reduce((a, i) => a + (i.death_save_mod || 0), 0),
      is_dead: false,
      statuses: [],
      injuries: JSON.parse(JSON.stringify(pc.injuries || [])),
      weapons: [{ name: pc.weapons_summary?.split(",")[0] || "Primary Weapon", damage: "4d6", rof: 1, ammo_max: 8, ammo_current: 8, notes: "" }],
      portrait_image: pc.portrait_image || getDefaultPortrait(pc.role),
      notes: pc.weapons_summary || "",
    });
    added++;
  }
  ls.combatants.sort((a, b) => b.initiative - a.initiative);
  if (added > 0) logSessionEvent(ls, "combat", `Added ${added} Crew PC(s) into Initiative Queue.`);
  return added;
}

export function spawnEncounterIntoCombat(project, encId, srd) {
  const ls = ensureLiveSession(project);
  const enc = (project.encounters || []).find((e) => e.id === encId);
  if (!enc) return 0;

  // Ensure Crew is present too
  syncCrewIntoCombat(project);

  let spawned = 0;
  for (const unit of enc.units || []) {
    const castNpc = (project.npcs || []).find((n) => n.id === unit.npc_id)
      || (project.npcs || []).find((n) => n.name.toLowerCase() === unit.name.toLowerCase())
      || (srd.npc_presets || []).find((pr) => pr.tier === unit.tier)
      || srd.npc_presets[0];

    const qty = Math.max(1, unit.quantity || 1);
    for (let i = 1; i <= qty; i++) {
      const label = qty > 1 ? `${unit.name} #${i}` : unit.name;
      const cmb = spawnNpcIntoCombat(project, castNpc, label, "enemy");
      if (unit.role_in_fight) cmb.notes = `${unit.role_in_fight}${cmb.notes ? " · " + cmb.notes : ""}`;
      spawned++;
    }
  }
  ls.combatants.sort((a, b) => b.initiative - a.initiative);
  ls.combat_round = 1;
  ls.turn_index = 0;
  logSessionEvent(ls, "combat", `Loaded encounter "${enc.name}" (${spawned} hostile units spawned, Initiative rolled!).`);
  return spawned;
}

// ---------------------------------------------------------------------------
// Live NET Run Initializer
// ---------------------------------------------------------------------------

export function netActionsForInterface(rank) {
  const r = Number(rank) || 4;
  if (r <= 3) return 2;
  if (r <= 6) return 3;
  if (r <= 9) return 4;
  return 5;
}

export function launchNetRun(project, netId, srd) {
  const ls = ensureLiveSession(project);
  const net = (project.net_architectures || []).find((n) => n.id === netId);
  if (!net) return false;

  const nrPc = (ls.crew || []).find((c) => c.role.toLowerCase().includes("netrunner"));
  const rank = nrPc?.role_rank || 4;
  const maxAct = netActionsForInterface(rank);
  const demonInfo = srd.demons[net.demon || "None"] || { rez: 0, net_actions: 0 };

  const iceInstances = [];
  for (const fl of net.floors || []) {
    if (fl.node_type === "Black ICE" && fl.black_ice?.length) {
      fl.black_ice.forEach((iceName, idx) => {
        const info = srd.black_ice[iceName] || { rez: 15 };
        iceInstances.push({
          id: uid("ice"),
          floor_id: fl.id,
          floor_number: fl.floor_number,
          branch: fl.branch || "Main",
          name: fl.black_ice.length > 1 ? `${iceName} #${idx + 1}` : iceName,
          base_name: iceName,
          rez_max: info.rez || 15,
          rez_current: info.rez || 15,
          status: "Waiting",
        });
      });
    }
  }

  ls.net_run = {
    active: true,
    net_id: net.id,
    netrunner_name: nrPc?.handle || "Netrunner",
    interface_rank: rank,
    net_actions_max: maxAct,
    net_actions_left: maxAct,
    current_floor: 1,
    current_branch: "Main",
    demon_rez_max: demonInfo.rez || 0,
    demon_rez_current: demonInfo.rez || 0,
    demon_actions_left: demonInfo.net_actions || 0,
    cracked_floor_ids: [],
    controlled_floor_ids: [],
    copied_floor_ids: [],
    virus_planted: "",
    ice_instances: iceInstances,
  };
  logSessionEvent(ls, "net", `${ls.net_run.netrunner_name} jacked into "${net.name}" (${net.floors.length} floors, Demon: ${net.demon}).`);
  return true;
}

// ---------------------------------------------------------------------------
// SUB-TAB RENDERER: FRIDAY NIGHT FIREFIGHT (COMBAT & INITIATIVE TRACKER)
// ---------------------------------------------------------------------------

export function renderFirefightTab(host, project, srd, rerender) {
  const ls = ensureLiveSession(project);
  const cmbs = ls.combatants || [];
  if (ls.turn_index >= cmbs.length) ls.turn_index = 0;

  host.innerHTML = `
    <!-- CINEMATIC FIREFIGHT COMMAND BAR -->
    <div class="hero-banner" style="background-image:url('${HERO_ART.firefight}');padding:14px 16px;">
      <div style="position:relative;z-index:2;">
        <div class="btn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div class="btn-row">
            <span class="badge badge-red" style="font-size:13px;padding:5px 11px;">⚔ ROUND ${ls.combat_round}</span>
            <button class="btn btn-ghost btn-sm" id="fnf-prev">◀ Prev</button>
            <button class="btn btn-primary btn-sm" id="fnf-next">Next Turn ▶</button>
            <button class="btn btn-cyan btn-sm" id="fnf-roll-all">🎲 Roll All Init</button>
            <button class="btn btn-ghost btn-sm" id="fnf-sort">⇅ Sort Queue</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-cyan btn-sm" id="fnf-sync-crew">+ Sync Crew (${ls.crew.length})</button>
            <button class="btn btn-danger btn-sm" id="fnf-clear-dead">Clear Dead</button>
            <button class="btn btn-danger btn-sm" id="fnf-reset-fight">Clear Board</button>
          </div>
        </div>

        <div class="grid-3" style="gap:8px;">
          <div style="display:flex;gap:5px;">
            <select id="fnf-load-enc">
              <option value="">⚔ Spawn Adventure Encounter...</option>
              ${(project.encounters || []).map((e) => `<option value="${e.id}">${escHtml(e.name)} (${(e.units || []).reduce((a, u) => a + (u.quantity || 1), 0)} foes)</option>`).join("")}
            </select>
          </div>
          <div style="display:flex;gap:5px;">
            <select id="fnf-spawn-cast">
              <option value="">+ Spawn Cast NPC...</option>
              ${(project.npcs || []).map((n) => `<option value="${n.id}">[${n.tier}] ${escHtml(n.name)}</option>`).join("")}
            </select>
          </div>
          <div style="display:flex;gap:5px;">
            <select id="fnf-spawn-preset">
              <option value="">+ Quick Corebook Mook/Boss...</option>
              ${(srd.npc_presets || []).map((pr) => `<option value="${pr.preset_id}">[${pr.tier}] ${escHtml(pr.name)} (HP ${pr.hp})</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- INITIATIVE QUEUE -->
    ${cmbs.length === 0 ? `
      <div class="panel" style="text-align:center;padding:28px;">
        <div style="font-size:16px;font-weight:800;margin-bottom:6px;">INITIATIVE QUEUE EMPTY</div>
        <p style="color:var(--muted);margin-bottom:14px;">Load any Encounter from your Adventure Builder, sync your Crew PCs, or drop Corebook Mooks straight into the firefight.</p>
        <div class="btn-row" style="justify-content:center;">
          <button class="btn btn-cyan" id="fnf-empty-crew">+ Add Crew PCs</button>
          ${(project.encounters || []).length ? `<button class="btn btn-primary" id="fnf-empty-enc">⚔ Load "${escHtml(project.encounters[0].name)}"</button>` : ""}
        </div>
      </div>
    ` : `
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
        ${cmbs.map((c, idx) => {
          const isTurn = idx === ls.turn_index;
          const ws = getWoundState(c.hp_current, c.hp_max, c.is_dead);
          const hpPct = Math.max(0, Math.min(100, Math.round((c.hp_current / Math.max(1, c.hp_max)) * 100)));
          const sideCol = c.side === "pc" ? "var(--cyan)" : c.side === "ally" ? "var(--green)" : c.side === "neutral" ? "var(--amber)" : "var(--red)";
          const isMortal = !c.is_dead && c.hp_current <= 0;
          const av = c.portrait_image || getDefaultPortrait(c.tier, c.name);
          const avCls = c.side === "pc" ? "avatar-pc" : c.side === "ally" ? "avatar-ally" : "";

          return `
            <div class="cmb-card ${isTurn ? "active-turn" : ""} ${c.is_dead ? "dead" : ""}" style="border-left:5px solid ${sideCol};" data-cmb-id="${c.id}">
              <!-- HEADER -->
              <div class="cmb-head">
                <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
                  <img class="avatar-md ${avCls}" src="${escHtml(av)}" alt="${escHtml(c.name)}" />
                  ${isTurn ? `<span class="badge badge-red">▶ ACTIVE TURN</span>` : ""}
                  <input type="number" class="cmb-init-inp" data-cf="initiative" value="${c.initiative}" title="Initiative (REF + 1d10)" />
                  <strong style="font-size:14.5px;">${escHtml(c.name)}</strong>
                  <span class="badge badge-mono">${escHtml(c.tier)}</span>
                  <span class="badge ${ws.badge}">${ws.state}</span>
                  ${c.side !== "pc" ? `<span class="badge badge-mono">CN +${c.combat_number}</span>` : ""}
                </div>
                <div class="btn-row">
                  <button class="btn btn-ghost btn-sm" data-c-act="set_turn" title="Jump Turn Here">▶</button>
                  <button class="btn btn-ghost btn-sm" data-c-act="dup" title="Duplicate Unit">❐</button>
                  <button class="btn btn-danger btn-sm" data-c-act="del" title="Remove">✕</button>
                </div>
              </div>

              <!-- HP & ARMOR BAR -->
              <div class="cmb-stats-grid">
                <div>
                  <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11px;margin-bottom:3px;">
                    <span>HP: <strong style="color:${ws.color};font-size:13px;">${c.hp_current} / ${c.hp_max}</strong> (SW &lt;${Math.ceil(c.hp_max / 2)})</span>
                    <span>BODY ${c.body} · MOVE ${c.move}</span>
                  </div>
                  <div class="hp-bar-track"><div class="hp-bar-fill" style="width:${hpPct}%;background:${ws.color};"></div></div>
                </div>

                <div class="sp-pills">
                  <div class="sp-box">
                    <span>HEAD SP</span>
                    <div class="sp-ctrl">
                      <button class="btn btn-ghost btn-sm" data-sp="head" data-delta="-1">−</button>
                      <strong>${c.head_sp}</strong>
                      <button class="btn btn-ghost btn-sm" data-sp="head" data-delta="1">+</button>
                    </div>
                  </div>
                  <div class="sp-box">
                    <span>BODY SP</span>
                    <div class="sp-ctrl">
                      <button class="btn btn-ghost btn-sm" data-sp="body" data-delta="-1">−</button>
                      <strong>${c.body_sp}</strong>
                      <button class="btn btn-ghost btn-sm" data-sp="body" data-delta="1">+</button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- EXACT COREBOOK DAMAGE & HEAL BAR -->
              <div class="cmb-dmg-bar">
                <input type="number" min="0" placeholder="Raw Dmg" class="dmg-input" data-dmg-val style="width:86px;" />
                <select data-dmg-mode style="width:165px;">
                  <option value="body">Body Ranged (−SP, −1 SP)</option>
                  <option value="melee">Melee (Half SP, −1 SP)</option>
                  <option value="head">Aimed Head (×2, −1 Head SP)</option>
                  <option value="ap">Armor-Piercing (−2 SP)</option>
                  <option value="direct">Direct / Fire / Poison</option>
                </select>
                <button class="btn btn-primary btn-sm" data-c-act="apply_dmg">Apply Hit</button>
                <button class="btn btn-ghost btn-sm" data-c-act="heal" title="Heal HP using number box">+ Heal</button>
                <div class="topbar-divider hide-sm"></div>
                <button class="btn btn-amber btn-sm" data-c-act="crit_body">⚡ Body Crit (2d6)</button>
                <button class="btn btn-danger btn-sm" data-c-act="crit_head">⚡ Head Crit (2d6)</button>
              </div>

              <!-- MORTALLY WOUNDED DEATH SAVE BANNER -->
              ${isMortal ? `
                <div class="death-save-banner">
                  <div>
                    <strong>☠ MORTALLY WOUNDED — DEATH SAVE REQUIRED AT START OF TURN!</strong>
                    <div style="font-size:11px;">Roll 1d10 + Penalty (+${c.death_save_penalty}) under BODY (${c.body}). Natural 10 = Instant Death!</div>
                  </div>
                  <div class="btn-row">
                    <button class="btn btn-primary btn-sm" data-c-act="death_save">🎲 Roll Death Save</button>
                    <button class="btn btn-cyan btn-sm" data-c-act="stabilize">✚ Stabilize (1 HP)</button>
                  </div>
                </div>
              ` : ""}

              <!-- WEAPONS & AMMO -->
              ${(c.weapons || []).length ? `
                <div class="cmb-weapons">
                  ${c.weapons.map((w, wi) => `
                    <div class="wpn-chip">
                      <strong>${escHtml(w.name)}</strong>
                      <span class="badge badge-red">${escHtml(w.damage)}</span>
                      <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--muted);">ROF ${w.rof}</span>
                      ${w.ammo_max > 0 ? `<span style="font-family:var(--font-mono);font-size:10.5px;color:${w.ammo_current === 0 ? "var(--red)" : "var(--cyan)"};">${w.ammo_current}/${w.ammo_max}</span>` : ""}
                      <button class="btn btn-ghost btn-sm" data-wpn-fire="${wi}" title="Roll Damage & Spend Ammo">🔥 Roll</button>
                      ${w.ammo_max > 0 ? `<button class="btn btn-ghost btn-sm" data-wpn-reload="${wi}" title="Reload Magazine">↻</button>` : ""}
                    </div>
                  `).join("")}
                </div>
              ` : ""}

              <!-- CRITICAL INJURIES -->
              ${(c.injuries || []).length ? `
                <div class="cmb-injuries">
                  ${c.injuries.map((inj, ii) => `
                    <div class="inj-chip ${inj.quick_fixed ? "fixed" : ""}">
                      <span><strong>[${inj.location} ${inj.roll}] ${escHtml(inj.name)}</strong>: ${escHtml(inj.effect)} <em style="color:var(--muted);">(QF: ${escHtml(inj.quick_fix)} · Treat: ${escHtml(inj.treatment)})</em></span>
                      <div class="btn-row">
                        <button class="btn btn-ghost btn-sm" data-inj-qf="${ii}">${inj.quick_fixed ? "Unfix" : "Quick Fix"}</button>
                        <button class="btn btn-danger btn-sm" data-inj-del="${ii}">✕</button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              ` : ""}

              <!-- STATUS CHIPS + NOTES -->
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;">
                <div class="chip-list">
                  ${STATUS_CONDITIONS.slice(0, 8).map((st) => `
                    <button class="chip-toggle ${(c.statuses || []).includes(st) ? "on" : ""}" data-status-toggle="${escHtml(st)}" style="padding:2px 6px;font-size:10.5px;">${escHtml(st)}</button>
                  `).join("")}
                </div>
                <input type="text" data-cf="notes" value="${escHtml(c.notes || "")}" placeholder="Tactics / position notes..." style="max-width:260px;font-size:11.5px;padding:4px 7px;" />
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `}

    <!-- COVER HP & VEHICLES TRACKER (Corebook p. 182 & 190) -->
    <div class="panel panel-cyan">
      <div class="panel-title">
        <span>Battlefield Cover HP &amp; Vehicle SDP Tracker (${ls.cover_objects.length})</span>
        <div class="btn-row">
          <select id="fnf-add-cover" style="width:205px;">
            <option value="">+ Add Corebook Cover...</option>
            ${(srd.cover_hp_table || []).map((cv) => `<option value="${escHtml(cv.material)}::${cv.thick}">${escHtml(cv.material)} — Thick (${cv.thick} HP)</option><option value="${escHtml(cv.material)} (Thin)::${cv.thin}">${escHtml(cv.material)} — Thin (${cv.thin} HP)</option>`).join("")}
          </select>
          <select id="fnf-add-veh" style="width:190px;">
            <option value="">+ Add Vehicle (SDP)...</option>
            ${(srd.vehicles_catalog || []).map((v) => `<option value="${escHtml(v.name)}::${v.sdp}::${v.move}">${escHtml(v.name)} (${v.sdp} SDP · MOVE ${v.move})</option>`).join("")}
          </select>
        </div>
      </div>
      ${ls.cover_objects.length === 0 ? `<p style="color:var(--muted);font-size:12px;">Add concrete barricades, shipping containers, bulletproof shields, or chase vehicles to track HP/SDP live!</p>` : `
        <div class="grid-3">
          ${ls.cover_objects.map((obj, oi) => {
            const pct = Math.max(0, Math.round((obj.hp_current / Math.max(1, obj.hp_max)) * 100));
            return `
              <div style="background:var(--bg-card);border:1px solid ${obj.hp_current <= 0 ? "var(--red)" : "var(--border)"};padding:9px;border-radius:3px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <strong>${escHtml(obj.name)}</strong>
                  <button class="btn btn-danger btn-sm" data-cov-del="${oi}">✕</button>
                </div>
                <div style="font-family:var(--font-mono);font-size:11px;color:${obj.hp_current <= 0 ? "var(--red)" : "var(--cyan)"};margin-bottom:4px;">
                  ${obj.kind === "Vehicle" ? "SDP" : "HP"}: <strong>${obj.hp_current} / ${obj.hp_max}</strong> ${obj.move ? `· MOVE ${obj.move}` : ""} ${obj.hp_current <= 0 ? "(DESTROYED!)" : ""}
                </div>
                <div class="hp-bar-track" style="margin-bottom:6px;"><div class="hp-bar-fill" style="width:${pct}%;background:${obj.hp_current <= 0 ? "var(--red)" : "var(--cyan)"};"></div></div>
                <div style="display:flex;gap:4px;">
                  <button class="btn btn-danger btn-sm" data-cov-dmg="${oi}" data-val="5">−5</button>
                  <button class="btn btn-danger btn-sm" data-cov-dmg="${oi}" data-val="10">−10</button>
                  <button class="btn btn-danger btn-sm" data-cov-dmg="${oi}" data-val="15">−15</button>
                  <button class="btn btn-ghost btn-sm" data-cov-dmg="${oi}" data-val="-10">+10</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      `}
    </div>
  `;

  // Command bar events
  host.querySelector("#fnf-next")?.addEventListener("click", () => {
    if (!cmbs.length) return;
    ls.turn_index = (ls.turn_index + 1) % cmbs.length;
    if (ls.turn_index === 0) {
      ls.combat_round++;
      if (ls.response_countdown > 0) {
        ls.response_countdown--;
        if (ls.response_countdown === 0) {
          toast("🚨 REINFORCEMENTS / NCPD / CORP-SEC ARRIVE THIS ROUND!", "err");
          logSessionEvent(ls, "combat", "🚨 Response Countdown hit 0 — Law/Corp reinforcements arrive!");
        }
      }
      logSessionEvent(ls, "combat", `--- Round ${ls.combat_round} Begins ---`);
    }
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-prev")?.addEventListener("click", () => {
    if (!cmbs.length) return;
    ls.turn_index = (ls.turn_index - 1 + cmbs.length) % cmbs.length;
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-roll-all")?.addEventListener("click", () => {
    cmbs.forEach((c) => {
      const r = rollCpr1d10();
      c.initiative = (c.ref || 6) + r.total;
    });
    cmbs.sort((a, b) => b.initiative - a.initiative);
    ls.turn_index = 0;
    logSessionEvent(ls, "combat", `Rolled fresh Initiatives for all ${cmbs.length} combatants!`);
    toast("Rolled REF + 1d10 Initiative for all combatants!", "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-sort")?.addEventListener("click", () => {
    cmbs.sort((a, b) => b.initiative - a.initiative);
    store.markDirty();
    rerender();
  });

  const doSyncCrew = () => {
    const added = syncCrewIntoCombat(project);
    toast(added ? `Synced ${added} Crew PC(s) into combat!` : "Crew PCs updated on board.", "ok");
    store.markDirty();
    rerender();
  };
  host.querySelector("#fnf-sync-crew")?.addEventListener("click", doSyncCrew);
  host.querySelector("#fnf-empty-crew")?.addEventListener("click", doSyncCrew);

  host.querySelector("#fnf-empty-enc")?.addEventListener("click", () => {
    if (project.encounters?.[0]) {
      spawnEncounterIntoCombat(project, project.encounters[0].id, srd);
      store.markDirty();
      rerender();
    }
  });

  host.querySelector("#fnf-load-enc")?.addEventListener("change", (e) => {
    if (!e.target.value) return;
    const cnt = spawnEncounterIntoCombat(project, e.target.value, srd);
    toast(`Spawned ${cnt} hostile units & rolled Initiative!`, "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-spawn-cast")?.addEventListener("change", (e) => {
    const npc = (project.npcs || []).find((n) => n.id === e.target.value);
    if (!npc) return;
    const side = ["Contact / Ally", "Fixer / Client"].includes(npc.tier) ? "ally" : "enemy";
    const cmb = spawnNpcIntoCombat(project, npc, npc.name, side);
    ls.combatants.sort((a, b) => b.initiative - a.initiative);
    logSessionEvent(ls, "combat", `Spawned ${cmb.name} (Init ${cmb.initiative}).`);
    toast(`Added ${cmb.name} (Init ${cmb.initiative})`, "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-spawn-preset")?.addEventListener("change", (e) => {
    const pr = (srd.npc_presets || []).find((x) => x.preset_id === e.target.value);
    if (!pr) return;
    const cmb = spawnNpcIntoCombat(project, pr, pr.name, "enemy");
    ls.combatants.sort((a, b) => b.initiative - a.initiative);
    logSessionEvent(ls, "combat", `Spawned Corebook ${cmb.name} (Init ${cmb.initiative}).`);
    toast(`Spawned ${cmb.name} (Init ${cmb.initiative})`, "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-clear-dead")?.addEventListener("click", () => {
    ls.combatants = ls.combatants.filter((c) => !c.is_dead && !(c.side !== "pc" && c.hp_current <= 0));
    ls.turn_index = 0;
    store.markDirty();
    rerender();
  });

  host.querySelector("#fnf-reset-fight")?.addEventListener("click", () => {
    if (!confirm("Clear the entire Initiative board?")) return;
    ls.combatants = [];
    ls.combat_round = 1;
    ls.turn_index = 0;
    store.markDirty();
    rerender();
  });

  // Combatant card interactions
  host.querySelectorAll("[data-cmb-id]").forEach((card) => {
    const cmb = cmbs.find((c) => c.id === card.dataset.cmbId);
    if (!cmb) return;

    card.querySelectorAll("[data-cf]").forEach((el) => {
      el.addEventListener("input", () => {
        const k = el.dataset.cf;
        cmb[k] = k === "initiative" ? (parseInt(el.value, 10) || 0) : el.value;
        store.markDirty();
      });
    });

    card.querySelectorAll("[data-sp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const loc = btn.dataset.sp;
        const delta = parseInt(btn.dataset.delta, 10);
        if (loc === "head") cmb.head_sp = Math.max(0, cmb.head_sp + delta);
        else cmb.body_sp = Math.max(0, cmb.body_sp + delta);
        syncCombatantToCrew(project, cmb);
        store.markDirty();
        rerender();
      });
    });

    card.querySelectorAll("[data-c-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.cAct;
        const dmgInp = card.querySelector("[data-dmg-val]");
        const modeSel = card.querySelector("[data-dmg-mode]");
        if (act === "set_turn") {
          ls.turn_index = cmbs.findIndex((x) => x.id === cmb.id);
        } else if (act === "dup") {
          const copy = JSON.parse(JSON.stringify(cmb));
          copy.id = uid("cmb");
          copy.name = `${cmb.name} (Copy)`;
          ls.combatants.push(copy);
        } else if (act === "del") {
          ls.combatants = ls.combatants.filter((x) => x.id !== cmb.id);
        } else if (act === "apply_dmg") {
          const raw = parseInt(dmgInp?.value, 10) || 0;
          if (raw <= 0) { toast("Enter raw damage amount first.", "err"); return; }
          const res = applyDamageToCombatant(project, cmb, raw, modeSel?.value || "body");
          toast(res.summary, res.pen > 0 ? "err" : "info");
        } else if (act === "heal") {
          const amt = parseInt(dmgInp?.value, 10) || 5;
          cmb.hp_current = Math.min(cmb.hp_max, cmb.hp_current + amt);
          cmb.is_dead = false;
          syncCombatantToCrew(project, cmb);
          logSessionEvent(ls, "combat", `${cmb.name} healed +${amt} HP (${cmb.hp_current}/${cmb.hp_max}).`);
          toast(`${cmb.name} healed +${amt} HP`, "ok");
        } else if (act === "crit_body" || act === "crit_head") {
          const loc = act === "crit_head" ? "Head" : "Body";
          const inj = rollCriticalInjury(srd, loc, cmb.injuries);
          cmb.injuries.push(inj);
          cmb.hp_current = Math.max(0, cmb.hp_current - 5);
          if (inj.death_save_mod) cmb.death_save_penalty = (cmb.death_save_penalty || 0) + inj.death_save_mod;
          syncCombatantToCrew(project, cmb);
          const msg = `⚡ CRITICAL INJURY (${loc} 2d6=${inj.roll}) on ${cmb.name}: ${inj.name}! (−5 Direct Bonus HP → ${cmb.hp_current}/${cmb.hp_max})`;
          logSessionEvent(ls, "combat", msg);
          toast(msg, "err");
        } else if (act === "death_save") {
          const roll = d(10);
          const total = roll + (cmb.death_save_penalty || 0);
          const failed = roll === 10 || total >= cmb.body;
          if (failed) {
            cmb.is_dead = true;
            const msg = `☠ DEATH SAVE FAILED for ${cmb.name}: rolled ${roll} + ${cmb.death_save_penalty} = ${total} vs BODY ${cmb.body}. FLATLINED!`;
            logSessionEvent(ls, "combat", msg);
            toast(msg, "err");
          } else {
            cmb.death_save_penalty = (cmb.death_save_penalty || 0) + 1;
            const msg = `✓ DEATH SAVE PASSED for ${cmb.name}: rolled ${roll} + ${cmb.death_save_penalty - 1} = ${total} < BODY ${cmb.body}! (Next penalty: +${cmb.death_save_penalty})`;
            logSessionEvent(ls, "combat", msg);
            toast(msg, "ok");
          }
        } else if (act === "stabilize") {
          cmb.hp_current = 1;
          cmb.is_dead = false;
          cmb.death_save_penalty = (cmb.injuries || []).reduce((a, i) => a + (i.quick_fixed ? 0 : (i.death_save_mod || 0)), 0);
          if (!cmb.statuses.includes("Stabilized")) cmb.statuses.push("Stabilized");
          syncCombatantToCrew(project, cmb);
          logSessionEvent(ls, "combat", `✚ ${cmb.name} stabilized back to 1 HP!`);
          toast(`${cmb.name} stabilized to 1 HP!`, "ok");
        }
        store.markDirty();
        rerender();
      });
    });

    card.querySelectorAll("[data-wpn-fire]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = cmb.weapons[parseInt(btn.dataset.wpnFire, 10)];
        if (!w) return;
        if (w.ammo_max > 0 && w.ammo_current <= 0) {
          toast(`${cmb.name}'s ${w.name} is EMPTY — Click ↻ to Reload!`, "err");
          return;
        }
        if (w.ammo_max > 0) w.ammo_current--;
        const res = rollDamageDice(w.damage);
        const msg = `${cmb.name} fires ${w.name} (${w.damage}): [${res.rolls.join(", ")}] = ${res.total} DMG${res.isCrit ? " ⚡ CRITICAL INJURY! (2+ sixes!)" : ""}`;
        logSessionEvent(ls, "roll", msg);
        toast(msg, res.isCrit ? "err" : "info");
        store.markDirty();
        rerender();
      });
    });

    card.querySelectorAll("[data-wpn-reload]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = cmb.weapons[parseInt(btn.dataset.wpnReload, 10)];
        if (w) {
          w.ammo_current = w.ammo_max;
          logSessionEvent(ls, "combat", `${cmb.name} reloaded ${w.name} (${w.ammo_max}/${w.ammo_max}).`);
          store.markDirty();
          rerender();
        }
      });
    });

    card.querySelectorAll("[data-inj-qf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inj = cmb.injuries[parseInt(btn.dataset.injQf, 10)];
        if (inj) { inj.quick_fixed = !inj.quick_fixed; syncCombatantToCrew(project, cmb); store.markDirty(); rerender(); }
      });
    });

    card.querySelectorAll("[data-inj-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmb.injuries.splice(parseInt(btn.dataset.injDel, 10), 1);
        syncCombatantToCrew(project, cmb);
        store.markDirty();
        rerender();
      });
    });

    card.querySelectorAll("[data-status-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = btn.dataset.statusToggle;
        if (!cmb.statuses) cmb.statuses = [];
        if (cmb.statuses.includes(st)) cmb.statuses = cmb.statuses.filter((x) => x !== st);
        else cmb.statuses.push(st);
        store.markDirty();
        rerender();
      });
    });
  });

  // Cover & Vehicles handlers
  host.querySelector("#fnf-add-cover")?.addEventListener("change", (e) => {
    if (!e.target.value) return;
    const [name, hp] = e.target.value.split("::");
    ls.cover_objects.push({ id: uid("cov"), name, kind: "Cover", hp_max: parseInt(hp, 10) || 20, hp_current: parseInt(hp, 10) || 20, move: 0, notes: "" });
    store.markDirty();
    rerender();
  });
  host.querySelector("#fnf-add-veh")?.addEventListener("change", (e) => {
    if (!e.target.value) return;
    const [name, sdp, mv] = e.target.value.split("::");
    ls.cover_objects.push({ id: uid("cov"), name, kind: "Vehicle", hp_max: parseInt(sdp, 10) || 50, hp_current: parseInt(sdp, 10) || 50, move: parseInt(mv, 10) || 20, notes: "" });
    store.markDirty();
    rerender();
  });
  host.querySelectorAll("[data-cov-dmg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const obj = ls.cover_objects[parseInt(btn.dataset.covDmg, 10)];
      const val = parseInt(btn.dataset.val, 10);
      if (obj) {
        obj.hp_current = Math.max(0, Math.min(obj.hp_max, obj.hp_current - val));
        logSessionEvent(ls, "combat", `${obj.name} took ${val} dmg (${obj.hp_current}/${obj.hp_max}).`);
        store.markDirty();
        rerender();
      }
    });
  });
  host.querySelectorAll("[data-cov-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ls.cover_objects.splice(parseInt(btn.dataset.covDel, 10), 1);
      store.markDirty();
      rerender();
    });
  });
}

// ---------------------------------------------------------------------------
// SUB-TAB RENDERER: LIVE NET ARCHITECTURE RUN CONSOLE
// ---------------------------------------------------------------------------

export function renderNetRunTab(host, project, srd, rerender) {
  const ls = ensureLiveSession(project);
  const nr = ls.net_run;
  const activeNet = (project.net_architectures || []).find((n) => n.id === nr.net_id) || null;
  const demonInfo = activeNet && activeNet.demon !== "None" ? srd.demons[activeNet.demon] : null;

  host.innerHTML = `
    <div class="hero-banner hero-cyan" style="background-image:url('${HERO_ART.netrun}');padding:14px 16px;">
      <div style="position:relative;z-index:2;">
        <div class="btn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div class="btn-row">
            <select id="nr-pick-net" style="max-width:260px;">
              <option value="">⌘ Select Adventure NET Architecture...</option>
              ${(project.net_architectures || []).map((n) => `<option value="${n.id}" ${nr.net_id === n.id ? "selected" : ""}>${escHtml(n.name)} (${n.difficulty} · ${n.floors.length}F)</option>`).join("")}
            </select>
            <button class="btn btn-primary btn-sm" id="nr-jack-in">⚡ Jack In / Reset Run</button>
          </div>
          ${activeNet ? `
          <div class="btn-row">
            <span class="badge badge-cyan">FLOOR F${nr.current_floor} (${escHtml(nr.current_branch)})</span>
            <span class="badge badge-amber">NET ACTIONS: ${nr.net_actions_left} / ${nr.net_actions_max}</span>
            <button class="btn btn-ghost btn-sm" id="nr-spend-act">−1 Action</button>
            <button class="btn btn-cyan btn-sm" id="nr-new-turn">↻ New NET Turn</button>
          </div>` : ""}
        </div>

        ${activeNet ? `
        <div class="grid-4" style="gap:8px;">
          <div class="field" style="margin:0;"><label>Netrunner Handle</label><input type="text" id="nr-name" value="${escHtml(nr.netrunner_name)}" /></div>
          <div class="field" style="margin:0;"><label>Interface Rank</label><input type="number" min="1" max="10" id="nr-rank" value="${nr.interface_rank}" /></div>
          <div class="field" style="margin:0;"><label>Planted Virus at Bottom</label><input type="text" id="nr-virus" value="${escHtml(nr.virus_planted)}" placeholder="e.g. Backdoor / Wipe Logs..." /></div>
          <div class="field" style="margin:0;"><label>Quick Interface Roll</label>
            <button class="btn btn-cyan btn-block" id="nr-roll-intf">🎲 Roll Interface (+${nr.interface_rank} + 1d10)</button>
          </div>
        </div>` : `<p style="color:var(--ink-soft);margin:6px 0 0 0;">Pick any NET Architecture from your adventure and click <strong>Jack In</strong> to run floors, Black ICE REZ, Passwords, Control Nodes, and Demons live!</p>`}
      </div>
    </div>

    ${activeNet ? `
      ${demonInfo ? `
      <div class="panel" style="border-left:4px solid var(--red);background:var(--red-dim);padding:11px 14px;">
        <div class="btn-row" style="justify-content:space-between;">
          <div>
            <strong style="color:#FFF;font-size:14px;">👹 DEMON: ${escHtml(activeNet.demon.toUpperCase())}</strong>
            <span class="badge badge-red">REZ ${nr.demon_rez_current} / ${nr.demon_rez_max}</span>
            <span class="badge badge-amber">INTF ${demonInfo.interface} · CN +${demonInfo.combat_number} · ${nr.demon_actions_left}/${demonInfo.net_actions} NET ACT</span>
            <div style="font-size:11.5px;color:var(--ink-soft);margin-top:3px;"><strong>Triggers:</strong> ${escHtml(activeNet.demon_triggers || demonInfo.icon)}</div>
          </div>
          <div class="btn-row">
            <button class="btn btn-danger btn-sm" id="nr-demon-dmg">−3d6 Sword REZ</button>
            <button class="btn btn-amber btn-sm" id="nr-demon-atk">🎲 Demon Attack (CN +${demonInfo.combat_number})</button>
            <button class="btn btn-ghost btn-sm" id="nr-demon-zap">🎲 Zap (Intf +${demonInfo.interface})</button>
          </div>
        </div>
      </div>` : ""}

      <div class="grid-2" style="align-items:start;">
        <!-- FLOOR-BY-FLOOR INTERACTIVE ELEVATOR -->
        <div class="panel">
          <div class="panel-title"><span>Elevator Floors — Tap Floor to Move Netrunner</span></div>
          ${[...activeNet.floors].sort((a, b) => a.floor_number - b.floor_number).map((fl) => {
            const here = nr.current_floor === fl.floor_number && nr.current_branch === (fl.branch || "Main");
            const isCracked = (nr.cracked_floor_ids || []).includes(fl.id);
            const isCtrl = (nr.controlled_floor_ids || []).includes(fl.id);
            const isCopied = (nr.copied_floor_ids || []).includes(fl.id);
            const flIce = (nr.ice_instances || []).filter((ic) => ic.floor_id === fl.id);

            return `
              <div style="background:${here ? "rgba(6,182,212,0.14)" : "var(--bg-card)"};border:1.5px solid ${here ? "var(--cyan)" : "var(--border)"};padding:9px;margin-bottom:7px;border-radius:3px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button class="btn ${here ? "btn-cyan" : "btn-ghost"} btn-sm" data-nr-move="${fl.floor_number}::${escHtml(fl.branch || "Main")}">
                      ${here ? "▶ HERE" : `Move F${fl.floor_number}`}
                    </button>
                    <span class="badge badge-mono">${escHtml(fl.branch || "Main")}</span>
                    <strong>${escHtml(fl.label || fl.node_type)}</strong>
                    ${fl.dv ? `<span class="badge badge-amber">DV${fl.dv}</span>` : ""}
                  </div>
                  <div class="btn-row">
                    ${fl.node_type === "Password" ? `<button class="btn btn-sm ${isCracked ? "btn-cyan" : "btn-ghost"}" data-nr-flag="cracked::${fl.id}">${isCracked ? "🔓 Cracked" : "🔒 Locked"}</button>` : ""}
                    ${fl.node_type === "Control Node" ? `<button class="btn btn-sm ${isCtrl ? "btn-cyan" : "btn-ghost"}" data-nr-flag="controlled::${fl.id}">${isCtrl ? "✓ Seized" : "Seize Node"}</button>` : ""}
                    ${fl.node_type === "File" ? `<button class="btn btn-sm ${isCopied ? "btn-cyan" : "btn-ghost"}" data-nr-flag="copied::${fl.id}">${isCopied ? "✓ Extracted/Wiped" : "Extract File"}</button>` : ""}
                  </div>
                </div>
                ${fl.details ? `<div style="font-size:11.5px;color:var(--ink-soft);margin-top:4px;">${escHtml(fl.details)}</div>` : ""}
                ${flIce.length ? `
                  <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:5px;">
                    ${flIce.map((ic) => `<span class="badge ${ic.status === "Derezzed" ? "badge-mono" : ic.status === "Active / Chasing" ? "badge-red" : "badge-amber"}">${escHtml(ic.name)} · REZ ${ic.rez_current}/${ic.rez_max} (${ic.status})</span>`).join("")}
                  </div>` : ""}
              </div>`;
          }).join("")}
        </div>

        <!-- ACTIVE BLACK ICE TRACKER -->
        <div class="panel">
          <div class="panel-title"><span>Black ICE Combat Console (${(nr.ice_instances || []).length})</span></div>
          ${(nr.ice_instances || []).length === 0 ? `<p style="color:var(--muted);">No Black ICE installed in this NET Architecture.</p>` : `
            ${nr.ice_instances.map((ic, idx) => {
              const info = srd.black_ice[ic.base_name || ic.name.split(" #")[0]] || { per: 4, spd: 4, atk: 4, def: 2, effect: "" };
              const pct = Math.max(0, Math.round((ic.rez_current / Math.max(1, ic.rez_max)) * 100));
              return `
                <div style="background:var(--bg-card);border:1px solid ${ic.status === "Active / Chasing" ? "var(--red)" : "var(--border)"};padding:10px;margin-bottom:8px;border-radius:3px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                    <div>
                      <strong>${escHtml(ic.name)}</strong> <span class="badge badge-mono">F${ic.floor_number} ${escHtml(ic.branch)}</span>
                      <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--cyan);">PER ${info.per} · SPD ${info.spd} · ATK ${info.atk} · DEF ${info.def}</div>
                    </div>
                    <select data-ice-status="${idx}" style="width:142px;padding:3px 6px;font-size:11px;">
                      ${["Waiting", "Active / Chasing", "Slid Away", "Derezzed"].map((s) => `<option ${ic.status === s ? "selected" : ""}>${s}</option>`).join("")}
                    </select>
                  </div>
                  <div style="font-size:11.5px;color:var(--ink-soft);margin-bottom:6px;">${escHtml(info.effect)}</div>
                  <div style="font-family:var(--font-mono);font-size:11px;margin-bottom:3px;">REZ: <strong>${ic.rez_current} / ${ic.rez_max}</strong></div>
                  <div class="hp-bar-track" style="margin-bottom:7px;"><div class="hp-bar-fill" style="width:${pct}%;background:var(--red);"></div></div>
                  <div class="btn-row">
                    <button class="btn btn-amber btn-sm" data-ice-act="spd" data-idx="${idx}">⚡ Speed (+${info.spd})</button>
                    <button class="btn btn-danger btn-sm" data-ice-act="atk" data-idx="${idx}">⚔ Attack (+${info.atk})</button>
                    <button class="btn btn-cyan btn-sm" data-ice-act="sword" data-idx="${idx}">🗡 −3d6 Sword</button>
                    <button class="btn btn-ghost btn-sm" data-ice-act="ban" data-idx="${idx}">−5 REZ</button>
                  </div>
                </div>`;
            }).join("")}
          `}
        </div>
      </div>
    ` : ""}
  `;

  host.querySelector("#nr-jack-in")?.addEventListener("click", () => {
    const nid = host.querySelector("#nr-pick-net")?.value;
    if (!nid) { toast("Select a NET Architecture first.", "err"); return; }
    launchNetRun(project, nid, srd);
    toast("Jacked into NET Architecture!", "ok");
    store.markDirty();
    rerender();
  });

  host.querySelector("#nr-pick-net")?.addEventListener("change", (e) => {
    if (e.target.value && e.target.value !== nr.net_id) {
      launchNetRun(project, e.target.value, srd);
      store.markDirty();
      rerender();
    }
  });

  if (activeNet) {
    host.querySelector("#nr-name")?.addEventListener("input", (e) => { nr.netrunner_name = e.target.value; store.markDirty(); });
    host.querySelector("#nr-virus")?.addEventListener("input", (e) => { nr.virus_planted = e.target.value; store.markDirty(); });
    host.querySelector("#nr-rank")?.addEventListener("input", (e) => {
      nr.interface_rank = Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 4));
      nr.net_actions_max = netActionsForInterface(nr.interface_rank);
      store.markDirty();
    });
    host.querySelector("#nr-spend-act")?.addEventListener("click", () => {
      nr.net_actions_left = Math.max(0, nr.net_actions_left - 1);
      store.markDirty();
      rerender();
    });
    host.querySelector("#nr-new-turn")?.addEventListener("click", () => {
      nr.net_actions_left = nr.net_actions_max;
      if (demonInfo) nr.demon_actions_left = demonInfo.net_actions;
      store.markDirty();
      rerender();
    });
    host.querySelector("#nr-roll-intf")?.addEventListener("click", () => {
      const r = rollCpr1d10();
      const tot = nr.interface_rank + r.total;
      const msg = `⌘ ${nr.netrunner_name} Interface (${nr.interface_rank}) + ${r.label} = ${tot}`;
      logSessionEvent(ls, "net", msg);
      toast(msg, r.crit === "success" ? "ok" : r.crit === "fail" ? "err" : "info");
      store.markDirty();
    });

    host.querySelector("#nr-demon-dmg")?.addEventListener("click", () => {
      const r = rollDamageDice("3d6");
      nr.demon_rez_current = Math.max(0, nr.demon_rez_current - r.total);
      const msg = `⌘ ${activeNet.demon} Demon took ${r.total} REZ dmg → ${nr.demon_rez_current}/${nr.demon_rez_max}${nr.demon_rez_current === 0 ? " (DEREZZED!)" : ""}`;
      logSessionEvent(ls, "net", msg);
      toast(msg, "ok");
      store.markDirty();
      rerender();
    });
    host.querySelector("#nr-demon-atk")?.addEventListener("click", () => {
      const r = rollCpr1d10();
      const msg = `👹 ${activeNet.demon} Control Node Attack: CN ${demonInfo.combat_number} + ${r.label} = ${demonInfo.combat_number + r.total}`;
      logSessionEvent(ls, "net", msg);
      toast(msg, "err");
      store.markDirty();
    });
    host.querySelector("#nr-demon-zap")?.addEventListener("click", () => {
      const r = rollCpr1d10();
      const msg = `👹 ${activeNet.demon} Zap: Intf ${demonInfo.interface} + ${r.label} = ${demonInfo.interface + r.total} (1d6 brain dmg on hit)`;
      logSessionEvent(ls, "net", msg);
      toast(msg, "err");
      store.markDirty();
    });

    host.querySelectorAll("[data-nr-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [flNum, br] = btn.dataset.nrMove.split("::");
        nr.current_floor = parseInt(flNum, 10);
        nr.current_branch = br;
        logSessionEvent(ls, "net", `${nr.netrunner_name} moved to Floor F${nr.current_floor} (${br}).`);
        store.markDirty();
        rerender();
      });
    });

    host.querySelectorAll("[data-nr-flag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [kind, fid] = btn.dataset.nrFlag.split("::");
        const key = `${kind}_floor_ids`;
        if (!nr[key]) nr[key] = [];
        if (nr[key].includes(fid)) nr[key] = nr[key].filter((x) => x !== fid);
        else {
          nr[key].push(fid);
          logSessionEvent(ls, "net", `${nr.netrunner_name} ${kind} node on Floor F${nr.current_floor}!`);
        }
        store.markDirty();
        rerender();
      });
    });

    host.querySelectorAll("[data-ice-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        nr.ice_instances[parseInt(sel.dataset.iceStatus, 10)].status = sel.value;
        store.markDirty();
        rerender();
      });
    });

    host.querySelectorAll("[data-ice-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ic = nr.ice_instances[parseInt(btn.dataset.idx, 10)];
        const act = btn.dataset.iceAct;
        const info = srd.black_ice[ic.base_name || ic.name.split(" #")[0]] || { spd: 4, atk: 4 };
        if (act === "spd") {
          const r = rollCpr1d10();
          ic.status = "Active / Chasing";
          const msg = `⚡ ${ic.name} Speed Check: SPD ${info.spd} + ${r.label} = ${info.spd + r.total}`;
          logSessionEvent(ls, "net", msg);
          toast(msg, "err");
        } else if (act === "atk") {
          const r = rollCpr1d10();
          const msg = `⚔ ${ic.name} Attack: ATK ${info.atk} + ${r.label} = ${info.atk + r.total}`;
          logSessionEvent(ls, "net", msg);
          toast(msg, "err");
        } else if (act === "sword") {
          const r = rollDamageDice("3d6");
          ic.rez_current = Math.max(0, ic.rez_current - r.total);
          if (ic.rez_current === 0) ic.status = "Derezzed";
          const msg = `🗡 Sword hits ${ic.name} for ${r.total} REZ → ${ic.rez_current}/${ic.rez_max}`;
          logSessionEvent(ls, "net", msg);
          toast(msg, "ok");
        } else if (act === "ban") {
          ic.rez_current = Math.max(0, ic.rez_current - 5);
          if (ic.rez_current === 0) ic.status = "Derezzed";
        }
        store.markDirty();
        rerender();
      });
    });
  }
}
