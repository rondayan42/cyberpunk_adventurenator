// Serverless Client-Side Cyberpunk RED Engine (IndexedDB Storage + Corebook Rules/Generators/Validator)
// Automatically used on phones, GitHub Pages, Cloudflare Pages, or offline PWA mode when the Python PC server isn't running.

const DB_NAME = "cpr_adventurenator_db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const LS_FALLBACK_KEY = "cpr_adventurenator_projects_v1";

let _dbPromise = null;
let _srdCache = null;

function newId(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function openDb() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return _dbPromise;
}

function lsReadAll() {
  try {
    return JSON.parse(localStorage.getItem(LS_FALLBACK_KEY) || "[]");
  } catch (_) {
    return [];
  }
}

function lsWriteAll(arr) {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(arr));
  } catch (_) {}
}

async function dbGetAllProjects() {
  const db = await openDb();
  if (!db) return lsReadAll();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, "readonly");
    const req = tx.objectStore(STORE_PROJECTS).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetProject(id) {
  const db = await openDb();
  if (!db) return lsReadAll().find((p) => p.id === id) || null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, "readonly");
    const req = tx.objectStore(STORE_PROJECTS).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function dbPutProject(proj) {
  const db = await openDb();
  if (!db) {
    const all = lsReadAll().filter((p) => p.id !== proj.id);
    all.push(proj);
    lsWriteAll(all);
    return proj;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, "readwrite");
    const req = tx.objectStore(STORE_PROJECTS).put(proj);
    req.onsuccess = () => resolve(proj);
    req.onerror = () => reject(req.error);
  });
}

