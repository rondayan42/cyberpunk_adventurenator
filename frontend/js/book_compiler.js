// Pure Browser Vector SVG Renderers + Complete Cyberpunk RED Book HTML/Print-to-PDF Compiler
// Mirrors backend/svg_renderer.py & backend/templates/adventure_pdf.html so Phone/Serverless PWA produces identical books!

import { calculateNetCostSync, evaluateEncounterBalanceSync } from "./offline_engine.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function md(value) {
  if (!value) return "";
  return esc(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, '<code style="font-family:Consolas,monospace;font-size:8.4pt;">$1</code>')
    .replace(/\n/g, "<br>");
}

function wrapText(text, maxChars = 24, maxLines = 2) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (cur.length + w.length + (cur ? 1 : 0) <= maxChars) {
      cur = `${cur} ${w}`.trim();
    } else {
      if (cur) lines.push(cur);
      cur = w.slice(0, maxChars);
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (words.join(" ").length > lines.join(" ").length && lines.length) {
    lines[lines.length - 1] = lines[lines.length - 1].slice(0, Math.max(1, maxChars - 1)) + "…";
  }
  return lines;
}

const BEAT_PALETTES = {
  official_red: {
    canvas_bg: "#FAF8F7", grid: "#ECE6E4", card_bg: "#FFFFFF", card_text: "#14151A", muted: "#5A5F6D",
    edge_main: "#CC1E25", edge_branch: "#0284C7", edge_fail_forward: "#D97706", edge_secret: "#7C3AED", label_bg: "#FFFFFF",
    types: {
      hook: ["#D97706", "#FEF3C7"], development: ["#0284C7", "#E0F2FE"], cliffhanger: ["#CC1E25", "#FEE2E2"],
      climax: ["#BE123C", "#FFE4E6"], resolution: ["#059669", "#D1FAE5"], side_quest: ["#7C3AED", "#EDE9FE"], downtime: ["#475569", "#F1F5F9"],
    },
  },
  noir_dark: {
    canvas_bg: "#0D0F16", grid: "#1B2030", card_bg: "#151926", card_text: "#F1F5F9", muted: "#94A3B8",
    edge_main: "#E61E2A", edge_branch: "#06B6D4", edge_fail_forward: "#F59E0B", edge_secret: "#A855F7", label_bg: "#0D0F16",
    types: {
      hook: ["#F59E0B", "#2B2008"], development: ["#06B6D4", "#08242C"], cliffhanger: ["#E61E2A", "#2E090E"],
      climax: ["#F43F5E", "#360A18"], resolution: ["#10B981", "#06261C"], side_quest: ["#A855F7", "#210E36"], downtime: ["#64748B", "#161B26"],
    },
  },
  print_friendly: {
    canvas_bg: "#FFFFFF", grid: "#F0F0F0", card_bg: "#FFFFFF", card_text: "#111111", muted: "#444444",
    edge_main: "#111111", edge_branch: "#555555", edge_fail_forward: "#991B1B", edge_secret: "#666666", label_bg: "#FFFFFF",
    types: {
      hook: ["#111111", "#F3F4F6"], development: ["#333333", "#F9FAFB"], cliffhanger: ["#B91C1C", "#FEF2F2"],
      climax: ["#7F1D1D", "#FEE2E2"], resolution: ["#111111", "#F3F4F6"], side_quest: ["#444444", "#F5F5F5"], downtime: ["#555555", "#F9FAFB"],
    },
  },
};

