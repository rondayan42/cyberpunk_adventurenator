"""
Pure-Python Vector SVG Generators for Cyberpunk RED Studio & Automatic PDF Maker:
- Beat Chart Flowcharts (curved Bezier edges, labeled branches, color-coded chamfered beat cards)
- NET Architecture Vertical Elevator Diagrams (supporting branches after Floor 2)
- Countdown / Faction Clocks (segmented circular clocks)
- Procedural Cyberpunk RED Vector Covers (4 motifs)
"""

from __future__ import annotations

import html
import math
from typing import Dict, List, Tuple

from backend.models import BeatChart, BeatNode, CountdownClock, NetArchitecture
from backend.srd_data import BLACK_ICE_CATALOG, DEMONS_CATALOG


def _esc(text: str) -> str:
    return html.escape(str(text or ""), quote=True)


def _wrap_text(text: str, max_chars: int = 24, max_lines: int = 2) -> List[str]:
    words = (text or "").split()
    if not words:
        return [""]
    lines: List[str] = []
    cur = ""
    for w in words:
        if len(cur) + len(w) + (1 if cur else 0) <= max_chars:
            cur = f"{cur} {w}".strip()
        else:
            if cur:
                lines.append(cur)
            cur = w[:max_chars]
            if len(lines) >= max_lines - 1:
                break
    if cur and len(lines) < max_lines:
        lines.append(cur)
    if len(" ".join(words)) > sum(len(l) for l in lines) + len(lines) and lines:
        lines[-1] = lines[-1][: max(1, max_chars - 1)] + "…"
    return lines


# ---------------------------------------------------------------------------
# Beat Chart Flowchart SVG Renderer
# ---------------------------------------------------------------------------

_BEAT_PALETTES = {
    "official_red": {
        "canvas_bg": "#FAF8F7",
        "grid": "#ECE6E4",
        "card_bg": "#FFFFFF",
        "card_text": "#14151A",
        "muted": "#5A5F6D",
        "edge_main": "#CC1E25",
        "edge_branch": "#0284C7",
        "edge_fail_forward": "#D97706",
        "edge_secret": "#7C3AED",
        "label_bg": "#FFFFFF",
        "types": {
            "hook": ("#D97706", "#FEF3C7"),
            "development": ("#0284C7", "#E0F2FE"),
            "cliffhanger": ("#CC1E25", "#FEE2E2"),
            "climax": ("#BE123C", "#FFE4E6"),
            "resolution": ("#059669", "#D1FAE5"),
            "side_quest": ("#7C3AED", "#EDE9FE"),
            "downtime": ("#475569", "#F1F5F9"),
        },
    },
    "noir_dark": {
        "canvas_bg": "#0D0F16",
        "grid": "#1B2030",
        "card_bg": "#151926",
        "card_text": "#F1F5F9",
        "muted": "#94A3B8",
        "edge_main": "#E61E2A",
        "edge_branch": "#06B6D4",
        "edge_fail_forward": "#F59E0B",
        "edge_secret": "#A855F7",
        "label_bg": "#0D0F16",
        "types": {
            "hook": ("#F59E0B", "#2B2008"),
            "development": ("#06B6D4", "#08242C"),
            "cliffhanger": ("#E61E2A", "#2E090E"),
            "climax": ("#F43F5E", "#360A18"),
            "resolution": ("#10B981", "#06261C"),
            "side_quest": ("#A855F7", "#210E36"),
            "downtime": ("#64748B", "#161B26"),
        },
    },
    "print_friendly": {
        "canvas_bg": "#FFFFFF",
        "grid": "#F0F0F0",
        "card_bg": "#FFFFFF",
        "card_text": "#111111",
        "muted": "#444444",
        "edge_main": "#111111",
        "edge_branch": "#555555",
        "edge_fail_forward": "#991B1B",
        "edge_secret": "#666666",
        "label_bg": "#FFFFFF",
        "types": {
            "hook": ("#111111", "#F3F4F6"),
            "development": ("#333333", "#F9FAFB"),
            "cliffhanger": ("#B91C1C", "#FEF2F2"),
            "climax": ("#7F1D1D", "#FEE2E2"),
            "resolution": ("#111111", "#F3F4F6"),
            "side_quest": ("#444444", "#F5F5F5"),
            "downtime": ("#555555", "#F9FAFB"),
        },
    },
}