async function dbDeleteProject(id) {
  const db = await openDb();
  if (!db) {
    lsWriteAll(lsReadAll().filter((p) => p.id !== id));
    return true;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, "readwrite");
    const req = tx.objectStore(STORE_PROJECTS).delete(id);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

async function ensureSeeded() {
  const existing = await dbGetAllProjects();
  if (existing.length > 0) return existing;
  try {
    const res = await fetch("./data/seed_projects.json");
    if (res.ok) {
      const seeds = await res.json();
      for (const proj of seeds) {
        await dbPutProject(proj);
      }
      return seeds;
    }
  } catch (_) {}
  return [];
}

export async function getReferenceOffline() {
  if (_srdCache) return _srdCache;
  const res = await fetch("./data/srd_bundle.json");
  if (!res.ok) throw new Error("Failed to load offline Cyberpunk RED SRD bundle.");
  _srdCache = await res.json();
  return _srdCache;
}

export async function listProjectsOffline() {
  const all = await ensureSeeded();
  all.sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  return {
    projects: all.map((raw) => ({
      id: raw.id,
      title: raw.title || "Untitled",
      subtitle: raw.subtitle || "",
      author: raw.author || "",
      adventure_format: raw.adventure_format || "oneshot_screamsheet",
      cover_image: raw.cover_image || "",
      genre_tags: raw.genre_tags || [],
      primary_district: raw.primary_district || "",
      episode_count: (raw.episodes || []).length,
      beat_count: (raw.episodes || []).reduce((acc, ep) => acc + ((ep.beat_chart?.nodes) || []).length, 0),
      npc_count: (raw.npcs || []).length,
      updated_at: raw.updated_at || "",
    })),
  };
}

export async function getProjectOffline(id) {
  await ensureSeeded();
  const proj = await dbGetProject(id);
  if (!proj) throw new Error("Project not found in local device storage.");
  return proj;
}

export async function saveProjectOffline(id, proj) {
  const copy = JSON.parse(JSON.stringify(proj));
  copy.id = id;
  copy.updated_at = nowIso();
  return dbPutProject(copy);
}

export async function deleteProjectOffline(id) {
  await dbDeleteProject(id);
  return { deleted: true, id };
}

export async function duplicateProjectOffline(id) {
  const orig = await dbGetProject(id);
  if (!orig) throw new Error("Project not found");
  const copy = JSON.parse(JSON.stringify(orig));
  copy.id = newId("adv");
  copy.title = `${orig.title} (Copy)`;
  copy.created_at = nowIso();
  copy.updated_at = nowIso();
  return dbPutProject(copy);
}

export async function importProjectOffline(payload) {
  if (!payload || typeof payload !== "object" || !payload.title) {
    throw new Error("Invalid adventure JSON file.");
  }
  const copy = JSON.parse(JSON.stringify(payload));
  if (!copy.id) copy.id = newId("adv");
  copy.updated_at = nowIso();
  return dbPutProject(copy);
}

export async function createProjectOffline(req) {
  const srd = await getReferenceOffline();
  const tpl = srd.adventure_templates[req.template_key] || srd.adventure_templates.oneshot_caper;
  const fmt = req.adventure_format || tpl.format || "oneshot_screamsheet";
  const title = req.title || "Untitled Night City Gig";

  const nodes = tpl.beats.map(([btype, subtype, btitle, bx, by]) => ({
    id: newId("beat"),
    type: btype,
    subtype,
    title: btitle,
    summary: `${subtype} beat — describe what happens and what pushes the story forward.`,
    duration_minutes: 30,
    x: Number(bx),
    y: Number(by),
    read_aloud: "",
    gm_notes: "",
    fail_forward: "",
    clues: [],
    skill_checks: [],
    linked_npc_ids: [],
    linked_location_ids: [],
    linked_net_ids: [],
    linked_encounter_ids: [],
    linked_handout_ids: [],
    linked_clock_ids: [],
    linked_episode_id: null,
    tags: [],
  }));

  const edges = tpl.edges
    .filter(([s, t]) => s < nodes.length && t < nodes.length)
    .map(([s, t, label, style]) => ({
      id: newId("edge"),
      source: nodes[s].id,
      target: nodes[t].id,
      label,
      style,
    }));

  const ep1 = {
    id: newId("ep"),
    number: 1,
    title: fmt !== "oneshot_screamsheet" ? "Episode 1: Opening Gig" : title,
    subtitle: tpl.name,
    episode_type: "gig",
    status: "draft",
    synopsis: "Initial episode seeded from template.",
    gm_prep_notes: "",
    opening_read_aloud: "",
    pay_tier: "typical",
    custom_pay_eb: 1000,
    beat_chart: { nodes, edges, layout_direction: "LR" },
  };

  const episodes = [ep1];
  let campaign_beat_chart = { nodes: [], edges: [], layout_direction: "LR" };

  if (["mini_campaign", "full_campaign", "sandbox_district"].includes(fmt)) {
    const e2n = [
      ["hook", "Looming Threat", "Fallout from Episode 1", 100, 200],
      ["development", "Clue", "Uncover the Deeper Backer", 450, 200],
      ["cliffhanger", "Battle", "Faction Retaliation", 800, 200],
      ["climax", "Final Battle", "Strike the Stronghold", 1150, 200],
      ["resolution", "Ending Cliffhanger", "Power Vacuum Opens", 1500, 200],
    ].map(([type, subtype, btitle, x, y]) => ({
      id: newId("beat"), type, subtype, title: btitle, summary: "", duration_minutes: 30, x, y,
      read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [],
      linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], linked_episode_id: null, tags: [],
    }));
    const e2e = [];
    for (let i = 0; i < e2n.length - 1; i++) {
      e2e.push({ id: newId("edge"), source: e2n[i].id, target: e2n[i + 1].id, label: "", style: "main" });
    }
    const ep2 = {
      id: newId("ep"), number: 2, title: "Episode 2: Escalation", subtitle: "The factions strike back",
      episode_type: fmt === "sandbox_district" ? "sandbox_thread" : "gig", status: "draft",
      synopsis: "", gm_prep_notes: "", opening_read_aloud: "", pay_tier: "typical", custom_pay_eb: 1000,
      beat_chart: { nodes: e2n, edges: e2e, layout_direction: "LR" },
    };
    episodes.push(ep2);

    const cn = [
      { id: newId("beat"), type: "hook", subtype: "Looming Threat", title: `Act I: ${ep1.title}`, duration_minutes: 240, x: 100, y: 200, linked_episode_id: ep1.id },
      { id: newId("beat"), type: "downtime", subtype: "Faction Clock Interlude", title: "Between Gigs: Hustles & Clocks", duration_minutes: 30, x: 460, y: 200, linked_episode_id: null },
      { id: newId("beat"), type: "cliffhanger", subtype: "Battle", title: `Act II: ${ep2.title}`, duration_minutes: 240, x: 820, y: 200, linked_episode_id: ep2.id },
      { id: newId("beat"), type: "climax", subtype: "Final Battle", title: "Act III: Campaign Climax", duration_minutes: 240, x: 1180, y: 200, linked_episode_id: null },
      { id: newId("beat"), type: "resolution", subtype: "Greater Threat", title: "Epilogue: Night City Remembers", duration_minutes: 60, x: 1540, y: 200, linked_episode_id: null },
    ].map((x) => ({
      summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [],
      linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [],
      ...x,
    }));
    campaign_beat_chart = {
      nodes: cn,
      edges: [
        { id: newId("edge"), source: cn[0].id, target: cn[1].id, label: "Aftermath", style: "main" },
        { id: newId("edge"), source: cn[1].id, target: cn[2].id, label: "Clock Advances", style: "main" },
        { id: newId("edge"), source: cn[2].id, target: cn[3].id, label: "Point of No Return", style: "main" },
        { id: newId("edge"), source: cn[3].id, target: cn[4].id, label: "Finale", style: "main" },
      ],
      layout_direction: "LR",
    };
  }

  const proj = {
    id: newId("adv"),
    title,
    subtitle: `${tpl.name} // Cyberpunk RED`,
    author: req.author || "Gamemaster",
    version: "v1.0",
    created_at: nowIso(),
    updated_at: nowIso(),
    adventure_format: fmt,
    genre_tags: ["Caper / Heist", "Street Level"],
    team_archetype: "Mercenaries / Caper Crew",
    party_size: 4,
    recommended_rank: "Starting Edgerunners (Role Rank 4)",
    primary_zone: req.primary_zone || "Rebuilding Urban Center",
    primary_district: req.primary_district || "Watson Development",
    year_setting: "Night City, 2045 (Time of the Red)",
    content_warnings: "Cyberpunk violence, corporate exploitation, body horror.",
    cover_image: "",
    tagline: "",
    player_pitch: "",
    rest_of_the_story: "",
    hub_and_campaign_frame: "",
    lifepath_hooks: "",
    role_spotlights: (srd.roles || []).map((r) => ({ role: r.role, hook_or_moment: "" })),
    atmosphere_mood: "Acid drizzle over neon-slick asphalt, crimson dust hanging in the upper atmosphere, distant AV-4 turbines.",
    campaign_beat_chart,
    episodes,
    locations: [],
    npcs: [],
    encounters: [],
    random_encounters: [],
    net_architectures: [],
    factions: [],
    clocks: [],
    handouts: [],
    rewards: {
      job_tier: "Typical (1,000eb)",
      base_payout_per_pc: 1000,
      advance_eb: 0,
      bonus_payouts: "",
      fixer_cut_notes: "",
      loot_items: [],
      recommended_ip_min: 40,
      recommended_ip_max: 60,
      ip_warrior_note: "",
      ip_socializer_note: "",
      ip_explorer_note: "",
      ip_roleplayer_note: "",
      reputation_events: "",
      consequences_success: "",
      consequences_failure: "",
      sequel_hooks: "",
    },
    pdf_options: {
      theme: "official_red",
      page_size: "Letter",
      packet_mode: "full_book",
      two_column_scenes: true,
      include_cover: true,
      include_toc: true,
      include_overview: true,
      include_beat_charts: true,
      include_scenes: true,
      include_locations: true,
      include_npcs: true,
      include_encounters: true,
      include_net_architectures: true,
      include_factions_clocks: true,
      include_rewards: true,
      include_handouts: true,
      include_gm_reference_appendix: false,
      cover_motif: "skyline",
    },
    custom_notes: "",
  };

  return dbPutProject(proj);
}

