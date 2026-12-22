// Interactive Cyberpunk RED Beat Chart Flowchart Editor
// Full pan/zoom/drag/connect/branch/auto-layout canvas + Live Corebook Validator + Inspector

import { api } from "./api.js";
import { escHtml, store, toast, uid } from "./state.js";

const NODE_W = 236;
const NODE_H = 114;

const EDGE_COLORS = {
  main: "#E61E2A",
  branch: "#06B6D4",
  fail_forward: "#F59E0B",
  secret: "#A855F7",
};

const EDGE_DASH = {
  main: "",
  branch: "8,4",
  fail_forward: "3,4",
  secret: "10,4,2,4",
};

// Persistent viewport state across re-renders
const viewState = {
  panX: 36,
  panY: 36,
  zoom: 0.92,
  snap: true,
  linkMode: false,
  linkSourceId: null,
  mobileInspectorOpen: false,
};

function computeBezier(src, tgt) {
  const dx = (tgt.x + NODE_W / 2) - (src.x + NODE_W / 2);
  const dy = (tgt.y + NODE_H / 2) - (src.y + NODE_H / 2);
  if (Math.abs(dx) >= Math.abs(dy) * 0.7) {
    const x1 = dx >= 0 ? src.x + NODE_W : src.x;
    const y1 = src.y + NODE_H / 2;
    const x2 = dx >= 0 ? tgt.x : tgt.x + NODE_W;
    const y2 = tgt.y + NODE_H / 2;
    const c = Math.max(48, Math.abs(x2 - x1) * 0.45);
    const c1x = dx >= 0 ? x1 + c : x1 - c;
    const c2x = dx >= 0 ? x2 - c : x2 + c;
    return {
      d: `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`,
      mx: (x1 + x2) / 2,
      my: (y1 + y2) / 2 - 15,
    };
  }
  const x1 = src.x + NODE_W / 2;
  const y1 = dy >= 0 ? src.y + NODE_H : src.y;
  const x2 = tgt.x + NODE_W / 2;
  const y2 = dy >= 0 ? tgt.y : tgt.y + NODE_H;
  const c = Math.max(42, Math.abs(y2 - y1) * 0.45);
  const c1y = dy >= 0 ? y1 + c : y1 - c;
  const c2y = dy >= 0 ? y2 - c : y2 + c;
  return {
    d: `M ${x1} ${y1} C ${x1} ${c1y}, ${x2} ${c2y}, ${x2} ${y2}`,
    mx: (x1 + x2) / 2,
    my: (y1 + y2) / 2,
  };
}

function validateChartLocal(chart) {
  const nodes = chart.nodes || [];
  const edges = chart.edges || [];
  const warnings = [];
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const totalMin = nodes.reduce((a, n) => a + (n.duration_minutes || 30), 0);

  if (!nodes.length) {
    return { totalMin: 0, warnings: ["Empty Beat Chart — add a Hook beat to begin!"] };
  }
  if (!nodes.some((n) => n.type === "hook")) warnings.push("Rule 1: Add a Hook beat to start the action.");
  if (!nodes.some((n) => n.type === "climax")) warnings.push("Rule 2: Add a Climax beat for the finale.");
  if (!nodes.some((n) => n.type === "resolution")) warnings.push("Rule 2: Add a Resolution beat for aftermath/payout.");

  for (const e of edges) {
    const s = nodeMap[e.source], t = nodeMap[e.target];
    if (!s || !t || e.style !== "main") continue;
    if (s.type === "development" && t.type === "development") {
      warnings.push(`Rule 3: Consecutive Developments ("${s.title}" → "${t.title}"). Consider inserting a Cliffhanger!`);
      break;
    }
    if (s.type === "cliffhanger" && t.type === "cliffhanger") {
      warnings.push(`Rule 3: Consecutive Cliffhangers ("${s.title}" → "${t.title}"). Insert a breathing-room Development!`);
      break;
    }
  }

  if (nodes.length > 1) {
    const linked = new Set();
    edges.forEach((e) => { linked.add(e.source); linked.add(e.target); });
    const orphans = nodes.filter((n) => !linked.has(n.id));
    if (orphans.length) warnings.push(`${orphans.length} unconnected beat(s): drag from a right port ● to link.`);
  }

  return { totalMin, warnings };
}

function autoLayoutChart(chart, direction = "LR") {
  const nodes = chart.nodes || [];
  const edges = chart.edges || [];
  if (!nodes.length) return;

  const inDeg = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  const outMap = Object.fromEntries(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => {
    if (inDeg[e.target] !== undefined && outMap[e.source]) {
      inDeg[e.target]++;
      outMap[e.source].push(e.target);
    }
  });

  // Topological layering
  const level = {};
  const queue = nodes.filter((n) => inDeg[n.id] === 0).map((n) => n.id);
  if (!queue.length) queue.push(nodes[0].id);
  queue.forEach((id) => (level[id] = 0));

  let guard = 0;
  while (queue.length && guard++ < 500) {
    const cur = queue.shift();
    for (const nxt of outMap[cur] || []) {
      const nl = (level[cur] || 0) + 1;
      if (level[nxt] === undefined || nl > level[nxt]) {
        level[nxt] = nl;
        queue.push(nxt);
      }
    }
  }
  nodes.forEach((n, idx) => {
    if (level[n.id] === undefined) level[n.id] = idx;
  });

  const layers = {};
  nodes.forEach((n) => {
    const l = level[n.id];
    if (!layers[l]) layers[l] = [];
    layers[l].push(n);
  });

  Object.keys(layers).sort((a, b) => Number(a) - Number(b)).forEach((lKey) => {
    const col = layers[lKey];
    const lIdx = Number(lKey);
    col.forEach((n, rowIdx) => {
      if (direction === "LR") {
        n.x = 80 + lIdx * 370;
        n.y = 100 + rowIdx * 185 + (col.length === 1 ? 60 : 0);
      } else {
        n.x = 120 + rowIdx * 310 + (col.length === 1 ? 80 : 0);
        n.y = 70 + lIdx * 195;
      }
    });
  });
  chart.layout_direction = direction;
}