def render_beat_chart_svg(chart: BeatChart, theme: str = "official_red") -> str:
    pal = _BEAT_PALETTES.get(theme, _BEAT_PALETTES["official_red"])
    if not chart.nodes:
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 120" width="100%">'
            f'<rect width="600" height="120" fill="{pal["canvas_bg"]}" stroke="{pal["grid"]}"/>'
            f'<text x="300" y="65" text-anchor="middle" fill="{pal["muted"]}" font-family="Segoe UI, Arial, sans-serif" font-size="14">No beats defined in this chart yet.</text>'
            f'</svg>'
        )

    NODE_W = 228
    NODE_H = 104
    PAD = 64

    # Spread tightly spaced nodes slightly for crisp print edge-label legibility
    raw_xs = sorted({round(n.x / 20) * 20 for n in chart.nodes})
    scale_x = 1.24 if len(raw_xs) > 1 and min(raw_xs[i + 1] - raw_xs[i] for i in range(len(raw_xs) - 1)) < 330 else 1.0

    pos_map = {n.id: (n.x * scale_x, n.y) for n in chart.nodes}

    min_x = min(pos_map[n.id][0] for n in chart.nodes)
    min_y = min(pos_map[n.id][1] for n in chart.nodes)
    max_x = max(pos_map[n.id][0] + NODE_W for n in chart.nodes)
    max_y = max(pos_map[n.id][1] + NODE_H for n in chart.nodes)

    vb_x = min_x - PAD
    vb_y = min_y - PAD
    vb_w = max(680, (max_x - min_x) + PAD * 2)
    vb_h = max(240, (max_y - min_y) + PAD * 2)

    node_map: Dict[str, BeatNode] = {n.id: n for n in chart.nodes}

    parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x:.0f} {vb_y:.0f} {vb_w:.0f} {vb_h:.0f}" width="100%" style="display:block;max-height:520px;">',
        "<defs>",
    ]
    for style_key, color_key in [
        ("main", "edge_main"),
        ("branch", "edge_branch"),
        ("fail_forward", "edge_fail_forward"),
        ("secret", "edge_secret"),
    ]:
        col = pal[color_key]
        parts.append(
            f'<marker id="arrow_{style_key}" viewBox="0 0 10 10" refX="8.5" refY="5" '
            f'markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            f'<path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="{col}"/></marker>'
        )
    parts.append("</defs>")

    # Background + subtle cyber frame
    parts.append(f'<rect x="{vb_x}" y="{vb_y}" width="{vb_w}" height="{vb_h}" fill="{pal["canvas_bg"]}" stroke="{pal["grid"]}" stroke-width="1.5"/>')

    # Draw edges first
    for edge in chart.edges:
        src = node_map.get(edge.source)
        tgt = node_map.get(edge.target)
        if not src or not tgt:
            continue

        sx, sy = pos_map[src.id]
        tx, ty = pos_map[tgt.id]
        dx = (tx + NODE_W / 2) - (sx + NODE_W / 2)
        dy = (ty + NODE_H / 2) - (sy + NODE_H / 2)

        if abs(dx) >= abs(dy) * 0.75:
            if dx >= 0:
                x1, y1 = sx + NODE_W, sy + NODE_H / 2
                x2, y2 = tx, ty + NODE_H / 2
            else:
                x1, y1 = sx, sy + NODE_H / 2
                x2, y2 = tx + NODE_W, ty + NODE_H / 2
            cx = max(45.0, abs(x2 - x1) * 0.45)
            c1x = x1 + cx if dx >= 0 else x1 - cx
            c2x = x2 - cx if dx >= 0 else x2 + cx
            d = f"M {x1:.1f} {y1:.1f} C {c1x:.1f} {y1:.1f}, {c2x:.1f} {y2:.1f}, {x2:.1f} {y2:.1f}"
            mx, my = (x1 + x2) / 2, (y1 + y2) / 2 - 14
        else:
            if dy >= 0:
                x1, y1 = sx + NODE_W / 2, sy + NODE_H
                x2, y2 = tx + NODE_W / 2, ty
            else:
                x1, y1 = sx + NODE_W / 2, sy
                x2, y2 = tx + NODE_W / 2, ty + NODE_H
            cy = max(40.0, abs(y2 - y1) * 0.45)
            c1y = y1 + cy if dy >= 0 else y1 - cy
            c2y = y2 - cy if dy >= 0 else y2 + cy
            d = f"M {x1:.1f} {y1:.1f} C {x1:.1f} {c1y:.1f}, {x2:.1f} {c2y:.1f}, {x2:.1f} {y2:.1f}"
            mx, my = (x1 + x2) / 2, (y1 + y2) / 2

        col = pal.get(f"edge_{edge.style}", pal["edge_main"])
        dash = ""
        if edge.style == "branch":
            dash = ' stroke-dasharray="7,4"'
        elif edge.style == "fail_forward":
            dash = ' stroke-dasharray="3,4"'
        elif edge.style == "secret":
            dash = ' stroke-dasharray="10,4,2,4"'

        parts.append(
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2.4"{dash} marker-end="url(#arrow_{edge.style})"/>'
        )
        if edge.label:
            lbl = _esc(edge.label[:28])
            lw = max(44, len(edge.label[:28]) * 6.2 + 12)
            parts.append(
                f'<rect x="{mx - lw/2:.1f}" y="{my - 11:.1f}" width="{lw:.1f}" height="18" rx="3" '
                f'fill="{pal["label_bg"]}" stroke="{col}" stroke-width="1"/>'
            )
            parts.append(
                f'<text x="{mx:.1f}" y="{my + 2:.1f}" text-anchor="middle" fill="{col}" '
                f'font-family="Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="700">{lbl}</text>'
            )

    # Draw Beat Nodes (chamfered cyberpunk card)
    for idx, node in enumerate(chart.nodes, start=1):
        accent, tint = pal["types"].get(node.type, ("#CC1E25", "#FEE2E2"))
        x, y = pos_map[node.id]
        c = 10  # chamfer size
        poly = (
            f"{x},{y} {x + NODE_W - c},{y} {x + NODE_W},{y + c} "
            f"{x + NODE_W},{y + NODE_H} {x + c},{y + NODE_H} {x},{y + NODE_H - c}"
        )
        hdr_poly = f"{x},{y} {x + NODE_W - c},{y} {x + NODE_W},{y + c} {x + NODE_W},{y + 26} {x},{y + 26}"

        # Card body & accent header
        parts.append(f'<polygon points="{poly}" fill="{pal["card_bg"]}" stroke="{accent}" stroke-width="2"/>')
        parts.append(f'<polygon points="{hdr_poly}" fill="{accent}"/>')

        # Type badge + Beat # + Duration
        type_lbl = _esc(node.type.replace("_", " ").upper())
        parts.append(
            f'<text x="{x + 10}" y="{y + 17}" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" '
            f'font-size="10.5" font-weight="800" letter-spacing="0.6">#{idx} {type_lbl}</text>'
        )
        parts.append(
            f'<text x="{x + NODE_W - 12}" y="{y + 17}" text-anchor="end" fill="#FFFFFF" opacity="0.92" '
            f'font-family="Consolas, monospace" font-size="10">{node.duration_minutes}m</text>'
        )

        # Title (1-2 lines)
        title_lines = _wrap_text(node.title, max_chars=24, max_lines=2)
        ty = y + 46
        for tl in title_lines:
            parts.append(
                f'<text x="{x + 10}" y="{ty}" fill="{pal["card_text"]}" font-family="Segoe UI, Arial, sans-serif" '
                f'font-size="12.5" font-weight="700">{_esc(tl)}</text>'
            )
            ty += 16

        # Subtype pill at bottom
        sub = _esc((node.subtype or "")[:28])
        parts.append(
            f'<rect x="{x + 10}" y="{y + NODE_H - 25}" width="{min(NODE_W - 20, max(64, len(node.subtype or '') * 6 + 16))}" '
            f'height="17" rx="2" fill="{tint}"/>'
        )
        parts.append(
            f'<text x="{x + 16}" y="{y + NODE_H - 13}" fill="{accent}" font-family="Segoe UI, Arial, sans-serif" '
            f'font-size="9.5" font-weight="700">{sub}</text>'
        )

        # Mini indicators for linked NET / Encounters / Handouts
        badges = []
        if node.linked_net_ids:
            badges.append("NET")
        if node.linked_encounter_ids:
            badges.append("FNF")
        if node.linked_handout_ids:
            badges.append("HND")
        if badges:
            bx = x + NODE_W - 10
            parts.append(
                f'<text x="{bx}" y="{y + NODE_H - 13}" text-anchor="end" fill="{pal["muted"]}" '
                f'font-family="Consolas, monospace" font-size="9" font-weight="700">{" · ".join(badges)}</text>'
            )

    parts.append("</svg>")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# NET Architecture Vertical Elevator SVG Diagram
# ---------------------------------------------------------------------------

def render_net_architecture_svg(net: NetArchitecture, theme: str = "official_red") -> str:
    is_dark = theme == "noir_dark"
    bg = "#0D0F16" if is_dark else "#FFFFFF"
    text_col = "#F1F5F9" if is_dark else "#14151A"
    muted = "#94A3B8" if is_dark else "#5A5F6D"
    red = "#E61E2A" if is_dark else "#C81E25"
    cyan = "#06B6D4" if is_dark else "#0284C7"
    amber = "#F59E0B" if is_dark else "#D97706"
    card_bg = "#161B28" if is_dark else "#FDFBF9"
    border = "#2A3244" if is_dark else "#DDD6D4"

    # Group floors by branch
    branches_order: List[str] = ["Main"]
    for fl in net.floors:
        if fl.branch not in branches_order:
            branches_order.append(fl.branch)

    by_branch: Dict[str, List] = {b: [] for b in branches_order}
    for fl in sorted(net.floors, key=lambda f: f.floor_number):
        by_branch[fl.branch].append(fl)

    COL_W = 256
    COL_GAP = 44
    ROW_H = 74
    TOP_PAD = 80 if net.demon != "None" else 36
    LEFT_PAD = 24

    max_floor = max((fl.floor_number for fl in net.floors), default=3)
    svg_w = LEFT_PAD * 2 + len(branches_order) * COL_W + max(0, len(branches_order) - 1) * COL_GAP
    svg_h = TOP_PAD + max_floor * ROW_H + 30

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {svg_w} {svg_h}" width="100%" style="display:block;max-width:{svg_w}px;">',
        f'<rect width="{svg_w}" height="{svg_h}" fill="{bg}" stroke="{border}" stroke-width="1.5"/>',
    ]

    # Demon banner at top if present
    if net.demon != "None":
        d_info = DEMONS_CATALOG.get(net.demon, {})
        parts.append(f'<rect x="{LEFT_PAD}" y="12" width="{svg_w - LEFT_PAD * 2}" height="42" fill="{red}" rx="2"/>')
        parts.append(
            f'<text x="{LEFT_PAD + 12}" y="30" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" '
            f'font-size="11.5" font-weight="800">DEMON: {_esc(net.demon.upper())} '
            f'(REZ {d_info.get("rez", 0)} · INTF {d_info.get("interface", 0)} · {d_info.get("net_actions", 0)} NET ACT · CN {d_info.get("combat_number", 14)})</text>'
        )
        parts.append(
            f'<text x="{LEFT_PAD + 12}" y="46" fill="#FFE4E6" font-family="Segoe UI, Arial, sans-serif" '
            f'font-size="9.5">{_esc((net.demon_triggers or d_info.get("icon", ""))[:88])}</text>'
        )

    # Track coordinates for branch connectors
    coord_map: Dict[Tuple[str, int], Tuple[float, float]] = {}

    for b_idx, b_name in enumerate(branches_order):
        cx = LEFT_PAD + b_idx * (COL_W + COL_GAP)
        fls = by_branch[b_name]
        # Branch title
        parts.append(
            f'<text x="{cx + COL_W/2}" y="{TOP_PAD - 8}" text-anchor="middle" fill="{muted}" '
            f'font-family="Consolas, monospace" font-size="10" font-weight="700">{_esc(b_name.upper())} SHAFT</text>'
        )

        prev_y = None
        for fl in fls:
            y = TOP_PAD + (fl.floor_number - 1) * ROW_H + 8
            coord_map[(b_name, fl.floor_number)] = (cx, y)

            # Vertical elevator spine
            if prev_y is not None:
                parts.append(
                    f'<line x1="{cx + COL_W/2}" y1="{prev_y + 56}" x2="{cx + COL_W/2}" y2="{y}" '
                    f'stroke="{red if b_name == "Main" else cyan}" stroke-width="2.5"/>'
                )
            elif fl.branch != "Main" and fl.branch_from_floor:
                parent_pos = coord_map.get(("Main", fl.branch_from_floor))
                if parent_pos:
                    px, py = parent_pos
                    parts.append(
                        f'<path d="M {px + COL_W} {py + 28} L {cx + COL_W/2} {py + 28} L {cx + COL_W/2} {y}" '
                        f'fill="none" stroke="{cyan}" stroke-width="2.2" stroke-dasharray="5,3"/>'
                    )
            prev_y = y

            # Color by node type
            if fl.node_type == "Black ICE":
                accent = red
            elif fl.node_type == "Control Node":
                accent = amber
            elif fl.node_type == "File":
                accent = "#10B981"
            elif fl.node_type == "Password":
                accent = cyan
            else:
                accent = muted

            # Floor card
            parts.append(f'<rect x="{cx}" y="{y}" width="{COL_W}" height="56" fill="{card_bg}" stroke="{accent}" stroke-width="2" rx="3"/>')
            parts.append(f'<rect x="{cx}" y="{y}" width="32" height="56" fill="{accent}"/>')
            parts.append(
                f'<text x="{cx + 16}" y="{y + 33}" text-anchor="middle" fill="#FFFFFF" '
                f'font-family="Consolas, monospace" font-size="13" font-weight="800">F{fl.floor_number}</text>'
            )

            # Label & DV / ICE stats
            lbl = _esc((fl.label or fl.node_type)[:28])
            parts.append(
                f'<text x="{cx + 42}" y="{y + 20}" fill="{text_col}" font-family="Segoe UI, Arial, sans-serif" '
                f'font-size="11" font-weight="700">{lbl}</text>'
            )

            if fl.node_type == "Black ICE" and fl.black_ice:
                ice_bits = []
                for ice_n in fl.black_ice[:2]:
                    st = BLACK_ICE_CATALOG.get(ice_n, {})
                    ice_bits.append(f"{ice_n} (ATK {st.get('atk','?')} REZ {st.get('rez','?')})")
                sub = " · ".join(ice_bits)
            elif fl.dv:
                verb = {"Password": "Backdoor", "File": "Eye-Dee", "Control Node": "Control"}.get(fl.node_type, "Check")
                sub = f"{verb} DV{fl.dv}" + (f" · {fl.defense_type}" if fl.defense_type else "")
            else:
                sub = fl.node_type

            parts.append(
                f'<text x="{cx + 42}" y="{y + 36}" fill="{accent}" font-family="Consolas, monospace" '
                f'font-size="9.5" font-weight="700">{_esc(sub[:34])}</text>'
            )
            if fl.details:
                parts.append(
                    f'<text x="{cx + 42}" y="{y + 49}" fill="{muted}" font-family="Segoe UI, Arial, sans-serif" '
                    f'font-size="8.5">{_esc(fl.details[:36])}</text>'
                )

    parts.append("</svg>")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# Segmented Countdown Clock SVG