// ---------------------------------------------------------------------------
// Corebook Random Generators & Cost / Balance / Readiness Calculators
// ---------------------------------------------------------------------------

const RAND_CLIENTS = [
  "Nervous Biotechnica mid-level bio-engineer",
  "Well-connected Watson Fixer owing a blood debt",
  "Burned-out NCPD detective working off the books",
  "Underground Rockerboy whose bandmate vanished",
  "Desperate Reclaimer council elder",
  "Smooth-talking Petrochem whistleblower",
  "Paranoid independent Netrunner speaking only via proxy",
  "Retired Solo running a neighborhood noodle bar",
  "Trauma Team paramedic who saw something they shouldn't have",
  "Aldecaldo Nomad scout stranded in South Night City",
];

const RAND_OBJECTIVES = [
  "steal an airgapped pre-War memory core before a Corporate audit",
  "extract a biosculpted defector hiding in a Hot Zone squat",
  "sabotage an automated Zhirafa drone depot starving a local block",
  "recover a stolen cybernetic prototype before Maelstrom installs it",
  "expose a Night City Council bribe live on the Data Pool",
  "escort an unmarked cryo-container past three rival gang checkpoints",
  "hunt down a stealthy cyberpsycho stalking Midnight Market vendors",
  "infiltrate a flooded NCART tunnel to pull salvage from a 2023 vault",
];