export function renderBeatChartSvgClient(chart, theme = "official_red") {
  const pal = BEAT_PALETTES[theme] || BEAT_PALETTES.official_red;
  const nodes = chart?.nodes || [];
  const edges = chart?.edges || [];
  if (!nodes.length) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 110" width="100%"><rect width="600" height="110" fill="${pal.canvas_bg}" stroke="${pal.grid}"/><text x="300" y="60" text-anchor="middle" fill="${pal.muted}" font-family="Segoe UI, Arial, sans-serif" font-size="14">No beats defined in this chart yet.</text></svg>`;
  }

  const NODE_W = 228, NODE_H = 104, PAD = 64;
  const rawXs = [...new Set(nodes.map((n) => Math.round(n.x / 20) * 20))].sort((a, b) => a - b);
  let minDx = Infinity;
  for (let i = 0; i < rawXs.length - 1; i++) minDx = Math.min(minDx, rawXs[i + 1] - rawXs[i]);
  const scaleX = rawXs.length > 1 && minDx < 330 ? 1.24 : 1.0;

  const posMap = Object.fromEntries(nodes.map((n) => [n.id, [n.x * scaleX, n.y]]));
  const xs = nodes.map((n) => posMap[n.id][0]);
  const ys = nodes.map((n) => posMap[n.id][1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const maxX = Math.max(...xs) + NODE_W, maxY = Math.max(...ys) + NODE_H;
  const vbX = minX - PAD, vbY = minY - PAD;
  const vbW = Math.max(680, maxX - minX + PAD * 2);
  const vbH = Math.max(240, maxY - minY + PAD * 2);

  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX.toFixed(0)} ${vbY.toFixed(0)} ${vbW.toFixed(0)} ${vbH.toFixed(0)}" width="100%" style="display:block;max-height:520px;">`,
    "<defs>",
  ];
  for (const [k, ck] of [["main", "edge_main"], ["branch", "edge_branch"], ["fail_forward", "edge_fail_forward"], ["secret", "edge_secret"]]) {
    parts.push(`<marker id="arrow_${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${pal[ck]}"/></marker>`);
  }
  parts.push("</defs>");
  parts.push(`<rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="${pal.canvas_bg}" stroke="${pal.grid}" stroke-width="1.5"/>`);

  for (const edge of edges) {
    const src = nodeMap[edge.source], tgt = nodeMap[edge.target];
    if (!src || !tgt) continue;
    const [sx, sy] = posMap[src.id], [tx, ty] = posMap[tgt.id];
    const dx = (tx + NODE_W / 2) - (sx + NODE_W / 2);
    const dy = (ty + NODE_H / 2) - (sy + NODE_H / 2);
    let d, mx, my;
    if (Math.abs(dx) >= Math.abs(dy) * 0.75) {
      const x1 = dx >= 0 ? sx + NODE_W : sx, y1 = sy + NODE_H / 2;
      const x2 = dx >= 0 ? tx : tx + NODE_W, y2 = ty + NODE_H / 2;
      const cx = Math.max(45, Math.abs(x2 - x1) * 0.45);
      const c1x = dx >= 0 ? x1 + cx : x1 - cx, c2x = dx >= 0 ? x2 - cx : x2 + cx;
      d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${y1.toFixed(1)}, ${c2x.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      mx = (x1 + x2) / 2; my = (y1 + y2) / 2 - 14;
    } else {
      const x1 = sx + NODE_W / 2, y1 = dy >= 0 ? sy + NODE_H : sy;
      const x2 = tx + NODE_W / 2, y2 = dy >= 0 ? ty : ty + NODE_H;
      const cy = Math.max(40, Math.abs(y2 - y1) * 0.45);
      const c1y = dy >= 0 ? y1 + cy : y1 - cy, c2y = dy >= 0 ? y2 - cy : y2 + cy;
      d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${c1y.toFixed(1)}, ${x2.toFixed(1)} ${c2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      mx = (x1 + x2) / 2; my = (y1 + y2) / 2;
    }
    const style = edge.style || "main";
    const col = pal[`edge_${style}`] || pal.edge_main;
    const dash = style === "branch" ? ' stroke-dasharray="7,4"' : style === "fail_forward" ? ' stroke-dasharray="3,4"' : style === "secret" ? ' stroke-dasharray="10,4,2,4"' : "";
    parts.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4"${dash} marker-end="url(#arrow_${style})"/>`);
    if (edge.label) {
      const lbl = edge.label.slice(0, 28);
      const lw = Math.max(44, lbl.length * 6.2 + 12);
      parts.push(`<rect x="${(mx - lw / 2).toFixed(1)}" y="${(my - 11).toFixed(1)}" width="${lw.toFixed(1)}" height="18" rx="3" fill="${pal.label_bg}" stroke="${col}" stroke-width="1"/>`);
      parts.push(`<text x="${mx.toFixed(1)}" y="${(my + 2).toFixed(1)}" text-anchor="middle" fill="${col}" font-family="Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="700">${esc(lbl)}</text>`);
    }
  }

  nodes.forEach((node, idx) => {
    const [accent, tint] = pal.types[node.type] || ["#CC1E25", "#FEE2E2"];
    const [x, y] = posMap[node.id];
    const c = 10;
    const poly = `${x},${y} ${x + NODE_W - c},${y} ${x + NODE_W},${y + c} ${x + NODE_W},${y + NODE_H} ${x + c},${y + NODE_H} ${x},${y + NODE_H - c}`;
    const hdr = `${x},${y} ${x + NODE_W - c},${y} ${x + NODE_W},${y + c} ${x + NODE_W},${y + 26} ${x},${y + 26}`;
    parts.push(`<polygon points="${poly}" fill="${pal.card_bg}" stroke="${accent}" stroke-width="2"/>`);
    parts.push(`<polygon points="${hdr}" fill="${accent}"/>`);
    parts.push(`<text x="${x + 10}" y="${y + 17}" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="800">#${idx + 1} ${esc(node.type.replace("_", " ").toUpperCase())}</text>`);
    parts.push(`<text x="${x + NODE_W - 12}" y="${y + 17}" text-anchor="end" fill="#FFFFFF" opacity="0.92" font-family="Consolas, monospace" font-size="10">${node.duration_minutes || 30}m</text>`);
    let ty = y + 46;
    for (const tl of wrapText(node.title, 24, 2)) {
      parts.push(`<text x="${x + 10}" y="${ty}" fill="${pal.card_text}" font-family="Segoe UI, Arial, sans-serif" font-size="12.5" font-weight="700">${esc(tl)}</text>`);
      ty += 16;
    }
    const sub = String(node.subtype || "").slice(0, 28);
    parts.push(`<rect x="${x + 10}" y="${y + NODE_H - 25}" width="${Math.min(NODE_W - 20, Math.max(64, sub.length * 6 + 16))}" height="17" rx="2" fill="${tint}"/>`);
    parts.push(`<text x="${x + 16}" y="${y + NODE_H - 13}" fill="${accent}" font-family="Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="700">${esc(sub)}</text>`);
  });
  parts.push("</svg>");
  return parts.join("\n");
}

export function renderNetArchitectureSvgClient(net, srd, theme = "noir_dark") {
  const isDark = theme === "noir_dark";
  const bg = isDark ? "#0D0F16" : "#FFFFFF";
  const textCol = isDark ? "#F1F5F9" : "#14151A";
  const muted = isDark ? "#94A3B8" : "#5A5F6D";
  const red = isDark ? "#E61E2A" : "#C81E25";
  const cyan = isDark ? "#06B6D4" : "#0284C7";
  const amber = isDark ? "#F59E0B" : "#D97706";
  const cardBg = isDark ? "#161B28" : "#FDFBF9";
  const border = isDark ? "#2A3244" : "#DDD6D4";

  const floors = net.floors || [];
  const branches = ["Main"];
  for (const fl of floors) if (!branches.includes(fl.branch)) branches.push(fl.branch);
  const byBranch = Object.fromEntries(branches.map((b) => [b, []]));
  [...floors].sort((a, b) => a.floor_number - b.floor_number).forEach((fl) => byBranch[fl.branch].push(fl));

  const COL_W = 256, COL_GAP = 44, ROW_H = 74, TOP_PAD = net.demon && net.demon !== "None" ? 80 : 36, LEFT_PAD = 24;
  const maxFloor = Math.max(3, ...floors.map((f) => f.floor_number));
  const svgW = LEFT_PAD * 2 + branches.length * COL_W + Math.max(0, branches.length - 1) * COL_GAP;
  const svgH = TOP_PAD + maxFloor * ROW_H + 30;

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" style="display:block;max-width:${svgW}px;">`,
    `<rect width="${svgW}" height="${svgH}" fill="${bg}" stroke="${border}" stroke-width="1.5"/>`,
  ];

  if (net.demon && net.demon !== "None") {
    const d = srd.demons[net.demon] || {};
    parts.push(`<rect x="${LEFT_PAD}" y="12" width="${svgW - LEFT_PAD * 2}" height="42" fill="${red}" rx="2"/>`);
    parts.push(`<text x="${LEFT_PAD + 12}" y="30" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="800">DEMON: ${esc(net.demon.toUpperCase())} (REZ ${d.rez || 0} · INTF ${d.interface || 0} · ${d.net_actions || 0} NET ACT · CN ${d.combat_number || 14})</text>`);
    parts.push(`<text x="${LEFT_PAD + 12}" y="46" fill="#FFE4E6" font-family="Segoe UI, Arial, sans-serif" font-size="9.5">${esc((net.demon_triggers || d.icon || "").slice(0, 88))}</text>`);
  }

  const coords = {};
  branches.forEach((bName, bIdx) => {
    const cx = LEFT_PAD + bIdx * (COL_W + COL_GAP);
    parts.push(`<text x="${cx + COL_W / 2}" y="${TOP_PAD - 8}" text-anchor="middle" fill="${muted}" font-family="Consolas, monospace" font-size="10" font-weight="700">${esc(bName.toUpperCase())} SHAFT</text>`);
    let prevY = null;
    for (const fl of byBranch[bName]) {
      const y = TOP_PAD + (fl.floor_number - 1) * ROW_H + 8;
      coords[`${bName}:${fl.floor_number}`] = [cx, y];
      if (prevY !== null) {
        parts.push(`<line x1="${cx + COL_W / 2}" y1="${prevY + 56}" x2="${cx + COL_W / 2}" y2="${y}" stroke="${bName === "Main" ? red : cyan}" stroke-width="2.5"/>`);
      } else if (fl.branch !== "Main" && fl.branch_from_floor && coords[`Main:${fl.branch_from_floor}`]) {
        const [px, py] = coords[`Main:${fl.branch_from_floor}`];
        parts.push(`<path d="M ${px + COL_W} ${py + 28} L ${cx + COL_W / 2} ${py + 28} L ${cx + COL_W / 2} ${y}" fill="none" stroke="${cyan}" stroke-width="2.2" stroke-dasharray="5,3"/>`);
      }
      prevY = y;

      const accent = fl.node_type === "Black ICE" ? red : fl.node_type === "Control Node" ? amber : fl.node_type === "File" ? "#10B981" : fl.node_type === "Password" ? cyan : muted;
      parts.push(`<rect x="${cx}" y="${y}" width="${COL_W}" height="56" fill="${cardBg}" stroke="${accent}" stroke-width="2" rx="3"/>`);
      parts.push(`<rect x="${cx}" y="${y}" width="32" height="56" fill="${accent}"/>`);
      parts.push(`<text x="${cx + 16}" y="${y + 33}" text-anchor="middle" fill="#FFFFFF" font-family="Consolas, monospace" font-size="13" font-weight="800">F${fl.floor_number}</text>`);
      parts.push(`<text x="${cx + 42}" y="${y + 20}" fill="${textCol}" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700">${esc((fl.label || fl.node_type).slice(0, 30))}</text>`);

      let sub = fl.node_type;
      if (fl.node_type === "Black ICE" && fl.black_ice?.length) {
        sub = fl.black_ice.slice(0, 2).map((n) => `${n} (ATK ${srd.black_ice[n]?.atk ?? "?"} REZ ${srd.black_ice[n]?.rez ?? "?"})`).join(" · ");
      } else if (fl.dv) {
        const verb = { Password: "Backdoor", File: "Eye-Dee", "Control Node": "Control" }[fl.node_type] || "Check";
        sub = `${verb} DV${fl.dv}${fl.defense_type ? ` · ${fl.defense_type}` : ""}`;
      }
      parts.push(`<text x="${cx + 42}" y="${y + 36}" fill="${accent}" font-family="Consolas, monospace" font-size="9.5" font-weight="700">${esc(sub.slice(0, 36))}</text>`);
      if (fl.details) {
        parts.push(`<text x="${cx + 42}" y="${y + 49}" fill="${muted}" font-family="Segoe UI, Arial, sans-serif" font-size="8.5">${esc(fl.details.slice(0, 38))}</text>`);
      }
    }
  });
  parts.push("</svg>");
  return parts.join("\n");
}

export function renderClockSvgClient(clock, size = 68, theme = "official_red") {
  const segs = Math.max(2, Math.min(12, clock.segments || 6));
  const filled = Math.max(0, Math.min(segs, clock.filled || 0));
  const cx = size / 2, cy = size / 2, r = size * 0.43;
  const fillCol = ["Threat", "Faction Scheme", "Mission Timer"].includes(clock.clock_type) ? "#E61E2A" : "#06B6D4";
  const emptyCol = theme === "noir_dark" ? "#1D2230" : "#F4EFEF";
  const strokeCol = theme === "noir_dark" ? "#E2E8F0" : "#0F172A";
  let p = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`;
  for (let i = 0; i < segs; i++) {
    const a0 = -Math.PI / 2 + (2 * Math.PI * i) / segs;
    const a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / segs;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    p += `<path d="M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${i < filled ? fillCol : emptyCol}" stroke="${strokeCol}" stroke-width="1.6"/>`;
  }
  p += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.22).toFixed(1)}" fill="${strokeCol}"/></svg>`;
  return p;
}

function renderCoverArtSvgClient(motif = "skyline") {
  let art = "";
  if (motif === "circuit") {
    art = `<g stroke="#E61E2A" stroke-width="2" fill="none" opacity="0.45"><path d="M0 140 L180 140 L220 180 L420 180 L470 130 L800 130"/><path d="M0 240 L120 240 L160 280 L360 280 L410 330 L800 330"/><path d="M0 420 L260 420 L310 370 L580 370 L640 430 L800 430"/><circle cx="180" cy="140" r="6" fill="#E61E2A"/><circle cx="420" cy="180" r="6" fill="#E61E2A"/><circle cx="310" cy="370" r="6" fill="#06B6D4"/></g>`;
  } else if (motif === "crosshair") {
    art = `<g stroke="#E61E2A" fill="none" opacity="0.48"><circle cx="540" cy="240" r="170" stroke-width="2" stroke-dasharray="14 8"/><circle cx="540" cy="240" r="115" stroke-width="3"/><circle cx="540" cy="240" r="35" stroke-width="2" stroke="#06B6D4"/><line x1="540" y1="20" x2="540" y2="460" stroke-width="1.5"/><line x1="300" y1="240" x2="780" y2="240" stroke-width="1.5"/></g>`;
  } else if (motif === "netgrid") {
    for (let i = 0; i < 820; i += 45) art += `<line x1="${i}" y1="0" x2="${i}" y2="520" stroke="#E61E2A" stroke-width="1" opacity="0.22"/>`;
    for (let j = 0; j < 540; j += 45) art += `<line x1="0" y1="${j}" x2="800" y2="${j}" stroke="#06B6D4" stroke-width="1" opacity="0.18"/>`;
    art += `<polygon points="480,80 700,80 730,110 730,360 450,360 450,110" fill="none" stroke="#E61E2A" stroke-width="3" opacity="0.6"/>`;
  } else {
    art = `<defs><radialGradient id="redsun" cx="68%" cy="34%" r="48%"><stop offset="0%" stop-color="#FF2A36" stop-opacity="0.72"/><stop offset="55%" stop-color="#8A0E16" stop-opacity="0.34"/><stop offset="100%" stop-color="#090A0F" stop-opacity="0"/></radialGradient></defs><rect width="800" height="520" fill="url(#redsun)"/><circle cx="555" cy="185" r="118" fill="#E61E2A" opacity="0.28"/><g fill="#0A0B10" stroke="#E61E2A" stroke-width="1.2" opacity="0.95"><rect x="20" y="250" width="65" height="270"/><rect x="95" y="190" width="58" height="330"/><rect x="165" y="280" width="75" height="240"/><rect x="255" y="130" width="78" height="390"/><rect x="348" y="210" width="64" height="310"/><rect x="425" y="95" width="90" height="425"/><rect x="530" y="165" width="74" height="355"/><rect x="618" y="220" width="66" height="300"/><rect x="696" y="145" width="88" height="375"/></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">${art}</svg>`;
}

const FORMAT_LABELS = {
  oneshot_screamsheet: "SCREAMSHEET ONE-SHOT",
  multi_session_gig: "MULTI-SESSION GIG",
  mini_campaign: "MINI-CAMPAIGN ARC",
  full_campaign: "CAMPAIGN SOURCEBOOK",
  sandbox_district: "NIGHT CITY SANDBOX",
};

function resolveAssetUrl(u) {
  if (!u) return "";
  if (u.startsWith("data:") || u.startsWith("http:") || u.startsWith("https:")) return u;
  try { return new URL(u, window.location.href).href; } catch (_) { return u; }
}

export function compileAdventureBookHtml(project, options, srd) {
  const opts = options || project.pdf_options;
  const theme = opts.theme || "official_red";
  const totalMins = (project.episodes || []).reduce((acc, ep) => acc + (ep.beat_chart?.nodes || []).reduce((a, b) => a + (b.duration_minutes || 30), 0), 0);
  const estHours = (totalMins / 60).toFixed(1);

  const npcById = Object.fromEntries((project.npcs || []).map((n) => [n.id, n.name]));
  const locById = Object.fromEntries((project.locations || []).map((l) => [l.id, l.name]));
  const netById = Object.fromEntries((project.net_architectures || []).map((n) => [n.id, n.name]));
  const encById = Object.fromEntries((project.encounters || []).map((e) => [e.id, e.name]));
  const hndById = Object.fromEntries((project.handouts || []).map((h) => [h.id, h.title]));
  const clkById = Object.fromEntries((project.clocks || []).map((c) => [c.id, c.name]));

  const themeVars = theme === "noir_dark"
    ? "--page-bg:#0D0F16;--surface:#151926;--surface-alt:#1C2133;--ink:#EEF2F7;--muted:#94A3B8;--red:#E61E2A;--red-tint:#231117;--amber:#F59E0B;--border:#2B3348;--table-stripe:#181D2B;--read-aloud-bg:#1B1218;"
    : theme === "print_friendly"
    ? "--page-bg:#FFFFFF;--surface:#FFFFFF;--surface-alt:#F6F6F6;--ink:#111111;--muted:#4B5563;--red:#991B1B;--red-tint:#F9FAFB;--amber:#374151;--border:#D1D5DB;--table-stripe:#F3F4F6;--read-aloud-bg:#F3F4F6;"
    : "--page-bg:#FFFFFF;--surface:#FFFFFF;--surface-alt:#FAF6F5;--ink:#16171C;--muted:#585D6A;--red:#CC1E25;--red-tint:#FBECE7;--amber:#B45309;--border:#E2D5D2;--table-stripe:#F9E3DC;--read-aloud-bg:#FDF2F0;";

  const sections = [];

  if (opts.include_cover) {
    sections.push(`
      <div class="cover-page">
        ${project.cover_image ? `<img class="cover-bg-img" src="${esc(resolveAssetUrl(project.cover_image))}" alt="Cover"/>` : renderCoverArtSvgClient(opts.cover_motif)}
        <div class="cover-overlay"></div>
        <div class="cover-frame"></div>
        <div class="cover-top">
          <span class="cover-kicker">CYBERPUNK RED // ${FORMAT_LABELS[project.adventure_format] || "ADVENTURE"}</span>
          ${opts.packet_mode === "player_handouts" ? `<span class="cover-packet-pill">PLAYER HANDOUT PACKET (NO SPOILERS)</span>` : opts.packet_mode === "gm_runbook" ? `<span class="cover-packet-pill">GM COMPACT RUNBOOK</span>` : ""}
        </div>
        <div class="cover-mid">
          <h1 class="cover-title">${esc(project.title)}</h1>
          ${project.subtitle ? `<p class="cover-subtitle">${esc(project.subtitle)}</p>` : ""}
          ${project.tagline ? `<p class="cover-tagline">"${esc(project.tagline)}"</p>` : ""}
          <div class="cover-meta-grid">
            <div class="cover-meta-item"><span class="lbl">Setting / District</span><span class="val">${esc(project.primary_district)}</span></div>
            <div class="cover-meta-item"><span class="lbl">Recommended Crew</span><span class="val">${project.party_size} Edgerunners · ${esc(project.team_archetype)}</span></div>
            <div class="cover-meta-item"><span class="lbl">Scope &amp; Playtime</span><span class="val">${(project.episodes || []).length} Ep · ~${estHours} hrs</span></div>
            <div class="cover-meta-item"><span class="lbl">Job Pay Tier</span><span class="val">${esc(project.rewards?.job_tier || "")}</span></div>
          </div>
          ${(project.genre_tags || []).length ? `<div class="cover-tags">${project.genre_tags.map((t) => `<span class="cover-tag">${esc(t)}</span>`).join("")}</div>` : ""}
        </div>
        <div class="cover-bottom"><div class="cover-footer-bar"><span>WRITTEN BY ${esc((project.author || "").toUpperCase())} · ${esc(project.version)}</span><span>${esc((project.year_setting || "").toUpperCase())}</span></div></div>
      </div>`);
  }

  if (opts.packet_mode === "player_handouts") {
    sections.push(`<div class="chapter-banner"><h1>PLAYER BRIEFING &amp; FIELD DOSSIER</h1><div class="sq-accent"></div></div>`);
    if (project.player_pitch) sections.push(`<div class="read-aloud"><span class="ra-label">THE WORD ON THE STREET</span>${md(project.player_pitch)}</div>`);
    if (project.content_warnings) sections.push(`<p style="font-size:8.4pt;color:var(--muted);"><strong>Content Notes:</strong> ${esc(project.content_warnings)}</p>`);
  } else {
    if (opts.include_toc) {
      const tocItems = [];
      if (opts.include_overview) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">01 //</span> MISSION BRIEF, GM TRUTH &amp; LIFEPATH HOOKS</span><span class="toc-sub">Overview</span></li>`);
      if (opts.include_factions_clocks && ((project.factions || []).length || (project.clocks || []).length)) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">02 //</span> FACTIONS &amp; TICKING CLOCKS</span><span class="toc-sub">${project.factions.length} Factions · ${project.clocks.length} Clocks</span></li>`);
      if (opts.include_beat_charts && (project.campaign_beat_chart?.nodes || []).length) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">03 //</span> MASTER CAMPAIGN ARC BEAT CHART</span><span class="toc-sub">${project.campaign_beat_chart.nodes.length} Arc Nodes</span></li>`);
      for (const ep of project.episodes || []) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">EP ${String(ep.number).padStart(2, "0")} //</span> ${esc(ep.title.toUpperCase())}</span><span class="toc-sub">${(ep.beat_chart?.nodes || []).length} Beats</span></li>`);
      if (opts.include_locations && (project.locations || []).length) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">LOC //</span> NIGHT CITY LOCATIONS &amp; TACTICAL SITES</span><span class="toc-sub">${project.locations.length} Locations</span></li>`);
      if (opts.include_npcs && (project.npcs || []).length) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">CAST //</span> DRAMATIS PERSONAE &amp; STATBLOCKS</span><span class="toc-sub">${project.npcs.length} NPCs</span></li>`);
      if (opts.include_encounters && ((project.encounters || []).length || (project.random_encounters || []).length)) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">FNF //</span> FRIDAY NIGHT FIREFIGHT ENCOUNTERS</span><span class="toc-sub">${project.encounters.length} Encounters</span></li>`);
      if (opts.include_net_architectures && (project.net_architectures || []).length) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">NET //</span> NET ARCHITECTURES &amp; BLACK ICE</span><span class="toc-sub">${project.net_architectures.length} Subnets</span></li>`);
      if (opts.include_rewards) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">PAY //</span> REWARDS, LOOT, IP &amp; AFTERMATH</span><span class="toc-sub">${project.rewards?.base_payout_per_pc || 0}eb/PC</span></li>`);
      if (opts.include_handouts && (project.handouts || []).length) tocItems.push(`<li class="toc-item"><span><span class="toc-cat">PROP //</span> TEAR-OUT SCREAMSHEETS &amp; PLAYER HANDOUTS</span><span class="toc-sub">${project.handouts.length} Handouts</span></li>`);
      sections.push(`<div class="chapter-banner"><h1>TABLE OF CONTENTS</h1><div class="sq-accent"></div></div><ul class="toc-list">${tocItems.join("")}</ul>`);
    }

    if (opts.include_overview) {
      const spots = (project.role_spotlights || []).filter((r) => r.hook_or_moment?.trim());
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>MISSION BRIEF &amp; GM OVERVIEW</h1><div class="sq-accent"></div></div>
        <div class="${opts.two_column_scenes ? "two-col" : ""}">
          ${project.player_pitch ? `<div class="sub-header"><span class="tri">▶</span> BACKGROUND (PLAYER PITCH)</div><p>${md(project.player_pitch)}</p>` : ""}
          ${project.rest_of_the_story ? `<div class="gm-secret-box"><div class="box-title">▶ THE REST OF THE STORY (GM EYES ONLY)</div><p>${md(project.rest_of_the_story)}</p></div>` : ""}
          ${project.hub_and_campaign_frame ? `<div class="sub-header"><span class="tri">▶</span> CAMPAIGN FRAME &amp; HUB</div><p>${md(project.hub_and_campaign_frame)}</p>` : ""}
          ${project.atmosphere_mood ? `<div class="sub-header"><span class="tri">▶</span> SETTING THE MOOD (ATMOSPHERE)</div><p>${md(project.atmosphere_mood)}</p>` : ""}
          ${project.lifepath_hooks ? `<div class="sub-header"><span class="tri">▶</span> WEAPONIZING LIFEPATHS</div><p>${md(project.lifepath_hooks)}</p>` : ""}
        </div>
        ${spots.length ? `<div class="sub-header"><span class="tri">▶</span> ROLE SPOTLIGHTS</div><table class="cpr-table"><thead><tr><th style="width:20%;">Role</th><th>Spotlight Moment</th></tr></thead><tbody>${spots.map((rs) => `<tr><td><strong>${esc(rs.role)}</strong></td><td>${esc(rs.hook_or_moment)}</td></tr>`).join("")}</tbody></table>` : ""}
      `);
    }

    if (opts.include_factions_clocks && ((project.factions || []).length || (project.clocks || []).length)) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>FACTIONS &amp; TICKING CLOCKS</h1><div class="sq-accent"></div></div>
        ${(project.clocks || []).length ? `<div class="sub-header"><span class="tri">▶</span> COUNTDOWN &amp; FACTION CLOCKS</div><div class="clock-grid">${project.clocks.map((c) => `<div class="clock-card"><div style="flex-shrink:0;">${renderClockSvgClient(c, 68, theme)}</div><div><div style="font-weight:800;font-size:9.8pt;">${esc(c.name)}</div><div style="font-family:Consolas,monospace;font-size:7.4pt;color:var(--red);margin-bottom:3px;">${esc((c.clock_type || "").toUpperCase())} · ${c.filled}/${c.segments} SEGMENTS</div>${c.advance_trigger ? `<div style="font-size:8pt;"><strong>Trigger:</strong> ${esc(c.advance_trigger)}</div>` : ""}${c.completion_outcome ? `<div style="font-size:8pt;"><strong>When Full:</strong> ${esc(c.completion_outcome)}</div>` : ""}</div></div>`).join("")}</div>` : ""}
        ${(project.factions || []).length ? `<div class="sub-header"><span class="tri">▶</span> THE WEB OF POWER (FACTIONS)</div><table class="cpr-table"><thead><tr><th style="width:22%;">Faction</th><th style="width:16%;">Turf &amp; Leader</th><th style="width:13%;">Crew Stance</th><th>Goals, Resources &amp; Relations</th></tr></thead><tbody>${project.factions.map((f) => `<tr><td><strong>${esc(f.name)}</strong><br><span style="font-size:7.6pt;color:var(--muted);">${esc(f.faction_type)}</span></td><td>${esc(f.turf)}<br><span style="font-size:7.6pt;color:var(--muted);">${esc(f.leader)}</span></td><td><strong style="color:var(--red);">${esc(f.crew_attitude)}</strong></td><td>${f.goals ? `<div><strong>Goal:</strong> ${esc(f.goals)}</div>` : ""}${f.resources ? `<div><strong>Assets:</strong> ${esc(f.resources)}</div>` : ""}${(f.relations || []).map((r) => `<div style="font-size:7.8pt;color:var(--muted);">→ <strong>${esc(r.stance)}</strong> with ${esc(r.target_faction)}: ${esc(r.notes)}</div>`).join("")}</td></tr>`).join("")}</tbody></table>` : ""}
      `);
    }

    if (opts.include_beat_charts && (project.campaign_beat_chart?.nodes || []).length) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>MASTER CAMPAIGN ARC BEAT CHART</h1><div class="sq-accent"></div></div>
        <div class="svg-frame">${renderBeatChartSvgClient(project.campaign_beat_chart, theme)}<div class="legend-bar"><span><strong style="color:#CC1E25;">━━</strong> Main Arc</span><span><strong style="color:#0284C7;">╌╌</strong> Player Branch</span><span><strong style="color:#D97706;">···</strong> Fail Forward</span><span><strong style="color:#7C3AED;">─·─</strong> Optional / Side</span></div></div>
      `);
    }

    for (const ep of project.episodes || []) {
      if (!opts.include_beat_charts && !opts.include_scenes) continue;
      const epHours = ((ep.beat_chart?.nodes || []).reduce((a, b) => a + (b.duration_minutes || 30), 0) / 60).toFixed(1);
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>${project.episodes.length > 1 ? `EPISODE ${ep.number}: ` : ""}${esc(ep.title)}</h1><div class="sq-accent"></div></div>
        ${ep.subtitle ? `<p style="font-style:italic;color:var(--muted);margin-top:-8px;">${esc(ep.subtitle)}</p>` : ""}
        ${ep.synopsis ? `<p>${md(ep.synopsis)}</p>` : ""}
        ${ep.gm_prep_notes ? `<div class="gm-secret-box"><div class="box-title">▶ GM PREP &amp; PACING NOTES</div><p>${md(ep.gm_prep_notes)}</p></div>` : ""}
        ${opts.include_beat_charts && (ep.beat_chart?.nodes || []).length ? `<div class="sub-header"><span class="tri">▶</span> BEAT CHART FLOWCHART (~${epHours} HRS)</div><div class="svg-frame">${renderBeatChartSvgClient(ep.beat_chart, theme)}<div class="legend-bar"><span><strong style="color:#CC1E25;">━━</strong> Main Path</span><span><strong style="color:#0284C7;">╌╌</strong> Branch / Choice</span><span><strong style="color:#D97706;">···</strong> Fail Forward</span><span><strong style="color:#7C3AED;">─·─</strong> Secret / Side</span></div></div>` : ""}
        ${opts.include_scenes && (ep.beat_chart?.nodes || []).length ? `<div class="sub-header"><span class="tri">▶</span> SCENE-BY-SCENE RUNBOOK</div>${ep.beat_chart.nodes.map((node, idx) => {
          const pills = [
            ...(node.linked_npc_ids || []).map((id) => npcById[id] ? `NPC: ${npcById[id]}` : null),
            ...(node.linked_location_ids || []).map((id) => locById[id] ? `LOC: ${locById[id]}` : null),
            ...(node.linked_net_ids || []).map((id) => netById[id] ? `NET: ${netById[id]}` : null),
            ...(node.linked_encounter_ids || []).map((id) => encById[id] ? `FNF: ${encById[id]}` : null),
            ...(node.linked_handout_ids || []).map((id) => hndById[id] ? `HANDOUT: ${hndById[id]}` : null),
            ...(node.linked_clock_ids || []).map((id) => clkById[id] ? `CLOCK: ${clkById[id]}` : null),
          ].filter(Boolean);
          return `<div class="beat-block type-${node.type}">
            <div class="beat-head"><div><span class="beat-badge">BEAT #${idx + 1} · ${esc(node.type.replace("_", " "))}</span> <span class="beat-meta">${esc(node.subtype)}</span></div><span class="beat-meta">~${node.duration_minutes} min</span></div>
            <h3 class="beat-title">${esc(node.title)}</h3>
            ${node.read_aloud ? `<div class="read-aloud"><span class="ra-label">READ ALOUD</span>${md(node.read_aloud)}</div>` : ""}
            <div class="${opts.two_column_scenes && (node.skill_checks || []).length ? "beat-inner-2col" : ""}">
              <div>
                ${node.gm_notes ? `<p>${md(node.gm_notes)}</p>` : node.summary ? `<p>${md(node.summary)}</p>` : ""}
                ${(node.clues || []).length ? `<p style="margin-bottom:2px;"><strong>Key Clues &amp; Revelations:</strong></p><ul>${node.clues.map((c) => `<li>${md(c)}</li>`).join("")}</ul>` : ""}
                ${node.fail_forward ? `<div class="fail-forward-box"><strong>Losing the Beat (Fail Forward):</strong> ${md(node.fail_forward)}</div>` : ""}
              </div>
              ${(node.skill_checks || []).length ? `<div><table class="cpr-table" style="margin-top:0;"><thead><tr><th>Skill Check</th><th style="width:16%;">DV</th><th>Outcome</th></tr></thead><tbody>${node.skill_checks.map((sc) => `<tr><td><strong>${esc(sc.skill)}</strong>${sc.context ? `<br><span style="font-size:7.3pt;color:var(--muted);">${esc(sc.context)}</span>` : ""}</td><td><strong>DV${sc.dv}</strong></td><td>${sc.success_text ? `<div><strong>Pass:</strong> ${esc(sc.success_text)}</div>` : ""}${sc.failure_text ? `<div style="color:var(--muted);"><strong>Fail:</strong> ${esc(sc.failure_text)}</div>` : ""}</td></tr>`).join("")}</tbody></table></div>` : ""}
            </div>
            ${pills.length ? `<div class="pill-row">${pills.map((x) => `<span class="entity-pill">${esc(x)}</span>`).join("")}</div>` : ""}
          </div>`;
        }).join("")}` : ""}
      `);
    }

    if (opts.include_locations && (project.locations || []).length) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>LOCATIONS &amp; TACTICAL ATLAS</h1><div class="sq-accent"></div></div>
        ${project.locations.map((loc) => `<div class="beat-block avoid-break">
          <div class="beat-head"><h3 class="beat-title">${esc(loc.name)}</h3><span class="beat-badge">${esc(loc.threat_rating)} THREAT · ${esc(loc.district)}</span></div>
          <div class="beat-meta" style="margin-bottom:6px;">${esc(loc.zone_type)} · ${esc(loc.location_role)} · Response: ${esc(loc.response_time)}</div>
          ${loc.read_aloud ? `<div class="read-aloud"><span class="ra-label">READ ALOUD</span>${md(loc.read_aloud)}</div>` : ""}
          ${loc.description ? `<p>${md(loc.description)}</p>` : ""}
          ${loc.security_details ? `<p><strong>Security:</strong> ${esc(loc.security_details)}</p>` : ""}
          ${loc.entry_exit_points ? `<p><strong>Access &amp; Exits:</strong> ${esc(loc.entry_exit_points)}</p>` : ""}
          ${(loc.areas || []).length ? `<table class="cpr-table"><thead><tr><th style="width:26%;">Zone / Room</th><th>Description &amp; Tactical Cover</th></tr></thead><tbody>${loc.areas.map((a) => `<tr><td><strong>${esc(a.name)}</strong></td><td>${esc(a.description)}${a.tactical_notes ? `<br><span style="color:var(--red);"><strong>Tactics:</strong> ${esc(a.tactical_notes)}</span>` : ""}</td></tr>`).join("")}</tbody></table>` : ""}
          ${loc.gm_secrets ? `<div class="fail-forward-box"><strong>GM Secret:</strong> ${md(loc.gm_secrets)}</div>` : ""}
          ${loc.map_image ? `<img class="img-embed" src="${esc(resolveAssetUrl(loc.map_image))}" alt="${esc(loc.name)} Map"/>` : ""}
        </div>`).join("")}
      `);
    }

    if (opts.include_npcs && (project.npcs || []).length) {
      const skeys = ["INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"];
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>DRAMATIS PERSONAE &amp; STATBLOCKS</h1><div class="sq-accent"></div></div>
        ${project.npcs.map((npc) => `<div class="statblock-card">
          <div class="sb-header"><div style="display:flex;align-items:center;gap:8px;">${npc.portrait_image ? `<img src="${esc(resolveAssetUrl(npc.portrait_image))}" alt="" style="width:34px;height:34px;object-fit:cover;border:1.5px solid #E61E2A;border-radius:2px;"/>` : ""}<div><span class="sb-name">${esc(npc.name)}</span>${npc.handle ? `<span style="font-size:8.6pt;color:#94A3B8;margin-left:8px;">"${esc(npc.handle)}"</span>` : ""}</div></div><div><span style="font-size:8pt;color:#CBD5E1;margin-right:8px;">${esc(npc.role)}${npc.role_rank ? ` ${npc.role_rank}` : ""}${npc.faction_name ? ` · ${esc(npc.faction_name)}` : ""}</span><span class="sb-tier">${esc(npc.tier)}</span></div></div>
          <div class="sb-body">
            ${npc.statblock_mode === "three_goon"
              ? `<div class="three-goon-bar"><span>3-GOON COMBAT NUMBER: +${npc.combat_number}</span><span>HP: ${npc.hp} (SW ${npc.seriously_wounded})</span><span>ARMOR: ${esc(npc.armor_name)} (H:${npc.head_sp} / B:${npc.body_sp})</span></div>`
              : npc.statblock_mode === "full"
              ? `<div class="stat-grid-10">${skeys.map((k) => `<div class="stat-cell"><div class="k">${k}</div><div class="v">${(npc.stats?.[k] || 0) > 0 ? npc.stats[k] : "—"}</div></div>`).join("")}</div><div class="derived-bar"><span><strong>HP:</strong> ${npc.hp}</span><span><strong>SW:</strong> ${npc.seriously_wounded}</span><span><strong>DEATH SAVE:</strong> ${npc.death_save}</span><span><strong>HEAD SP:</strong> ${npc.head_sp}</span><span><strong>BODY SP:</strong> ${npc.body_sp} (${esc(npc.armor_name)})</span></div>`
              : `<div class="derived-bar"><span><strong>NARRATIVE NPC</strong></span><span><strong>HP:</strong> ${npc.hp}</span><span><strong>ARMOR:</strong> ${esc(npc.armor_name)} (${npc.body_sp} SP)</span><span><strong>ROLE:</strong> ${esc(npc.role)}</span><span><strong>FACTION:</strong> ${esc(npc.faction_name || "Independent")}</span></div>`}
            ${(npc.weapons || []).length ? `<table class="cpr-table" style="margin:4px 0 7px 0;"><thead><tr><th>Weapon</th><th>Damage</th><th>ROF</th><th>Ammo</th><th>Notes</th></tr></thead><tbody>${npc.weapons.map((w) => `<tr><td><strong>${esc(w.name)}</strong> (${esc(w.quality)})</td><td><strong>${esc(w.damage)}</strong></td><td>${w.rof}</td><td>${esc(w.ammo)}</td><td>${esc(w.notes)}</td></tr>`).join("")}</tbody></table>` : ""}
            ${npc.skill_bases ? `<p><strong>Skill Bases:</strong> ${esc(npc.skill_bases)}</p>` : ""}
            ${npc.cyberware_gear ? `<p><strong>Cyberware &amp; Gear:</strong> ${esc(npc.cyberware_gear)}</p>` : ""}
            ${npc.cyberdeck_programs ? `<p><strong>Cyberdeck Programs:</strong> ${esc(npc.cyberdeck_programs)}</p>` : ""}
            ${(npc.appearance || npc.motivation || npc.tactics || npc.fears_weaknesses) ? `<div style="border-top:1px dashed var(--border);padding-top:5px;margin-top:5px;">${npc.appearance ? `<p><strong>Appearance:</strong> ${esc(npc.appearance)}</p>` : ""}${npc.motivation ? `<p><strong>Motivation:</strong> ${esc(npc.motivation)}</p>` : ""}${npc.fears_weaknesses ? `<p><strong>Weakness / Leverage:</strong> ${esc(npc.fears_weaknesses)}</p>` : ""}${npc.tactics ? `<p><strong>Combat Tactics:</strong> ${esc(npc.tactics)}</p>` : ""}${npc.quotes ? `<p style="font-style:italic;color:var(--muted);">${esc(npc.quotes)}</p>` : ""}</div>` : ""}
          </div>
        </div>`).join("")}
      `);
    }

    if (opts.include_encounters && ((project.encounters || []).length || (project.random_encounters || []).length)) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>FRIDAY NIGHT FIREFIGHT ENCOUNTERS</h1><div class="sq-accent"></div></div>
        ${(project.encounters || []).map((enc) => {
          const b = evaluateEncounterBalanceSync(enc, project.party_size);
          return `<div class="beat-block avoid-break">
            <div class="beat-head"><h3 class="beat-title">${esc(enc.name)}</h3><span class="beat-badge">${esc(enc.encounter_type)} · ${b.rating} (${b.enemy_power} vs ${b.party_power} PCs)</span></div>
            ${enc.trigger ? `<p><strong>Trigger:</strong> ${esc(enc.trigger)}</p>` : ""}
            ${(enc.units || []).length ? `<table class="cpr-table"><thead><tr><th>Unit</th><th>Tier</th><th>Qty</th><th>Tactical Role</th></tr></thead><tbody>${enc.units.map((u) => `<tr><td><strong>${esc(u.name)}</strong></td><td>${esc(u.tier)}</td><td>x${u.quantity}</td><td>${esc(u.role_in_fight)} ${esc(u.notes)}</td></tr>`).join("")}</tbody></table>` : ""}
            ${enc.environment_tactics ? `<p><strong>Terrain &amp; Tactics:</strong> ${esc(enc.environment_tactics)}</p>` : ""}
            ${enc.reinforcements ? `<p><strong>Reinforcements:</strong> ${esc(enc.reinforcements)}</p>` : ""}
            ${enc.non_combat_resolution ? `<p><strong>Non-Combat Bypass:</strong> ${esc(enc.non_combat_resolution)}</p>` : ""}
          </div>`;
        }).join("")}
        ${(project.random_encounters || []).length ? `<div class="sub-header"><span class="tri">▶</span> REGIONAL STREET ENCOUNTER TABLE</div><table class="cpr-table"><thead><tr><th style="width:10%;">Roll</th><th style="width:14%;">Time / Threat</th><th style="width:22%;">Encounter</th><th>Details &amp; Stat Ref</th></tr></thead><tbody>${project.random_encounters.map((re) => `<tr><td><strong>${esc(re.roll_range)}</strong></td><td>${esc(re.time_of_day)}<br><span style="font-size:7.4pt;color:var(--muted);">${esc(re.threat_rating)}</span></td><td><strong>${esc(re.title)}</strong></td><td>${esc(re.description)}${re.stat_reference ? `<br><span style="font-family:Consolas,monospace;font-size:7.5pt;color:var(--red);">Ref: ${esc(re.stat_reference)}</span>` : ""}</td></tr>`).join("")}</tbody></table>` : ""}
      `);
    }

    if (opts.include_net_architectures && (project.net_architectures || []).length) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>NET ARCHITECTURES &amp; BLACK ICE</h1><div class="sq-accent"></div></div>
        ${project.net_architectures.map((net) => {
          const cost = calculateNetCostSync(srd, net);
          const usedIce = {};
          for (const fl of net.floors || []) for (const n of fl.black_ice || []) if (srd.black_ice[n]) usedIce[n] = srd.black_ice[n];
          return `<div class="beat-block avoid-break">
            <div class="beat-head"><h3 class="beat-title">${esc(net.name)}</h3><span class="beat-badge">${esc(net.difficulty)} · ${cost.floor_count} FLOORS · ${cost.total_eb.toLocaleString()}eb</span></div>
            ${net.access_points ? `<p><strong>Physical Access Points:</strong> ${esc(net.access_points)}</p>` : ""}
            ${net.meatspace_notes ? `<p><strong>Meatspace Notes:</strong> ${esc(net.meatspace_notes)}</p>` : ""}
            <div class="svg-frame" style="display:flex;justify-content:center;">${renderNetArchitectureSvgClient(net, srd, theme)}</div>
            ${Object.keys(usedIce).length ? `<div class="sub-header"><span class="tri">▶</span> BLACK ICE REFERENCE FOR THIS SUBNET</div><table class="cpr-table"><thead><tr><th>Program</th><th>Class</th><th>PER/SPD/ATK/DEF</th><th>REZ</th><th>Effect</th></tr></thead><tbody>${Object.entries(usedIce).map(([n, ice]) => `<tr><td><strong>${esc(n)}</strong></td><td>${esc(ice.class)}</td><td style="font-family:Consolas,monospace;">${ice.per}/${ice.spd}/${ice.atk}/${ice.def}</td><td><strong>${ice.rez}</strong></td><td>${esc(ice.effect)}</td></tr>`).join("")}</tbody></table>` : ""}
          </div>`;
        }).join("")}
      `);
    }

    if (opts.include_rewards) {
      const r = project.rewards || {};
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>REWARDS, LOOT, IP &amp; AFTERMATH</h1><div class="sq-accent"></div></div>
        <div class="derived-bar" style="grid-template-columns:repeat(4,1fr);">
          <span><strong>TIER:</strong> ${esc(r.job_tier)}</span>
          <span><strong>BASE PAY:</strong> ${(r.base_payout_per_pc || 0).toLocaleString()}eb / PC</span>
          <span><strong>ADVANCE:</strong> ${(r.advance_eb || 0).toLocaleString()}eb</span>
          <span><strong>AWARD IP:</strong> ${r.recommended_ip_min || 40}–${r.recommended_ip_max || 60} IP</span>
        </div>
        ${r.bonus_payouts ? `<p><strong>Bonuses:</strong> ${md(r.bonus_payouts)}</p>` : ""}
        ${(r.loot_items || []).length ? `<div class="sub-header"><span class="tri">▶</span> SALVAGE, LOOT &amp; INTEL LEDGER</div><table class="cpr-table"><thead><tr><th>Item</th><th>Category</th><th>Price Tier</th><th>Location</th><th>Notes</th></tr></thead><tbody>${r.loot_items.map((it) => `<tr><td><strong>${esc(it.name)}</strong></td><td>${esc(it.category)}</td><td>${esc(it.price_category)}</td><td>${esc(it.location_or_holder)}</td><td>${esc(it.notes)}</td></tr>`).join("")}</tbody></table>` : ""}
        <div class="${opts.two_column_scenes ? "two-col" : ""}">
          ${r.reputation_events ? `<div class="sub-header"><span class="tri">▶</span> REPUTATION EVENTS</div><p>${md(r.reputation_events)}</p>` : ""}
          ${r.consequences_success ? `<div class="sub-header"><span class="tri">▶</span> ON SUCCESS</div><p>${md(r.consequences_success)}</p>` : ""}
          ${r.consequences_failure ? `<div class="sub-header"><span class="tri">▶</span> ON FAILURE</div><p>${md(r.consequences_failure)}</p>` : ""}
          ${r.sequel_hooks ? `<div class="sub-header"><span class="tri">▶</span> SEQUEL HOOKS</div><p>${md(r.sequel_hooks)}</p>` : ""}
        </div>
      `);
    }

    if (opts.include_gm_reference_appendix && srd) {
      sections.push(`
        <div class="section-break"></div>
        <div class="chapter-banner"><h1>GM QUICK REFERENCE APPENDIX</h1><div class="sq-accent"></div></div>
        <div class="sub-header"><span class="tri">▶</span> CORE SKILL DIFFICULTY VALUES</div>
        <table class="cpr-table"><thead><tr><th>Difficulty</th><th>DV</th><th>Example</th></tr></thead><tbody>${srd.skill_dvs.map((x) => `<tr><td><strong>${x.label}</strong></td><td><strong>DV ${x.dv}</strong></td><td>${esc(x.example)}</td></tr>`).join("")}</tbody></table>
        <div class="sub-header"><span class="tri">▶</span> RANGED WEAPON DV TABLE</div>
        <table class="cpr-table"><thead><tr><th>Weapon</th><th>0-6</th><th>7-12</th><th>13-25</th><th>26-50</th><th>51-100</th><th>101-200</th><th>201-400</th><th>401-800</th></tr></thead><tbody>${srd.range_dvs.map((x) => `<tr><td><strong>${x.weapon}</strong></td><td>${x.r0_6}</td><td>${x.r7_12}</td><td>${x.r13_25}</td><td>${x.r26_50}</td><td>${x.r51_100}</td><td>${x.r101_200}</td><td>${x.r201_400}</td><td>${x.r401_800}</td></tr>`).join("")}</tbody></table>
      `);
    }
  }

  if (opts.include_handouts && (project.handouts || []).length) {
    for (const hnd of project.handouts) {
      if (opts.packet_mode === "player_handouts" && !hnd.player_facing) continue;
      let inner = "";
      if (hnd.handout_type === "screamsheet") {
        const w = (hnd.masthead || "NIGHT CITY TODAY").split(" ");
        inner = `<div class="nct-sheet">
          <div class="nct-statusbar"><span>▮▮▮▮ DATA POOL 5G // ${esc(hnd.timestamp)}</span><span>AGENT FEED [LIVE] 🔋 88%</span></div>
          <div class="nct-masthead"><div class="nct-logo">${esc(w[0])} <span>${esc(w.slice(1).join(" "))}</span></div><div style="font-family:Consolas,monospace;font-size:8pt;color:#555;">YOUR NEWS, YOUR WAY // 2045</div></div>
          <div class="nct-tabs">${["GOSSIP", "OPINION", "WEATHER", "TECH", "LIFESTYLE", "LOCAL", "BUSINESS", "WORLD"].map((t) => `<div class="nct-tab ${t === (hnd.active_tab || "").toUpperCase() ? "active" : ""}">${t}</div>`).join("")}</div>
          <div class="nct-content">
            ${(hnd.articles || []).map((a) => `<div class="nct-article"><h2>${esc(a.headline)}</h2><div class="nct-byline">${esc(a.byline)}</div><p>${md(a.body)}</p>${(a.links || []).map((l) => `<span class="nct-link">Link: ${esc(l)}</span>`).join("")}</div>`).join("")}
            ${hnd.sidebar_ad_title ? `<div class="nct-ad"><div class="ad-t">${esc(hnd.sidebar_ad_title)}</div><div style="font-size:8.6pt;margin-top:3px;">${esc(hnd.sidebar_ad_body)}</div></div>` : ""}
          </div>
        </div>`;
      } else if (hnd.handout_type === "agent_chat") {
        inner = `<div class="zchat-device"><div class="zchat-header"><span>${esc(hnd.chat_channel)}</span><span>● ENCRYPTED</span></div><div class="zchat-body">${(hnd.messages || []).map((m) => `<div class="zmsg ${m.is_incoming ? "in" : "out"}"><div class="meta">${esc(m.sender)} · ${esc(m.time)}</div><div>${esc(m.text)}</div></div>`).join("")}</div></div>`;
      } else if (hnd.handout_type === "corp_memo" || hnd.handout_type === "datapool_post") {
        inner = `<div class="corp-memo"><div class="corp-stamp">${esc(hnd.doc_classification)}</div><div class="corp-fields"><div><strong>FROM:</strong> ${esc(hnd.doc_from)}</div><div><strong>TO:</strong> ${esc(hnd.doc_to)}</div><div><strong>DATE:</strong> ${esc(hnd.doc_date)}</div><div><strong>SUBJECT:</strong> ${esc(hnd.doc_subject)}</div></div><div class="corp-body">${esc(hnd.doc_body)}</div></div>`;
      } else {
        inner = `<div style="text-align:center;">${hnd.image_url ? `<img class="img-embed" style="max-height:760px;" src="${esc(resolveAssetUrl(hnd.image_url))}" alt="${esc(hnd.title)}"/>` : ""}${hnd.caption ? `<p style="font-style:italic;color:var(--muted);">${esc(hnd.caption)}</p>` : ""}</div>`;
      }
      sections.push(`
        <div class="handout-page">
          <div class="chapter-banner" style="margin-bottom:10px;"><h1>PLAYER HANDOUT: ${esc(hnd.title)}</h1><div class="sq-accent"></div></div>
          ${inner}
          ${hnd.gm_note && opts.packet_mode !== "player_handouts" ? `<div class="fail-forward-box" style="margin-top:12px;"><strong>GM Distribution Note:</strong> ${esc(hnd.gm_note)}</div>` : ""}
        </div>`);
    }
  }

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(project.title)} — Cyberpunk RED</title><style>
    :root{${themeVars}}
    @page{size:${opts.page_size || "Letter"};margin:0.58in 0.55in 0.62in 0.55in;background:var(--page-bg);}
    @page :first{margin:0;}
    *{box-sizing:border-box;}
    body{margin:0;padding:0;background:var(--page-bg);color:var(--ink);font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;font-size:9.4pt;line-height:1.46;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
    .cover-page{position:relative;width:100%;height:${opts.page_size === "A4" ? "297mm" : "11in"};background:#090A0F;color:#FFF;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:0.65in;page-break-after:always;}
    .cover-bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.42;}
    .cover-overlay{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,10,15,0.72) 0%,rgba(9,10,15,0.45) 42%,rgba(9,10,15,0.94) 100%);}
    .cover-frame{position:absolute;inset:22px;border:2px solid #E61E2A;clip-path:polygon(0 0,calc(100% - 28px) 0,100% 28px,100% 100%,28px 100%,0 calc(100% - 28px));}
    .cover-top,.cover-mid,.cover-bottom{position:relative;z-index:2;}
    .cover-kicker{display:inline-block;background:#E61E2A;color:#FFF;font-weight:900;font-size:10pt;letter-spacing:0.15em;text-transform:uppercase;padding:6px 16px;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 100%,0 100%);}
    .cover-packet-pill{display:inline-block;margin-left:10px;border:1px solid #06B6D4;color:#06B6D4;font-family:Consolas,monospace;font-size:8.5pt;font-weight:700;padding:5px 10px;}
    .cover-title{margin:18px 0 8px 0;font-size:38pt;line-height:0.96;font-weight:900;font-style:italic;text-transform:uppercase;color:#FFF;}
    .cover-subtitle{font-size:13pt;font-weight:600;color:#E2E8F0;margin:0 0 14px 0;border-left:4px solid #E61E2A;padding-left:12px;}
    .cover-tagline{font-size:10.5pt;font-style:italic;color:#CBD5E1;max-width:88%;}
    .cover-meta-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;background:rgba(15,18,28,0.88);border:1px solid rgba(230,30,42,0.65);border-left:5px solid #E61E2A;padding:14px 16px;margin-top:22px;}
    .cover-meta-item .lbl{font-family:Consolas,monospace;font-size:7pt;text-transform:uppercase;color:#F87171;display:block;}
    .cover-meta-item .val{font-size:9.5pt;font-weight:700;color:#FFF;}
    .cover-tags{margin-top:12px;display:flex;flex-wrap:wrap;gap:6px;}
    .cover-tag{font-family:Consolas,monospace;font-size:7.5pt;text-transform:uppercase;padding:3px 8px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.22);color:#E2E8F0;}
    .cover-footer-bar{display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.18);padding-top:12px;font-family:Consolas,monospace;font-size:8pt;color:#94A3B8;}
    .section-break{page-break-before:always;}
    .chapter-banner{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid var(--red);padding-bottom:5px;margin:0 0 14px 0;page-break-after:avoid;}
    .chapter-banner h1{margin:0;font-size:18pt;font-weight:900;font-style:italic;text-transform:uppercase;color:var(--ink);}
    .chapter-banner .sq-accent{width:16px;height:16px;background:var(--red);flex-shrink:0;}
    .sub-header{font-size:11pt;font-weight:800;text-transform:uppercase;color:var(--ink);margin:14px 0 6px 0;border-bottom:1.5px solid var(--border);padding-bottom:3px;display:flex;align-items:center;gap:6px;page-break-after:avoid;}
    .sub-header .tri{color:var(--red);font-size:9pt;}
    .two-col{column-count:2;column-gap:20px;}
    .avoid-break{break-inside:avoid;page-break-inside:avoid;}
    .read-aloud{background:var(--read-aloud-bg);border-left:4px solid var(--red);border-top:1px solid var(--border);border-right:1px solid var(--border);border-bottom:1px solid var(--border);padding:9px 12px;margin:8px 0 10px 0;font-style:italic;break-inside:avoid;}
    .read-aloud .ra-label{font-style:normal;font-family:Consolas,monospace;font-size:7.2pt;font-weight:800;text-transform:uppercase;color:var(--red);display:block;margin-bottom:3px;}
    .gm-secret-box{background:var(--surface-alt);border:1.5px solid var(--red);padding:10px 13px;margin:10px 0;break-inside:avoid;}
    .gm-secret-box .box-title{font-family:Consolas,monospace;font-size:8pt;font-weight:800;text-transform:uppercase;color:var(--red);margin-bottom:4px;}
    .fail-forward-box{background:var(--surface-alt);border-left:3px solid var(--amber);padding:6px 10px;margin:7px 0;font-size:8.6pt;break-inside:avoid;}
    .fail-forward-box strong{color:var(--amber);}
    table.cpr-table{width:100%;border-collapse:collapse;margin:8px 0 12px 0;font-size:8.4pt;border-bottom:2px solid var(--red);break-inside:avoid;}
    table.cpr-table th{background:var(--red);color:#FFF;text-align:left;padding:5px 7px;font-weight:800;text-transform:uppercase;font-size:7.8pt;}
    table.cpr-table td{padding:5px 7px;border-bottom:1px solid var(--border);vertical-align:top;}
    table.cpr-table tbody tr:nth-child(odd){background:var(--table-stripe);}
    table.cpr-table tbody tr:nth-child(even){background:var(--surface);}
    .toc-list{list-style:none;padding:0;margin:10px 0;}
    .toc-item{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dotted var(--border);font-weight:700;}
    .toc-item .toc-cat{color:var(--red);font-family:Consolas,monospace;font-size:8pt;margin-right:8px;}
    .toc-item .toc-sub{font-weight:400;color:var(--muted);font-size:8.4pt;}
    .beat-block{border:1px solid var(--border);border-top:3px solid var(--red);background:var(--surface);padding:10px 13px;margin-bottom:12px;break-inside:avoid;}
    .beat-inner-2col{display:grid;grid-template-columns:1.15fr 0.85fr;gap:12px;align-items:start;}
    .beat-block.type-hook{border-top-color:#D97706;}.beat-block.type-development{border-top-color:#0284C7;}.beat-block.type-cliffhanger{border-top-color:#CC1E25;}.beat-block.type-climax{border-top-color:#BE123C;}.beat-block.type-resolution{border-top-color:#059669;}.beat-block.type-side_quest{border-top-color:#7C3AED;}.beat-block.type-downtime{border-top-color:#475569;}
    .beat-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;}
    .beat-badge{display:inline-block;font-family:Consolas,monospace;font-size:7.4pt;font-weight:800;text-transform:uppercase;padding:2px 7px;background:var(--red);color:#FFF;}
    .type-hook .beat-badge{background:#D97706;}.type-development .beat-badge{background:#0284C7;}.type-climax .beat-badge{background:#BE123C;}.type-resolution .beat-badge{background:#059669;}.type-side_quest .beat-badge{background:#7C3AED;}.type-downtime .beat-badge{background:#475569;}
    .beat-title{font-size:11pt;font-weight:800;margin:0;}.beat-meta{font-family:Consolas,monospace;font-size:7.6pt;color:var(--muted);}
    .pill-row{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0;}.entity-pill{font-family:Consolas,monospace;font-size:7.2pt;padding:2px 6px;background:var(--surface-alt);border:1px solid var(--border);}
    .statblock-card{border:1.5px solid var(--red);background:var(--surface);margin-bottom:14px;break-inside:avoid;}
    .sb-header{background:#14161E;color:#FFF;padding:7px 11px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--red);}
    .sb-name{font-size:11.5pt;font-weight:900;text-transform:uppercase;}.sb-tier{background:var(--red);color:#FFF;font-family:Consolas,monospace;font-size:7.5pt;font-weight:800;padding:2px 8px;text-transform:uppercase;}
    .sb-body{padding:8px 11px;font-size:8.5pt;}
    .stat-grid-10{display:grid;grid-template-columns:repeat(10,1fr);border:1px solid var(--red);margin-bottom:7px;text-align:center;}
    .stat-cell .k{background:var(--red);color:#FFF;font-family:Consolas,monospace;font-size:7pt;font-weight:800;padding:2px 0;}
    .stat-cell .v{font-weight:800;font-size:9.5pt;padding:3px 0;background:var(--surface);border-right:1px solid var(--border);}
    .derived-bar{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;background:var(--red-tint);padding:5px 8px;margin-bottom:7px;border-left:3px solid var(--red);font-family:Consolas,monospace;font-size:8pt;}
    .three-goon-bar{background:var(--red-tint);border:1.5px solid var(--red);padding:7px 10px;margin-bottom:7px;display:flex;justify-content:space-between;font-family:Consolas,monospace;font-weight:800;font-size:8.8pt;}
    .clock-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:10px 0;}
    .clock-card{border:1px solid var(--border);border-left:4px solid var(--red);background:var(--surface-alt);padding:9px;display:flex;gap:10px;align-items:center;break-inside:avoid;}
    .handout-page{page-break-before:always;break-inside:avoid;}
    .nct-sheet{background:#FFF;color:#111;border:2px solid #111;overflow:hidden;}
    .nct-statusbar{background:#14151A;color:#FFF;padding:5px 14px;display:flex;justify-content:space-between;font-family:Consolas,monospace;font-size:8.5pt;font-weight:700;}
    .nct-masthead{background:#FFF;padding:12px 16px 8px 16px;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #CC1E25;}
    .nct-logo{font-size:24pt;font-weight:900;font-style:italic;color:#111;}.nct-logo span{color:#CC1E25;}
    .nct-tabs{display:grid;grid-template-columns:repeat(8,1fr);background:#14151A;gap:2px;padding:3px;}
    .nct-tab{text-align:center;color:#E2E8F0;font-size:7.2pt;font-weight:800;padding:4px 2px;background:#232630;}.nct-tab.active{background:#CC1E25;color:#FFF;}
    .nct-content{padding:16px;column-count:2;column-gap:20px;}.nct-article{margin-bottom:16px;break-inside:avoid;}.nct-article h2{margin:0 0 3px 0;font-size:13pt;font-weight:900;}.nct-byline{font-style:italic;color:#555;font-size:8.2pt;margin-bottom:6px;}.nct-link{color:#0369A1;font-size:8pt;font-weight:700;margin-top:3px;display:block;}
    .nct-ad{column-span:all;background:#14151A;color:#FFF;border:2px solid #CC1E25;padding:10px 14px;margin-top:10px;text-align:center;}.nct-ad .ad-t{font-size:11pt;font-weight:900;color:#FACC15;}
    .zchat-device{max-width:520px;margin:14px auto;background:#0D1018;color:#F1F5F9;border:2px solid #06B6D4;border-radius:6px;overflow:hidden;}
    .zchat-header{background:#151B28;border-bottom:2px solid #E61E2A;padding:10px 14px;font-family:Consolas,monospace;font-size:8.5pt;font-weight:800;color:#06B6D4;display:flex;justify-content:space-between;}
    .zchat-body{padding:14px;display:flex;flex-direction:column;gap:10px;}
    .zmsg{max-width:82%;padding:9px 12px;border-radius:4px;font-size:9.2pt;}.zmsg.in{align-self:flex-start;background:#1E2538;border-left:3px solid #E61E2A;}.zmsg.out{align-self:flex-end;background:#102B36;border-right:3px solid #06B6D4;}.zmsg .meta{font-family:Consolas,monospace;font-size:7pt;color:#94A3B8;margin-bottom:3px;}
    .corp-memo{background:#FBF9F5;color:#111;border:2px solid #111;padding:20px 24px;font-family:Consolas,monospace;}.corp-stamp{display:inline-block;border:2.5px solid #CC1E25;color:#CC1E25;font-weight:900;font-size:10pt;padding:3px 10px;margin-bottom:12px;}.corp-fields{border-top:2px solid #111;border-bottom:2px solid #111;padding:8px 0;margin-bottom:14px;font-size:8.8pt;}.corp-body{white-space:pre-wrap;font-size:9.2pt;line-height:1.55;}
    .svg-frame{margin:10px 0 14px 0;border:1.5px solid var(--border);padding:6px;background:var(--surface);break-inside:avoid;}
    .legend-bar{display:flex;gap:14px;flex-wrap:wrap;font-family:Consolas,monospace;font-size:7.4pt;color:var(--muted);padding:4px 6px 2px 6px;}
    .img-embed{max-width:100%;max-height:360px;display:block;margin:8px auto;border:1.5px solid var(--border);}
    p{margin:4px 0 7px 0;}ul{margin:4px 0 8px 18px;padding:0;}li{margin-bottom:3px;}
  </style></head><body>${sections.join("\n")}</body></html>`;
}

export function triggerBrowserPrintPdf(htmlString) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(htmlString);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 4000);
  }, 350);
}

export function downloadTextFile(content, filename, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