# ---------------------------------------------------------------------------

def render_clock_svg(clock: CountdownClock, size: int = 72, theme: str = "official_red") -> str:
    segs = max(2, min(12, clock.segments))
    filled = max(0, min(segs, clock.filled))
    cx = cy = size / 2
    r = size * 0.43
    fill_col = "#E61E2A" if clock.clock_type in ("Threat", "Faction Scheme", "Mission Timer") else "#06B6D4"
    empty_col = "#1D2230" if theme == "noir_dark" else "#F4EFEF"
    stroke_col = "#0F172A" if theme != "noir_dark" else "#E2E8F0"

    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">']
    for i in range(segs):
        a0 = -math.pi / 2 + (2 * math.pi * i / segs)
        a1 = -math.pi / 2 + (2 * math.pi * (i + 1) / segs)
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        large = 1 if (a1 - a0) > math.pi else 0
        d = f"M {cx:.2f} {cy:.2f} L {x0:.2f} {y0:.2f} A {r:.2f} {r:.2f} 0 {large} 1 {x1:.2f} {y1:.2f} Z"
        col = fill_col if i < filled else empty_col
        parts.append(f'<path d="{d}" fill="{col}" stroke="{stroke_col}" stroke-width="1.6"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r * 0.22:.1f}" fill="{stroke_col}"/>')
    parts.append("</svg>")
    return "".join(parts)