const RAND_TWISTS = [
  "The client is actually the target's estranged sibling trying to erase their own debt.",
  "The 'data chip' contains a dormant pre-Krash rogue subroutine actively rewriting nearby Agents.",
  "A rival Edgerunner crew was hired by the SAME Fixer as expendable bait.",
  "The target doesn't want to be rescued—they staged their kidnapping to disappear.",
  "Mid-run, Trauma Team drops in because a guard accidentally triggered a stolen Executive card.",
  "An Inquisitor sleeper cell is already inside the facility planting C4.",
  "One of the Crew's Lifepath Enemies is leading the opposing security detail.",
  "The payout is real, but the Eurobucks are tracked with chemical tracers by the Weng Fang Tong.",
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export async function generateGigSeedOffline() {
  const srd = await getReferenceOffline();
  const zone = pick(srd.night_city_zones);
  const district = pick(zone.districts);
  const gang = pick(srd.night_city_gangs);
  const tod = pick(["Daytime", "Evening", "Midnight"]);
  return {
    client: pick(RAND_CLIENTS),
    objective: pick(RAND_OBJECTIVES),
    twist: pick(RAND_TWISTS),
    zone: zone.zone,
    district,
    threat_rating: zone.threat,
    faction_involved: `${gang.name} (${gang.type})`,
    street_encounter: `[${tod}] ${pick(srd.street_encounters[tod])}`,
  };
}

const LOBBY_TABLE = [
  ["File", null, 6], ["Password", null, 6], ["Password", null, 8],
  ["Black ICE", ["Skunk"], null], ["Black ICE", ["Wisp"], null], ["Black ICE", ["Killer"], null],
];

const BODY_TABLES = {
  Basic: {
    3: ["Black ICE", ["Hellhound"]], 4: ["Black ICE", ["Sabertooth"]], 5: ["Black ICE", ["Raven", "Raven"]],
    6: ["Black ICE", ["Hellhound"]], 7: ["Black ICE", ["Wisp"]], 8: ["Black ICE", ["Raven"]],
    9: ["Password", null], 10: ["File", null], 11: ["Control Node", null], 12: ["Password", null],
    13: ["Black ICE", ["Skunk"]], 14: ["Black ICE", ["Asp"]], 15: ["Black ICE", ["Scorpion"]],
    16: ["Black ICE", ["Killer", "Skunk"]], 17: ["Black ICE", ["Wisp", "Wisp", "Wisp"]], 18: ["Black ICE", ["Liche"]],
  },
  Standard: {
    3: ["Black ICE", ["Hellhound", "Hellhound"]], 4: ["Black ICE", ["Hellhound", "Killer"]], 5: ["Black ICE", ["Skunk", "Skunk"]],
    6: ["Black ICE", ["Sabertooth"]], 7: ["Black ICE", ["Scorpion"]], 8: ["Black ICE", ["Hellhound"]],
    9: ["Password", null], 10: ["File", null], 11: ["Control Node", null], 12: ["Password", null],
    13: ["Black ICE", ["Asp"]], 14: ["Black ICE", ["Killer"]], 15: ["Black ICE", ["Liche"]],
    16: ["Black ICE", ["Asp"]], 17: ["Black ICE", ["Raven", "Raven", "Raven"]], 18: ["Black ICE", ["Liche", "Raven"]],
  },
  Uncommon: {
    3: ["Black ICE", ["Kraken"]], 4: ["Black ICE", ["Hellhound", "Scorpion"]], 5: ["Black ICE", ["Hellhound", "Killer"]],
    6: ["Black ICE", ["Raven", "Raven"]], 7: ["Black ICE", ["Sabertooth"]], 8: ["Black ICE", ["Hellhound"]],
    9: ["Password", null], 10: ["File", null], 11: ["Control Node", null], 12: ["Password", null],
    13: ["Black ICE", ["Killer"]], 14: ["Black ICE", ["Liche"]], 15: ["Black ICE", ["Dragon"]],
    16: ["Black ICE", ["Asp", "Raven"]], 17: ["Black ICE", ["Dragon", "Wisp"]], 18: ["Black ICE", ["Giant"]],
  },
  Advanced: {
    3: ["Black ICE", ["Hellhound", "Hellhound", "Hellhound"]], 4: ["Black ICE", ["Asp", "Asp"]], 5: ["Black ICE", ["Hellhound", "Liche"]],
    6: ["Black ICE", ["Wisp", "Wisp", "Wisp"]], 7: ["Black ICE", ["Hellhound", "Sabertooth"]], 8: ["Black ICE", ["Kraken"]],
    9: ["Password", null], 10: ["File", null], 11: ["Control Node", null], 12: ["Password", null],
    13: ["Black ICE", ["Giant"]], 14: ["Black ICE", ["Dragon"]], 15: ["Black ICE", ["Killer", "Scorpion"]],
    16: ["Black ICE", ["Kraken"]], 17: ["Black ICE", ["Raven", "Wisp", "Hellhound"]], 18: ["Black ICE", ["Dragon", "Dragon"]],
  },
};

export function calculateNetCostSync(srd, net) {
  const floors = net.floors || [];
  const n = floors.length;
  const perFloor = n <= 6 ? 1000 : n <= 12 ? 5000 : 10000;
  const portable = n <= 6;
  const maxCn = n <= 6 ? 2 : n <= 12 ? 3 : 99;

  const dvCostMap = { 6: 500, 8: 1000, 10: 5000, 12: 10000 };
  const defMap = Object.fromEntries((srd.defenses || []).map((d) => [d.name, d.cost]));

  let nodesCost = 0, iceCost = 0, defensesCost = 0, cnCount = 0;
  for (const fl of floors) {
    if (["Password", "File", "Control Node"].includes(fl.node_type)) {
      nodesCost += dvCostMap[fl.dv || 8] || 1000;
      if (fl.node_type === "Control Node") {
        cnCount++;
        if (fl.defense_type && defMap[fl.defense_type]) defensesCost += defMap[fl.defense_type];
      }
    } else if (fl.node_type === "Black ICE") {
      const ices = fl.black_ice || [];
      const mult = Math.max(1, Math.min(3, ices.length));
      for (const iceName of ices) {
        iceCost += (srd.black_ice[iceName]?.cost || 500) * mult;
      }
    }
  }
  const demonCost = srd.demons[net.demon || "None"]?.cost || 0;
  const floorBase = n * perFloor;
  return {
    floor_count: n,
    portable,
    max_control_nodes: maxCn,
    control_nodes_used: cnCount,
    floor_base_cost: floorBase,
    nodes_cost: nodesCost,
    ice_cost: iceCost,
    demon_cost: demonCost,
    defenses_cost: defensesCost,
    total_eb: floorBase + nodesCost + iceCost + demonCost + defensesCost,
  };
}

export async function generateNetArchOffline(difficulty = "Standard", floorCount = null) {
  const srd = await getReferenceOffline();
  const diff = BODY_TABLES[difficulty] ? difficulty : "Standard";
  const baseDv = srd.net_difficulty[diff].dv;
  const total = floorCount && floorCount >= 3 && floorCount <= 18
    ? floorCount
    : Math.max(4, Math.min(12, randInt(1, 6) + randInt(1, 6) + randInt(1, 6)));

  let branches = 0;
  while (branches < 2 && total >= 5 && randInt(1, 10) >= 7) branches++;

  const branchAlloc = [];
  let rem = total;
  if (branches >= 1) {
    const b1 = Math.max(1, Math.min(3, Math.floor(rem / 3)));
    branchAlloc.push(["Branch A", 2, b1]);
    rem -= b1;
  }
  if (branches >= 2 && rem >= 5) {
    const b2 = Math.max(1, Math.min(2, Math.floor(rem / 3)));
    branchAlloc.push(["Branch B", Math.min(3, rem - 1), b2]);
    rem -= b2;
  }
  const mainCount = Math.max(3, rem);

  const used = new Set();
  const floors = [];
  let cnCount = 0;

  for (let i = 1; i <= mainCount; i++) {
    if (i <= 2) {
      let chosen = pick(LOBBY_TABLE);
      for (let t = 0; t < 10; t++) {
        const cand = pick(LOBBY_TABLE);
        const sig = `${cand[0]}:${(cand[1] || []).join(",")}`;
        if (cand[0] === "File" || !used.has(sig)) { used.add(sig); chosen = cand; break; }
      }
      const [nt, ice, ldv] = chosen;
      floors.push({
        id: newId("flr"), floor_number: i, branch: "Main", branch_from_floor: null,
        node_type: nt, label: ice ? ice.join(", ") : nt, dv: nt !== "Black ICE" ? ldv : null,
        black_ice: ice || [], details: nt === "File" ? "Lobby directory / visitor log" : nt === "Password" ? "Facility access password" : "", defense_type: "",
      });
    } else {
      floors.push(rollBodyFloor(i, "Main", null));
    }
  }
  for (const [bName, bAfter, bCnt] of branchAlloc) {
    for (let j = 1; j <= bCnt; j++) {
      floors.push(rollBodyFloor(bAfter + j, bName, j === 1 ? bAfter : null));
    }
  }

  function rollBodyFloor(idx, bName, bFrom) {
    const table = BODY_TABLES[diff];
    let chosen = table[10];
    for (let t = 0; t < 12; t++) {
      const r = randInt(1, 6) + randInt(1, 6) + randInt(1, 6);
      const cand = table[r];
      const sig = `${cand[0]}:${(cand[1] || []).join(",")}`;
      if (cand[0] === "File" || cand[0] === "Control Node" || !used.has(sig)) { used.add(sig); chosen = cand; break; }
    }
    const [nt, ice] = chosen;
    let defense = "", details = "";
    if (nt === "Control Node") {
      cnCount++;
      defense = pick(["Observation Cameras", "Automated Turret", "Electronic Door Locks", "Laser Grid", "Electrical Flooring"]);
      details = `Controls ${defense} in Meatspace.`;
    } else if (nt === "File") {
      details = pick(["Encrypted security logs", "Financial ledger / blackmail", "Facility schematics & patrol schedule", "Research data / corporate secrets"]);
    } else if (nt === "Password") {
      details = "Known by Security Chief or Facility Admin.";
    }
    return {
      id: newId("flr"), floor_number: idx, branch: bName, branch_from_floor: bFrom,
      node_type: nt, label: ice ? ice.join(", ") : (defense ? `Control Node (${defense})` : nt),
      dv: nt !== "Black ICE" ? baseDv : null, black_ice: ice || [], details, defense_type: defense,
    };
  }

  const demon = cnCount > 0 ? ({ Basic: "Imp", Standard: "Imp", Uncommon: "Efreet", Advanced: "Balron" }[diff]) : "None";
  const arch = {
    difficulty: diff,
    demon,
    demon_triggers: demon !== "None" ? "Attacks intruders spotted on Cameras without valid Corp RFID badge." : "",
    floors,
  };
  arch.cost = calculateNetCostSync(srd, arch);
  return arch;
}

export function evaluateEncounterBalanceSync(enc, partySize = 4) {
  const weights = { Mook: 1, Lieutenant: 2, "Mini-Boss": 3, Boss: 4 };
  const enemyPower = (enc.units || []).reduce((acc, u) => acc + (weights[u.tier] || 1) * Math.max(1, u.quantity || 1), 0);
  const ratio = enemyPower / Math.max(1, partySize || 4);
  let rating = "Empty", color = "#64748B";
  if (enemyPower > 0) {
    if (ratio <= 0.75) { rating = "Skirmish / Easy"; color = "#10B981"; }
    else if (ratio <= 1.25) { rating = "Balanced (Standard)"; color = "#06B6D4"; }
    else if (ratio <= 1.75) { rating = "Dangerous / Climactic"; color = "#F59E0B"; }
    else { rating = "Deadly / Overwhelming"; color = "#E61E2A"; }
  }
  return { enemy_power: enemyPower, party_power: partySize, ratio: Math.round(ratio * 100) / 100, rating, color };
}

export function auditProjectOffline(project) {
  const checks = [];
  const add = (name, passed, detail, category = "Core") => checks.push({ name, passed, detail, category });

  add("Title & Premise", Boolean(project.title?.trim() && project.player_pitch?.trim()),
    project.player_pitch?.trim() ? "Adventure has both a Title and Player Pitch." : "Add a Player Pitch in Overview.", "Overview");
  add("The Rest of the Story (GM Truth)", Boolean(project.rest_of_the_story?.trim()),
    project.rest_of_the_story?.trim() ? "GM behind-the-scenes truth is documented." : "Fill in 'The Rest of the Story' so GMs know what's really happening.", "Overview");
  add("Lifepath / Role Hooks", Boolean(project.lifepath_hooks?.trim() || (project.role_spotlights || []).some((r) => r.hook_or_moment?.trim())),
    project.lifepath_hooks?.trim() ? "Character tie-ins are ready." : "Add Lifepath Hooks or Role Spotlights.", "Overview");

  let totalBeats = 0, totalMinutes = 0;
  const beatIssues = [];
  for (const ep of project.episodes || []) {
    const nodes = ep.beat_chart?.nodes || [];
    const edges = ep.beat_chart?.edges || [];
    totalBeats += nodes.length;
    totalMinutes += nodes.reduce((a, n) => a + (n.duration_minutes || 30), 0);
    if (!nodes.length) beatIssues.push({ severity: "error", message: `${ep.title} has no beats yet.` });
    if (!nodes.some((n) => n.type === "hook")) beatIssues.push({ severity: "warning", message: `${ep.title}: Missing a Hook beat.` });
    if (!nodes.some((n) => n.type === "climax")) beatIssues.push({ severity: "warning", message: `${ep.title}: Missing a Climax beat.` });
    if (!nodes.some((n) => n.type === "resolution")) beatIssues.push({ severity: "warning", message: `${ep.title}: Missing a Resolution beat.` });
    const nm = Object.fromEntries(nodes.map((n) => [n.id, n]));
    for (const e of edges) {
      const s = nm[e.source], t = nm[e.target];
      if (s && t && e.style === "main" && s.type === "cliffhanger" && t.type === "cliffhanger") {
        beatIssues.push({ severity: "warning", message: `${ep.title}: Back-to-back Cliffhangers ('${s.title}' → '${t.title}').` });
      }
    }
  }

  if (["mini_campaign", "full_campaign", "sandbox_district"].includes(project.adventure_format)) {
    const cn = (project.campaign_beat_chart?.nodes || []).length;
    add("Master Campaign Arc Chart", cn > 0, cn > 0 ? `${cn} arc nodes linking your campaign.` : "Map your multi-episode flow in the Master Campaign Arc chart.", "Campaign");
  }

  add("Beat Charts Structured", totalBeats >= 3 && !beatIssues.some((i) => i.severity === "error"),
    `${(project.episodes || []).length} episode(s), ${totalBeats} total beats (~${(totalMinutes / 60).toFixed(1)} hrs table time).`, "Beat Charts");

  const hasRA = (project.episodes || []).some((ep) => (ep.beat_chart?.nodes || []).some((n) => n.read_aloud?.trim()));
  add("Read-Aloud Atmosphere", hasRA, hasRA ? "Boxed Read-Aloud descriptions included." : "Add sensory Read-Aloud prose to key beats.", "Manuscript");
  add("Night City Locations", (project.locations || []).length > 0, `${(project.locations || []).length} location(s) with Threat Ratings.`, "World");
  add("Cast & NPC Statblocks", (project.npcs || []).length > 0, `${(project.npcs || []).length} NPC(s) built.`, "World");
  add("Player Handouts / Screamsheets", (project.handouts || []).length > 0, `${(project.handouts || []).length} player handout(s) ready.`, "Handouts");
  add("Payouts & Improvement Points", Boolean(project.rewards?.base_payout_per_pc > 0 && project.rewards?.recommended_ip_max > 0),
    `${project.rewards?.base_payout_per_pc || 0}eb/PC · ${project.rewards?.recommended_ip_min || 0}-${project.rewards?.recommended_ip_max || 0} IP.`, "Rewards");

  const passed = checks.filter((c) => c.passed).length;
  return {
    score: Math.round((passed / Math.max(1, checks.length)) * 100),
    passed,
    total: checks.length,
    total_beats: totalBeats,
    estimated_hours: Math.round((totalMinutes / 60) * 10) / 10,
    checks,
    beat_issues: beatIssues,
    encounter_balances: (project.encounters || []).map((e) => ({ id: e.id, name: e.name, ...evaluateEncounterBalanceSync(e, project.party_size) })),
  };
}

export function exportMarkdownOffline(proj) {
  const lines = [
    `# ${proj.title}`,
    `*${proj.subtitle}*`,
    "",
    `- **Format:** ${proj.adventure_format}`,
    `- **District:** ${proj.primary_district} (${proj.primary_zone})`,
    `- **Party Size:** ${proj.party_size} · **Team:** ${proj.team_archetype}`,
    `- **Pay Tier:** ${proj.rewards?.job_tier} (${proj.rewards?.base_payout_per_pc}eb/PC)`,
    "",
    "## Background (Player Pitch)",
    proj.player_pitch || "",
    "",
    "## The Rest of the Story (GM Only)",
    proj.rest_of_the_story || "",
    "",
  ];
  for (const ep of proj.episodes || []) {
    lines.push(`## Episode ${ep.number}: ${ep.title}`, ep.synopsis || "", "");
    (ep.beat_chart?.nodes || []).forEach((b, idx) => {
      lines.push(`### Beat #${idx + 1} [${b.type.toUpperCase()} — ${b.subtype}] ${b.title} (${b.duration_minutes}m)`);
      if (b.read_aloud) lines.push(`> **Read Aloud:** ${b.read_aloud}`, "");
      if (b.gm_notes) lines.push(b.gm_notes, "");
      if (b.fail_forward) lines.push(`**Losing the Beat:** ${b.fail_forward}`, "");
    });
  }
  return lines.join("\n");
}