export function renderBeatChartView(container) {
  const p = store.project;
  const srd = store.srd;
  if (!p || !srd) return;

  const isCampaign = store.activeEpisodeId === "campaign";
  const chart = store.getActiveChart();
  if (!chart) return;

  const activeNode = chart.nodes.find((n) => n.id === store.selectedBeatId) || null;
  const activeEdge = chart.edges.find((e) => e.id === store.selectedEdgeId) || null;
  const val = validateChartLocal(chart);

  container.innerHTML = `
    <!-- TOP FLOWCHART TOOLBAR -->
    <div class="bc-toolbar">
      <div class="btn-row">
        <select id="bc-chart-select" class="select-compact" style="max-width:260px;">
          <option value="campaign" ${isCampaign ? "selected" : ""}>★ Master Campaign Arc Chart (${p.campaign_beat_chart.nodes.length} nodes)</option>
          ${p.episodes.map((ep) => `<option value="${ep.id}" ${store.activeEpisodeId === ep.id ? "selected" : ""}>Ep ${ep.number}: ${escHtml(ep.title)} (${ep.beat_chart.nodes.length} beats)</option>`).join("")}
        </select>

        <div class="topbar-divider"></div>

        ${[
          ["hook", "+ Hook", "#F59E0B"],
          ["development", "+ Dev", "#06B6D4"],
          ["cliffhanger", "+ Cliffhanger", "#E61E2A"],
          ["climax", "+ Climax", "#F43F5E"],
          ["resolution", "+ Resolution", "#10B981"],
          ["side_quest", "+ Side", "#A855F7"],
          ["downtime", "+ Downtime", "#64748B"],
        ].map(([k, lbl, col]) => `
          <button class="btn btn-sm" data-bc-add="${k}" style="border-color:${col};color:${col};">${lbl}</button>
        `).join("")}
      </div>

      <div class="btn-row">
        <button class="btn ${viewState.linkMode ? "btn-cyan" : "btn-ghost"} btn-sm" id="bc-link-mode" title="Tap-to-Connect Beats (great on phones & trackpads)">🔗 ${viewState.linkMode ? "Linking..." : "Link"}</button>
        <button class="btn btn-ghost btn-sm" id="bc-auto-lr" title="Auto-Arrange Left-to-Right">⇄ LR</button>
        <button class="btn btn-ghost btn-sm" id="bc-auto-tb" title="Auto-Arrange Top-to-Bottom">⇅ TB</button>
        <button class="btn btn-ghost btn-sm" id="bc-fit" title="Fit Entire Flowchart in View">⊡ Fit</button>
        <button class="btn btn-cyan btn-sm" id="bc-dl-svg" title="Download Crisp Vector SVG">⬇ SVG</button>
        <button class="btn btn-amber btn-sm mobile-only" id="bc-toggle-inspector">✎ Inspect</button>
      </div>
    </div>

    <!-- CANVAS + RIGHT INSPECTOR -->
    <div class="bc-main">
      <div class="bc-canvas-wrap" id="bc-canvas-wrap">
        <div class="bc-viewport" id="bc-viewport" style="transform:translate(${viewState.panX}px,${viewState.panY}px) scale(${viewState.zoom});">
          <svg class="bc-edges-svg" id="bc-edges-svg"></svg>
          <div id="bc-nodes-layer"></div>
        </div>

        <!-- VALIDATOR & PACING HUD -->
        <div class="bc-validator-bar" id="bc-validator-bar">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <strong style="font-family:var(--font-mono);color:var(--cyan);">
              ${chart.nodes.length} BEATS · ~${(val.totalMin / 60).toFixed(1)} HRS (${val.totalMin}m)
            </strong>
            <span style="font-size:10.5px;color:var(--muted);">Drag ● right port to link · Drag bg to pan · Wheel to zoom</span>
          </div>
          <div class="rhythm-strip" title="Beat Pacing Rhythm">
            ${chart.nodes.map((n) => {
              const col = srd.beat_types[n.type]?.color || "#E61E2A";
              return `<div class="rhythm-dot" style="background:${col};" title="${escHtml(n.title)} (${n.type})"></div>`;
            }).join("")}
          </div>
          ${val.warnings.length ? `
            <div style="margin-top:6px;color:#FCD34D;font-size:11px;">
              ${val.warnings.slice(0, 2).map((w) => `<div>⚠ ${escHtml(w)}</div>`).join("")}
            </div>
          ` : `<div style="margin-top:5px;color:var(--green);font-size:11px;">✓ Corebook Beat Chart Rules Validated (Hook → Alternating Flow → Climax → Resolution)</div>`}
        </div>

        <!-- ZOOM HUD -->
        <div class="bc-zoom-bar">
          <button class="btn btn-ghost btn-sm" id="bc-z-out">−</button>
          <span id="bc-z-val" style="font-family:var(--font-mono);font-size:11px;padding:4px 6px;">${Math.round(viewState.zoom * 100)}%</span>
          <button class="btn btn-ghost btn-sm" id="bc-z-in">+</button>
          <button class="btn btn-ghost btn-sm" id="bc-snap-toggle" title="Toggle 20px Grid Snap">${viewState.snap ? "⊞ Snap" : "☐ Free"}</button>
        </div>
      </div>

      <!-- RIGHT INSPECTOR -->
      <aside class="bc-inspector ${viewState.mobileInspectorOpen ? "mobile-open" : ""}" id="bc-inspector"></aside>
    </div>
  `;

  const wrap = container.querySelector("#bc-canvas-wrap");
  const viewport = container.querySelector("#bc-viewport");
  const svgEl = container.querySelector("#bc-edges-svg");
  const nodesLayer = container.querySelector("#bc-nodes-layer");
  const inspector = container.querySelector("#bc-inspector");

  // Dragging & Connecting runtime state
  let dragNode = null;
  let dragOffset = { x: 0, y: 0 };
  let isPanning = false;
  let panStart = { x: 0, y: 0, origX: 0, origY: 0 };
  let connectSourceId = null;
  let tempLine = null;

  function toCanvasCoords(clientX, clientY) {
    const rect = wrap.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewState.panX) / viewState.zoom,
      y: (clientY - rect.top - viewState.panY) / viewState.zoom,
    };
  }

  function applyTransform() {
    viewport.style.transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`;
    const zEl = container.querySelector("#bc-z-val");
    if (zEl) zEl.textContent = `${Math.round(viewState.zoom * 100)}%`;
  }

  function drawEdges() {
    const nodeMap = Object.fromEntries(chart.nodes.map((n) => [n.id, n]));
    let defs = "<defs>";
    Object.entries(EDGE_COLORS).forEach(([k, col]) => {
      defs += `<marker id="bc_arr_${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${col}"/></marker>`;
    });
    defs += "</defs>";

    let body = "";
    for (const edge of chart.edges) {
      const s = nodeMap[edge.source], t = nodeMap[edge.target];
      if (!s || !t) continue;
      const { d, mx, my } = computeBezier(s, t);
      const col = EDGE_COLORS[edge.style] || EDGE_COLORS.main;
      const dash = EDGE_DASH[edge.style] ? `stroke-dasharray="${EDGE_DASH[edge.style]}"` : "";
      const selCls = store.selectedEdgeId === edge.id ? "selected" : "";

      body += `<g class="bc-edge-group ${selCls}" data-edge-id="${edge.id}">
        <path class="bc-edge-hit" d="${d}"/>
        <path class="bc-edge-path" d="${d}" stroke="${col}" ${dash} marker-end="url(#bc_arr_${edge.style || "main"})"/>`;

      if (edge.label) {
        const txt = edge.label.slice(0, 26);
        const w = Math.max(48, txt.length * 6.5 + 14);
        body += `<g class="bc-edge-label-pill">
          <rect x="${mx - w / 2}" y="${my - 11}" width="${w}" height="19" rx="3" fill="#0E1018" stroke="${col}" stroke-width="1.2"/>
          <text x="${mx}" y="${my + 2}" text-anchor="middle" fill="${col}" font-family="Segoe UI, sans-serif" font-size="10" font-weight="700">${escHtml(txt)}</text>
        </g>`;
      }
      body += "</g>";
    }
    svgEl.innerHTML = defs + body;

    svgEl.querySelectorAll(".bc-edge-group").forEach((g) => {
      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        store.selectedEdgeId = g.dataset.edgeId;
        store.selectedBeatId = null;
        drawNodes();
        drawEdges();
        drawInspector();
      });
    });
  }

  function drawNodes() {
    nodesLayer.innerHTML = "";
    chart.nodes.forEach((node, idx) => {
      const meta = srd.beat_types[node.type] || { label: node.type, color: "#E61E2A" };
      const el = document.createElement("div");
      el.className = `bc-node ${store.selectedBeatId === node.id ? "selected" : ""} ${viewState.linkSourceId === node.id ? "link-armed" : ""}`;
      el.dataset.nodeId = node.id;
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
      el.style.setProperty("--node-color", meta.color);

      const tags = [];
      if (node.linked_net_ids?.length) tags.push("NET");
      if (node.linked_encounter_ids?.length) tags.push("FNF");
      if (node.linked_handout_ids?.length) tags.push("HND");
      if (node.linked_episode_id) tags.push("EP LINK");

      el.innerHTML = `
        <div class="bc-port bc-port-in" data-port-in="${node.id}" title="Drop connection here"></div>
        <div class="bc-port bc-port-out" data-port-out="${node.id}" title="Drag to another Beat to connect"></div>
        <div class="bc-node-hdr">
          <span>#${idx + 1} ${meta.label.toUpperCase()}</span>
          <span>${node.duration_minutes}m</span>
        </div>
        <div class="bc-node-body">
          <div class="bc-node-title">${escHtml(node.title)}</div>
          <div class="bc-node-sub">${escHtml(node.subtype || "Beat")}</div>
          ${node.summary ? `<div class="bc-node-summary">${escHtml(node.summary)}</div>` : ""}
          <div class="bc-node-foot">
            <span>${node.read_aloud ? "▤ Read-Aloud" : "○ Draft"}</span>
            <span>${tags.join(" · ")}</span>
          </div>
        </div>
      `;

      // Helper for Tap-to-Connect (Link Mode)
      const handleNodeSelectOrLink = () => {
        if (viewState.linkMode) {
          if (!viewState.linkSourceId) {
            viewState.linkSourceId = node.id;
            drawNodes();
            toast(`Tap target beat to connect from "${node.title}"`, "info");
            return true;
          }
          if (viewState.linkSourceId !== node.id) {
            const exists = chart.edges.some((e) => e.source === viewState.linkSourceId && e.target === node.id);
            if (!exists) {
              const ne = { id: uid("edge"), source: viewState.linkSourceId, target: node.id, label: "", style: "main" };
              chart.edges.push(ne);
              store.selectedEdgeId = ne.id;
              store.selectedBeatId = null;
              viewState.linkSourceId = null;
              viewState.linkMode = false;
              viewState.mobileInspectorOpen = true;
              store.markDirty(true);
              toast("Connected beats!", "ok");
              return true;
            }
          }
          viewState.linkSourceId = null;
          drawNodes();
          return true;
        }
        return false;
      };

      // Select & Drag node (Mouse)
      el.addEventListener("mousedown", (ev) => {
        if (ev.target.closest(".bc-port-out")) return;
        ev.stopPropagation();
        if (handleNodeSelectOrLink()) return;
        store.selectedBeatId = node.id;
        store.selectedEdgeId = null;
        nodesLayer.querySelectorAll(".bc-node").forEach((n) => n.classList.toggle("selected", n.dataset.nodeId === node.id));
        drawEdges();
        drawInspector();

        const pt = toCanvasCoords(ev.clientX, ev.clientY);
        dragNode = node;
        dragOffset = { x: pt.x - node.x, y: pt.y - node.y };
      });

      // Touch drag & tap on node (Phone / Tablet)
      let touchMoved = false;
      el.addEventListener("touchstart", (ev) => {
        if (ev.touches.length !== 1) return;
        ev.stopPropagation();
        touchMoved = false;
        const t = ev.touches[0];
        if (viewState.linkMode) {
          handleNodeSelectOrLink();
          return;
        }
        store.selectedBeatId = node.id;
        store.selectedEdgeId = null;
        nodesLayer.querySelectorAll(".bc-node").forEach((n) => n.classList.toggle("selected", n.dataset.nodeId === node.id));
        drawEdges();
        drawInspector();
        const pt = toCanvasCoords(t.clientX, t.clientY);
        dragNode = node;
        dragOffset = { x: pt.x - node.x, y: pt.y - node.y };
      }, { passive: true });

      el.addEventListener("touchmove", () => { touchMoved = true; }, { passive: true });
      el.addEventListener("touchend", () => {
        if (!touchMoved && !viewState.linkMode && window.innerWidth <= 860) {
          viewState.mobileInspectorOpen = true;
          inspector.classList.add("mobile-open");
        }
      });

      // Double-click jumps to full Manuscript scene editor (or opens linked Episode!)
      el.addEventListener("dblclick", (ev) => {
        ev.stopPropagation();
        if (isCampaign && node.linked_episode_id) {
          store.activeEpisodeId = node.linked_episode_id;
          const targetEp = store.getActiveEpisode();
          store.selectedBeatId = targetEp?.beat_chart?.nodes?.[0]?.id || null;
          renderBeatChartView(container);
          toast(`Opened ${targetEp?.title || "Episode"} Beat Chart!`, "info");
        } else if (!isCampaign) {
          store.selectedBeatId = node.id;
          window.dispatchEvent(new CustomEvent("studio:navigate", { detail: "manuscript" }));
        }
      });

      // Start connecting from output port
      el.querySelector(".bc-port-out").addEventListener("mousedown", (ev) => {
        ev.stopPropagation();
        connectSourceId = node.id;
        wrap.classList.add("connecting");
        tempLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
        tempLine.setAttribute("fill", "none");
        tempLine.setAttribute("stroke", "#06B6D4");
        tempLine.setAttribute("stroke-width", "3");
        tempLine.setAttribute("stroke-dasharray", "6,4");
        svgEl.appendChild(tempLine);
      });

      nodesLayer.appendChild(el);
    });
  }

  function drawInspector() {
    const selNode = chart.nodes.find((n) => n.id === store.selectedBeatId);
    const selEdge = chart.edges.find((e) => e.id === store.selectedEdgeId);

    if (selEdge) {
      const srcN = chart.nodes.find((n) => n.id === selEdge.source);
      const tgtN = chart.nodes.find((n) => n.id === selEdge.target);
      inspector.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker">CONNECTION INSPECTOR</div>
          <button class="btn btn-ghost btn-sm mobile-only" id="ins-mob-close">✕</button>
        </div>
        <h3 style="margin:4px 0 12px 0;font-size:15px;">Beat Transition Arrow</h3>
        <div class="panel" style="padding:10px;background:var(--bg-card);font-size:12px;">
          <div><strong>From:</strong> ${escHtml(srcN?.title || "?")}</div>
          <div style="margin-top:4px;"><strong>To:</strong> ${escHtml(tgtN?.title || "?")}</div>
        </div>
        <div class="field">
          <label>Condition / Branch Label</label>
          <input type="text" id="ed-label" value="${escHtml(selEdge.label)}" placeholder="e.g. Stealth Fails, Accept Job, Betray Fixer..." />
        </div>
        <div class="field">
          <label>Transition Style</label>
          <select id="ed-style">
            <option value="main" ${selEdge.style === "main" ? "selected" : ""}>Main Path (Solid Red)</option>
            <option value="branch" ${selEdge.style === "branch" ? "selected" : ""}>Branch / Player Choice (Dashed Cyan)</option>
            <option value="fail_forward" ${selEdge.style === "fail_forward" ? "selected" : ""}>Fail Forward / Escalation (Dotted Amber)</option>
            <option value="secret" ${selEdge.style === "secret" ? "selected" : ""}>Secret / Optional Side Path (Purple)</option>
          </select>
        </div>
        <div class="btn-row" style="margin-top:12px;">
          <button class="btn btn-ghost btn-sm" id="ed-flip">⇄ Reverse Direction</button>
          <button class="btn btn-danger btn-sm" id="ed-del">Delete Connection</button>
        </div>
      `;
      inspector.querySelector("#ed-label").addEventListener("input", (e) => {
        selEdge.label = e.target.value;
        store.markDirty();
        drawEdges();
      });
      inspector.querySelector("#ed-style").addEventListener("change", (e) => {
        selEdge.style = e.target.value;
        store.markDirty();
        drawEdges();
      });
      inspector.querySelector("#ed-flip").addEventListener("click", () => {
        [selEdge.source, selEdge.target] = [selEdge.target, selEdge.source];
        store.markDirty();
        drawEdges();
        drawInspector();
      });
      inspector.querySelector("#ed-del").addEventListener("click", () => {
        chart.edges = chart.edges.filter((x) => x.id !== selEdge.id);
        store.selectedEdgeId = null;
        store.markDirty(true);
      });
      inspector.querySelector("#ins-mob-close")?.addEventListener("click", () => {
        viewState.mobileInspectorOpen = false;
        inspector.classList.remove("mobile-open");
      });
      return;
    }

    if (!selNode) {
      inspector.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker">BEAT CHART GUIDE (COREBOOK p. 395)</div>
          <button class="btn btn-ghost btn-sm mobile-only" id="ins-mob-close">✕</button>
        </div>
        <h3 style="margin:4px 0 10px 0;font-size:15px;">Click Any Beat or Arrow</h3>
        <p style="color:var(--ink-soft);font-size:12.5px;">
          Select a Beat card to edit its subtype, Read-Aloud box, GM notes, and linked assets—or double-click a beat to open the full Scene Script!
        </p>
        <div class="panel" style="background:var(--bg-card);font-size:12px;">
          <strong style="color:var(--red);">THE 3 GOLDEN RULES</strong>
          <ul style="padding-left:16px;margin:6px 0 0 0;color:var(--ink-soft);">
            <li>Always start with a <strong>Hook</strong>.</li>
            <li>Always end on a <strong>Climax → Resolution</strong>.</li>
            <li>Alternate <strong>Developments</strong> (info/RP) and <strong>Cliffhangers</strong> (action/peril).</li>
            <li>Budget <strong>30 minutes per Beat</strong>.</li>
          </ul>
        </div>
        <div class="panel" style="background:var(--bg-card);">
          <strong style="font-size:12px;display:block;margin-bottom:6px;">APPLY FULL BEAT CHART TEMPLATE</strong>
          <select id="bc-tpl-apply" style="margin-bottom:8px;">
            ${Object.entries(srd.adventure_templates).map(([k, t]) => `<option value="${k}">${escHtml(t.name)}</option>`).join("")}
          </select>
          <button class="btn btn-cyan btn-sm btn-block" id="bc-tpl-btn">Replace Current Chart with Template</button>
        </div>
      `;
      inspector.querySelector("#bc-tpl-btn")?.addEventListener("click", () => {
        const key = inspector.querySelector("#bc-tpl-apply").value;
        const tpl = srd.adventure_templates[key];
        if (!tpl) return;
        if (chart.nodes.length && !confirm("Replace existing beats on this chart with the selected template?")) return;
        const newNodes = tpl.beats.map(([btype, sub, btitle, x, y]) => ({
          id: uid("beat"), type: btype, subtype: sub, title: btitle, duration_minutes: 30, x, y,
          summary: `${sub} beat`, read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [],
          linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [],
        }));
        const newEdges = tpl.edges.map(([s, t, lbl, st]) => ({
          id: uid("edge"), source: newNodes[s].id, target: newNodes[t].id, label: lbl, style: st,
        }));
        chart.nodes = newNodes;
        chart.edges = newEdges;
        store.selectedBeatId = newNodes[0]?.id || null;
        store.markDirty(true);
        toast(`Applied template: ${tpl.name}`, "ok");
      });
      inspector.querySelector("#ins-mob-close")?.addEventListener("click", () => {
        viewState.mobileInspectorOpen = false;
        inspector.classList.remove("mobile-open");
      });
      return;
    }

    const meta = srd.beat_types[selNode.type] || srd.beat_types.development;
    const subInfo = meta.subtypes.find((s) => s.name === selNode.subtype);

    inspector.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span class="badge" style="background:${meta.color};color:#FFF;">${meta.label.toUpperCase()} INSPECTOR</span>
        <div class="btn-row">
          ${!isCampaign ? `<button class="btn btn-cyan btn-sm" id="ins-open-ms" title="Open Full Scene Manuscript Editor">Full Script ↗</button>` : ""}
          <button class="btn btn-danger btn-sm" id="ins-del">Delete</button>
          <button class="btn btn-ghost btn-sm mobile-only" id="ins-mob-close">✕</button>
        </div>
      </div>

      <div class="field"><label>Beat Title</label><input type="text" id="ins-title" value="${escHtml(selNode.title)}" /></div>

      <div class="grid-2" style="gap:8px;">
        <div class="field"><label>Beat Category</label>
          <select id="ins-type">
            ${Object.entries(srd.beat_types).map(([k, v]) => `<option value="${k}" ${selNode.type === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Minutes</label><input type="number" step="5" min="5" id="ins-dur" value="${selNode.duration_minutes}" /></div>
      </div>

      <div class="field">
        <label>Official Corebook Subtype (p. 397–407)</label>
        <select id="ins-sub">
          ${meta.subtypes.map((st) => `<option value="${escHtml(st.name)}" ${selNode.subtype === st.name ? "selected" : ""}>${escHtml(st.name)}</option>`).join("")}
          ${!subInfo ? `<option value="${escHtml(selNode.subtype)}" selected>${escHtml(selNode.subtype)}</option>` : ""}
        </select>
        ${subInfo ? `<div style="font-size:11px;color:var(--cyan);margin-top:4px;line-height:1.35;">${escHtml(subInfo.desc)}</div>` : ""}
      </div>

      ${isCampaign ? `
      <div class="field">
        <label>Linked Episode (Double-Click Node to Jump Inside)</label>
        <select id="ins-ep-link">
          <option value="">(None / Arc Milestone)</option>
          ${p.episodes.map((e) => `<option value="${e.id}" ${selNode.linked_episode_id === e.id ? "selected" : ""}>Ep ${e.number}: ${escHtml(e.title)}</option>`).join("")}
        </select>
      </div>` : ""}

      <div class="field"><label>Card Summary</label><input type="text" id="ins-summary" value="${escHtml(selNode.summary)}" /></div>
      <div class="field"><label>Read-Aloud Box</label><textarea class="read-aloud-input" id="ins-ra">${escHtml(selNode.read_aloud)}</textarea></div>
      <div class="field"><label>GM Notes &amp; Action</label><textarea id="ins-gm" style="min-height:95px;">${escHtml(selNode.gm_notes)}</textarea></div>
      <div class="field"><label>Losing the Beat (Fail Forward)</label><textarea id="ins-ff" style="min-height:60px;">${escHtml(selNode.fail_forward)}</textarea></div>

      <div class="btn-row" style="margin-top:8px;">
        <button class="btn btn-ghost btn-sm" id="ins-add-next">+ Chain Next Beat →</button>
      </div>
    `;

    inspector.querySelector("#ins-title").addEventListener("input", (e) => { selNode.title = e.target.value; store.markDirty(); drawNodes(); });
    inspector.querySelector("#ins-dur").addEventListener("input", (e) => { selNode.duration_minutes = Math.max(5, parseInt(e.target.value, 10) || 30); store.markDirty(); drawNodes(); });
    inspector.querySelector("#ins-type").addEventListener("change", (e) => {
      selNode.type = e.target.value;
      selNode.subtype = srd.beat_types[selNode.type]?.subtypes?.[0]?.name || "";
      store.markDirty(true);
    });
    inspector.querySelector("#ins-sub").addEventListener("change", (e) => {
      selNode.subtype = e.target.value;
      store.markDirty();
      drawNodes();
      drawInspector();
    });
    inspector.querySelector("#ins-ep-link")?.addEventListener("change", (e) => {
      selNode.linked_episode_id = e.target.value || null;
      store.markDirty();
      drawNodes();
    });
    inspector.querySelector("#ins-summary").addEventListener("input", (e) => { selNode.summary = e.target.value; store.markDirty(); drawNodes(); });
    inspector.querySelector("#ins-ra").addEventListener("input", (e) => { selNode.read_aloud = e.target.value; store.markDirty(); drawNodes(); });
    inspector.querySelector("#ins-gm").addEventListener("input", (e) => { selNode.gm_notes = e.target.value; store.markDirty(); });
    inspector.querySelector("#ins-ff").addEventListener("input", (e) => { selNode.fail_forward = e.target.value; store.markDirty(); });

    inspector.querySelector("#ins-open-ms")?.addEventListener("click", () => {
      store.selectedBeatId = selNode.id;
      window.dispatchEvent(new CustomEvent("studio:navigate", { detail: "manuscript" }));
    });
    inspector.querySelector("#ins-del").addEventListener("click", () => {
      chart.nodes = chart.nodes.filter((n) => n.id !== selNode.id);
      chart.edges = chart.edges.filter((e) => e.source !== selNode.id && e.target !== selNode.id);
      store.selectedBeatId = null;
      store.markDirty(true);
    });
    inspector.querySelector("#ins-add-next").addEventListener("click", () => {
      const nextType = selNode.type === "development" ? "cliffhanger" : selNode.type === "cliffhanger" ? "development" : selNode.type === "climax" ? "resolution" : "development";
      const sub = srd.beat_types[nextType].subtypes[0].name;
      const nb = {
        id: uid("beat"), type: nextType, subtype: sub, title: `Next ${srd.beat_types[nextType].label}`,
        duration_minutes: 30, x: selNode.x + 300, y: selNode.y, summary: "", read_aloud: "", gm_notes: "", fail_forward: "",
        clues: [], skill_checks: [], linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [],
      };
      chart.nodes.push(nb);
      chart.edges.push({ id: uid("edge"), source: selNode.id, target: nb.id, label: "", style: "main" });
      store.selectedBeatId = nb.id;
      store.markDirty(true);
    });
    inspector.querySelector("#ins-mob-close")?.addEventListener("click", () => {
      viewState.mobileInspectorOpen = false;
      inspector.classList.remove("mobile-open");
    });
  }

  // Initial render
  drawNodes();
  drawEdges();
  drawInspector();

  // Pan canvas on background mousedown
  wrap.addEventListener("mousedown", (ev) => {
    if (ev.target.closest(".bc-node") || ev.target.closest(".bc-edge-group") || ev.target.closest(".bc-validator-bar") || ev.target.closest(".bc-zoom-bar")) return;
    store.selectedBeatId = null;
    store.selectedEdgeId = null;
    drawNodes();
    drawEdges();
    drawInspector();
    isPanning = true;
    wrap.classList.add("panning");
    panStart = { x: ev.clientX, y: ev.clientY, origX: viewState.panX, origY: viewState.panY };
  });

  // Global mousemove & mouseup (bound cleanly to wrap & window for smooth drags)
  const onMouseMove = (ev) => {
    if (dragNode) {
      const pt = toCanvasCoords(ev.clientX, ev.clientY);
      let nx = pt.x - dragOffset.x;
      let ny = pt.y - dragOffset.y;
      if (viewState.snap) {
        nx = Math.round(nx / 20) * 20;
        ny = Math.round(ny / 20) * 20;
      }
      dragNode.x = Math.max(20, nx);
      dragNode.y = Math.max(20, ny);
      const card = nodesLayer.querySelector(`[data-node-id="${dragNode.id}"]`);
      if (card) {
        card.style.left = `${dragNode.x}px`;
        card.style.top = `${dragNode.y}px`;
      }
      drawEdges();
      return;
    }
    if (isPanning) {
      viewState.panX = panStart.origX + (ev.clientX - panStart.x);
      viewState.panY = panStart.origY + (ev.clientY - panStart.y);
      applyTransform();
      return;
    }
    if (connectSourceId && tempLine) {
      const src = chart.nodes.find((n) => n.id === connectSourceId);
      if (!src) return;
      const pt = toCanvasCoords(ev.clientX, ev.clientY);
      const x1 = src.x + NODE_W, y1 = src.y + NODE_H / 2;
      const c = Math.max(40, Math.abs(pt.x - x1) * 0.45);
      tempLine.setAttribute("d", `M ${x1} ${y1} C ${x1 + c} ${y1}, ${pt.x - c} ${pt.y}, ${pt.x} ${pt.y}`);
    }
  };

  const onMouseUp = (ev) => {
    if (dragNode) {
      dragNode = null;
      store.markDirty();
    }
    if (isPanning) {
      isPanning = false;
      wrap.classList.remove("panning");
    }
    if (connectSourceId) {
      const targetCard = ev.target.closest?.(".bc-node");
      const targetId = targetCard?.dataset?.nodeId;
      if (targetId && targetId !== connectSourceId) {
        const exists = chart.edges.some((e) => e.source === connectSourceId && e.target === targetId);
        if (!exists) {
          const ne = { id: uid("edge"), source: connectSourceId, target: targetId, label: "", style: "main" };
          chart.edges.push(ne);
          store.selectedEdgeId = ne.id;
          store.selectedBeatId = null;
          store.markDirty(true);
          toast("Connected beats! Edit arrow label/style in the Inspector.", "ok");
        }
      }
      connectSourceId = null;
      wrap.classList.remove("connecting");
      if (tempLine) { tempLine.remove(); tempLine = null; }
    }
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  // Clean up listeners when view changes
  container._cleanup = () => {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  };

  // Touch Pan & Two-Finger Pinch-to-Zoom on Canvas (Phone / Tablet)
  let pinchStartDist = 0;
  let pinchStartZoom = viewState.zoom;

  wrap.addEventListener("touchstart", (ev) => {
    if (ev.touches.length === 2) {
      dragNode = null;
      isPanning = false;
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartZoom = viewState.zoom;
      return;
    }
    if (ev.touches.length === 1 && !ev.target.closest(".bc-node") && !ev.target.closest(".bc-validator-bar") && !ev.target.closest(".bc-zoom-bar")) {
      const t = ev.touches[0];
      isPanning = true;
      panStart = { x: t.clientX, y: t.clientY, origX: viewState.panX, origY: viewState.panY };
    }
  }, { passive: true });

  wrap.addEventListener("touchmove", (ev) => {
    if (ev.touches.length === 2 && pinchStartDist > 0) {
      ev.preventDefault();
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      const ratio = Math.hypot(dx, dy) / pinchStartDist;
      viewState.zoom = Math.max(0.32, Math.min(1.85, pinchStartZoom * ratio));
      applyTransform();
      return;
    }
    if (ev.touches.length === 1) {
      const t = ev.touches[0];
      if (dragNode) {
        ev.preventDefault();
        const pt = toCanvasCoords(t.clientX, t.clientY);
        let nx = pt.x - dragOffset.x;
        let ny = pt.y - dragOffset.y;
        if (viewState.snap) {
          nx = Math.round(nx / 20) * 20;
          ny = Math.round(ny / 20) * 20;
        }
        dragNode.x = Math.max(20, nx);
        dragNode.y = Math.max(20, ny);
        const card = nodesLayer.querySelector(`[data-node-id="${dragNode.id}"]`);
        if (card) { card.style.left = `${dragNode.x}px`; card.style.top = `${dragNode.y}px`; }
        drawEdges();
      } else if (isPanning) {
        ev.preventDefault();
        viewState.panX = panStart.origX + (t.clientX - panStart.x);
        viewState.panY = panStart.origY + (t.clientY - panStart.y);
        applyTransform();
      }
    }
  }, { passive: false });

  wrap.addEventListener("touchend", () => {
    if (dragNode) { dragNode = null; store.markDirty(); }
    isPanning = false;
    pinchStartDist = 0;
  });

  // Mouse wheel zoom
  wrap.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.1 : 0.91;
    viewState.zoom = Math.max(0.32, Math.min(1.85, viewState.zoom * factor));
    applyTransform();
  }, { passive: false });

  // Toolbar controls
  container.querySelector("#bc-chart-select")?.addEventListener("change", (e) => {
    store.activeEpisodeId = e.target.value;
    store.selectedBeatId = null;
    store.selectedEdgeId = null;
    renderBeatChartView(container);
  });

  container.querySelectorAll("[data-bc-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const btype = btn.dataset.bcAdd;
      const sub = srd.beat_types[btype]?.subtypes?.[0]?.name || "Beat";
      const last = chart.nodes[chart.nodes.length - 1];
      const nb = {
        id: uid("beat"), type: btype, subtype: sub, title: `New ${srd.beat_types[btype].label}`,
        duration_minutes: 30,
        x: last ? last.x + 290 : 100,
        y: last ? last.y : 200,
        summary: "", read_aloud: "", gm_notes: "", fail_forward: "", clues: [], skill_checks: [],
        linked_npc_ids: [], linked_location_ids: [], linked_net_ids: [], linked_encounter_ids: [], linked_handout_ids: [], linked_clock_ids: [], tags: [],
      };
      chart.nodes.push(nb);
      if (last) chart.edges.push({ id: uid("edge"), source: last.id, target: nb.id, label: "", style: "main" });
      store.selectedBeatId = nb.id;
      store.selectedEdgeId = null;
      store.markDirty(true);
    });
  });

  container.querySelector("#bc-auto-lr")?.addEventListener("click", () => {
    autoLayoutChart(chart, "LR");
    store.markDirty(true);
    toast("Auto-arranged Left-to-Right!", "ok");
  });
  container.querySelector("#bc-auto-tb")?.addEventListener("click", () => {
    autoLayoutChart(chart, "TB");
    store.markDirty(true);
    toast("Auto-arranged Top-to-Bottom!", "ok");
  });

  const fitToView = () => {
    if (!chart.nodes.length) return;
    const minX = Math.min(...chart.nodes.map((n) => n.x)) - 40;
    const minY = Math.min(...chart.nodes.map((n) => n.y)) - 40;
    const maxX = Math.max(...chart.nodes.map((n) => n.x + NODE_W)) + 40;
    const maxY = Math.max(...chart.nodes.map((n) => n.y + NODE_H)) + 80;
    const rect = wrap.getBoundingClientRect();
    const scale = Math.min(1.05, Math.max(0.35, Math.min(rect.width / (maxX - minX), rect.height / (maxY - minY))));
    viewState.zoom = scale;
    viewState.panX = (rect.width - (maxX - minX) * scale) / 2 - minX * scale;
    viewState.panY = (rect.height - (maxY - minY) * scale) / 2 - minY * scale;
    applyTransform();
  };

  container.querySelector("#bc-fit")?.addEventListener("click", fitToView);
  container.querySelector("#bc-z-in")?.addEventListener("click", () => { viewState.zoom = Math.min(1.85, viewState.zoom + 0.12); applyTransform(); });
  container.querySelector("#bc-z-out")?.addEventListener("click", () => { viewState.zoom = Math.max(0.32, viewState.zoom - 0.12); applyTransform(); });
  container.querySelector("#bc-snap-toggle")?.addEventListener("click", () => { viewState.snap = !viewState.snap; renderBeatChartView(container); });

  container.querySelector("#bc-link-mode")?.addEventListener("click", () => {
    viewState.linkMode = !viewState.linkMode;
    viewState.linkSourceId = null;
    if (viewState.linkMode) toast("Link Mode ON: Tap Source Beat, then tap Target Beat!", "info");
    renderBeatChartView(container);
  });

  container.querySelector("#bc-toggle-inspector")?.addEventListener("click", () => {
    viewState.mobileInspectorOpen = !viewState.mobileInspectorOpen;
    inspector.classList.toggle("mobile-open", viewState.mobileInspectorOpen);
  });

  container.querySelector("#bc-dl-svg")?.addEventListener("click", async () => {
    await store.saveNow(false);
    await api.downloadBeatChartSvg(p, store.activeEpisodeId, "official_red");
  });

  // Fit smoothly on initial load if chart is wide
  setTimeout(fitToView, 20);
}