# ---------------------------------------------------------------------------
# Procedural Cyberpunk RED Vector Cover Graphic
# ---------------------------------------------------------------------------

def render_cover_art_svg(motif: str = "skyline") -> str:
    if motif == "circuit":
        art = """
        <g stroke="#E61E2A" stroke-width="2" fill="none" opacity="0.45">
          <path d="M0 140 L180 140 L220 180 L420 180 L470 130 L800 130"/>
          <path d="M0 240 L120 240 L160 280 L360 280 L410 330 L800 330"/>
          <path d="M0 420 L260 420 L310 370 L580 370 L640 430 L800 430"/>
          <path d="M180 140 L180 50 M420 180 L420 0 M310 370 L310 520 M580 370 L580 560"/>
          <circle cx="180" cy="140" r="6" fill="#E61E2A"/><circle cx="420" cy="180" r="6" fill="#E61E2A"/>
          <circle cx="310" cy="370" r="6" fill="#06B6D4"/><circle cx="580" cy="370" r="6" fill="#E61E2A"/>
        </g>
        """
    elif motif == "crosshair":
        art = """
        <g stroke="#E61E2A" fill="none" opacity="0.48">
          <circle cx="540" cy="240" r="170" stroke-width="2" stroke-dasharray="14 8"/>
          <circle cx="540" cy="240" r="115" stroke-width="3"/>
          <circle cx="540" cy="240" r="35" stroke-width="2" stroke="#06B6D4"/>
          <line x1="540" y1="20" x2="540" y2="460" stroke-width="1.5"/>
          <line x1="300" y1="240" x2="780" y2="240" stroke-width="1.5"/>
        </g>
        """
    elif motif == "netgrid":
        lines = []
        for i in range(0, 820, 45):
            lines.append(f'<line x1="{i}" y1="0" x2="{i}" y2="520" stroke="#E61E2A" stroke-width="1" opacity="0.22"/>')
        for j in range(0, 540, 45):
            lines.append(f'<line x1="0" y1="{j}" x2="800" y2="{j}" stroke="#06B6D4" stroke-width="1" opacity="0.18"/>')
        art = "".join(lines) + '<polygon points="480,80 700,80 730,110 730,360 450,360 450,110" fill="none" stroke="#E61E2A" stroke-width="3" opacity="0.6"/>'
    else:  # skyline (Night City Time of the Red crimson sun & megabuildings)
        art = """
        <defs>
          <radialGradient id="redsun" cx="68%" cy="34%" r="48%">
            <stop offset="0%" stop-color="#FF2A36" stop-opacity="0.72"/>
            <stop offset="55%" stop-color="#8A0E16" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#090A0F" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="800" height="520" fill="url(#redsun)"/>
        <circle cx="555" cy="185" r="118" fill="#E61E2A" opacity="0.28"/>
        <g fill="#0A0B10" stroke="#E61E2A" stroke-width="1.2" opacity="0.95">
          <rect x="20" y="250" width="65" height="270"/><rect x="95" y="190" width="58" height="330"/>
          <rect x="165" y="280" width="75" height="240"/><rect x="255" y="130" width="78" height="390"/>
          <rect x="348" y="210" width="64" height="310"/><rect x="425" y="95" width="90" height="425"/>
          <rect x="530" y="165" width="74" height="355"/><rect x="618" y="220" width="66" height="300"/>
          <rect x="696" y="145" width="88" height="375"/>
        </g>
        <g stroke="#06B6D4" stroke-width="2" opacity="0.55">
          <line x1="270" y1="150" x2="318" y2="150"/><line x1="442" y1="120" x2="498" y2="120"/>
          <line x1="442" y1="145" x2="498" y2="145"/><line x1="546" y1="190" x2="588" y2="190"/>
        </g>
        """
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" '
        'style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">'
        f"{art}</svg>"
    )
