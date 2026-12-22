"""
Local JSON-file storage for Cyberpunk RED Adventure & Campaign projects + asset uploads.
"""

from __future__ import annotations

import json
import os
import re
import shutil
from pathlib import Path
from typing import Dict, List, Optional

from backend.models import (
    AdventureProject,
    BeatChart,
    BeatEdge,
    BeatNode,
    Episode,
    RoleSpotlight,
    new_id,
    now_iso,
)
from backend.srd_data import ADVENTURE_TEMPLATES, CYBERPUNK_ROLES

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
PROJECTS_DIR = DATA_DIR / "projects"
ASSETS_DIR = DATA_DIR / "assets"
EXPORTS_DIR = ROOT_DIR / "exports"

for d in (DATA_DIR, PROJECTS_DIR, ASSETS_DIR, EXPORTS_DIR):
    d.mkdir(parents=True, exist_ok=True)


def _safe_id(project_id: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", project_id)
    if not cleaned:
        raise ValueError("Invalid project ID")
    return cleaned


def _project_path(project_id: str) -> Path:
    return PROJECTS_DIR / f"{_safe_id(project_id)}.json"


def list_projects() -> List[Dict]:
    items = []
    for path in sorted(PROJECTS_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
            total_beats = sum(len(ep.get("beat_chart", {}).get("nodes", [])) for ep in raw.get("episodes", []))
            items.append({
                "id": raw.get("id", path.stem),
                "title": raw.get("title", "Untitled"),
                "subtitle": raw.get("subtitle", ""),
                "author": raw.get("author", ""),
                "adventure_format": raw.get("adventure_format", "oneshot_screamsheet"),
                "cover_image": raw.get("cover_image", ""),
                "genre_tags": raw.get("genre_tags", []),
                "primary_district": raw.get("primary_district", ""),
                "episode_count": len(raw.get("episodes", [])),
                "beat_count": total_beats,
                "npc_count": len(raw.get("npcs", [])),
                "updated_at": raw.get("updated_at", ""),
            })
        except Exception:
            continue
    return items


def load_project(project_id: str) -> Optional[AdventureProject]:
    path = _project_path(project_id)
    if not path.exists():
        return None
    raw = json.loads(path.read_text(encoding="utf-8"))
    return AdventureProject.model_validate(raw)


def save_project(project: AdventureProject) -> AdventureProject:
    project.updated_at = now_iso()
    path = _project_path(project.id)
    path.write_text(project.model_dump_json(indent=2), encoding="utf-8")
    return project


def delete_project(project_id: str) -> bool:
    path = _project_path(project_id)
    if path.exists():
        path.unlink()
        return True
    return False


def duplicate_project(project_id: str) -> Optional[AdventureProject]:
    orig = load_project(project_id)
    if not orig:
        return None
    data = orig.model_dump()
    data["id"] = new_id("adv")
    data["title"] = f"{orig.title} (Copy)"
    data["created_at"] = now_iso()
    data["updated_at"] = now_iso()
    copy_proj = AdventureProject.model_validate(data)
    return save_project(copy_proj)


def create_project_from_template(
    title: str,
    template_key: str = "oneshot_caper",
    adventure_format: Optional[str] = None,
    author: str = "Gamemaster",
    primary_district: str = "Watson Development",
    primary_zone: str = "Rebuilding Urban Center",
) -> AdventureProject:
    tpl = ADVENTURE_TEMPLATES.get(template_key, ADVENTURE_TEMPLATES["oneshot_caper"])
    fmt = adventure_format or tpl.get("format", "oneshot_screamsheet")

    nodes: List[BeatNode] = []
    for btype, subtype, btitle, bx, by in tpl["beats"]:
        nodes.append(
            BeatNode(
                type=btype,
                subtype=subtype,
                title=btitle,
                duration_minutes=30,
                x=float(bx),
                y=float(by),
                summary=f"{subtype} beat — describe what happens and what pushes the story forward.",
            )
        )

    edges: List[BeatEdge] = []
    for src_idx, tgt_idx, label, style in tpl["edges"]:
        if src_idx < len(nodes) and tgt_idx < len(nodes):
            edges.append(
                BeatEdge(
                    source=nodes[src_idx].id,
                    target=nodes[tgt_idx].id,
                    label=label,
                    style=style,
                )
            )

    ep1 = Episode(
        number=1,
        title="Episode 1: Opening Gig" if fmt != "oneshot_screamsheet" else title,
        subtitle=tpl["name"],
        episode_type="gig",
        synopsis="Initial episode seeded from template.",
        beat_chart=BeatChart(nodes=nodes, edges=edges, layout_direction="LR"),
    )

    episodes = [ep1]
    campaign_chart = BeatChart()

    if fmt in ("mini_campaign", "full_campaign", "sandbox_district"):
        ep2 = Episode(
            number=2,
            title="Episode 2: Escalation",
            subtitle="The factions strike back",
            episode_type="gig" if fmt != "sandbox_district" else "sandbox_thread",
            beat_chart=BeatChart(
                nodes=[
                    BeatNode(type="hook", subtype="Looming Threat", title="Fallout from Episode 1", x=100, y=200),
                    BeatNode(type="development", subtype="Clue", title="Uncover the Deeper Backer", x=400, y=200),
                    BeatNode(type="cliffhanger", subtype="Battle", title="Faction Retaliation", x=700, y=200),
                    BeatNode(type="climax", subtype="Final Battle", title="Strike the Stronghold", x=1000, y=200),
                    BeatNode(type="resolution", subtype="Ending Cliffhanger", title="Power Vacuum Opens", x=1300, y=200),
                ]
            ),
        )
        # Connect ep2 nodes linearly
        for i in range(len(ep2.beat_chart.nodes) - 1):
            ep2.beat_chart.edges.append(
                BeatEdge(source=ep2.beat_chart.nodes[i].id, target=ep2.beat_chart.nodes[i + 1].id, style="main")
            )
        episodes.append(ep2)

        # Build Master Campaign Arc chart linking Episodes
        c_n1 = BeatNode(type="hook", subtype="Looming Threat", title="Act I: " + ep1.title, x=120, y=200, linked_episode_id=ep1.id, duration_minutes=240)
        c_n2 = BeatNode(type="downtime", subtype="Faction Clock Interlude", title="Between Gigs: Hustles & Clocks", x=440, y=200, duration_minutes=30)
        c_n3 = BeatNode(type="cliffhanger", subtype="Battle", title="Act II: " + ep2.title, x=760, y=200, linked_episode_id=ep2.id, duration_minutes=240)
        c_n4 = BeatNode(type="climax", subtype="Final Battle", title="Act III: Campaign Climax", x=1080, y=200, duration_minutes=240)
        c_n5 = BeatNode(type="resolution", subtype="Greater Threat", title="Epilogue: Night City Remembers", x=1400, y=200, duration_minutes=60)
        campaign_chart = BeatChart(
            nodes=[c_n1, c_n2, c_n3, c_n4, c_n5],
            edges=[
                BeatEdge(source=c_n1.id, target=c_n2.id, label="Aftermath", style="main"),
                BeatEdge(source=c_n2.id, target=c_n3.id, label="Clock Advances", style="main"),
                BeatEdge(source=c_n3.id, target=c_n4.id, label="Point of No Return", style="main"),
                BeatEdge(source=c_n4.id, target=c_n5.id, label="Finale", style="main"),
            ],
        )

    role_spotlights = [RoleSpotlight(role=r["role"], hook_or_moment="") for r in CYBERPUNK_ROLES]

    proj = AdventureProject(
        title=title or "Untitled Night City Gig",
        subtitle=f"{tpl['name']} // Cyberpunk RED",
        author=author,
        adventure_format=fmt,  # type: ignore[arg-type]
        primary_zone=primary_zone,
        primary_district=primary_district,
        episodes=episodes,
        campaign_beat_chart=campaign_chart,
        role_spotlights=role_spotlights,
        atmosphere_mood="Acid drizzle over neon-slick asphalt, crimson dust hanging in the upper atmosphere, distant AV-4 turbines and bass vibrating from a basement club.",
    )
    return save_project(proj)


def save_uploaded_asset(filename: str, content: bytes) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in (".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"):
        raise ValueError("Unsupported image format. Use PNG, JPG, WEBP, GIF, or SVG.")
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "_", Path(filename).stem)[:32]
    final_name = f"{new_id('img')}_{safe_stem}{ext}"
    target = ASSETS_DIR / final_name
    target.write_bytes(content)
    return f"/assets/{final_name}"
