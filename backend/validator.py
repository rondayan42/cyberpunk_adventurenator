"""
Cyberpunk RED Adventure Readiness Audit & Beat Chart Validator.
Checks Corebook Beat Chart Golden Rules (p. 395-408), Encounter Balance (p. 399-400),
and Publication Completeness before exporting the final PDF.
"""

from __future__ import annotations

from typing import Any, Dict, List

from backend.models import AdventureProject, BeatChart, Encounter


def validate_beat_chart(chart: BeatChart, chart_label: str = "Beat Chart") -> Dict[str, Any]:
    issues: List[Dict[str, str]] = []
    nodes = chart.nodes
    edges = chart.edges

    total_minutes = sum(n.duration_minutes for n in nodes)
    node_map = {n.id: n for n in nodes}

    if not nodes:
        issues.append({"severity": "error", "code": "EMPTY_CHART", "message": f"{chart_label} has no beats yet."})
        return {"valid": False, "total_minutes": 0, "issues": issues, "counts": {}}

    counts: Dict[str, int] = {}
    for n in nodes:
        counts[n.type] = counts.get(n.type, 0) + 1

    # Corebook Rule 1: Must start with a Hook
    if counts.get("hook", 0) == 0:
        issues.append({"severity": "warning", "code": "NO_HOOK", "message": f"{chart_label}: Missing a Hook beat (Corebook Rule 1: Always start with a Hook)."})

    # Corebook Rule 2: Must have Climax and Resolution
    if counts.get("climax", 0) == 0:
        issues.append({"severity": "warning", "code": "NO_CLIMAX", "message": f"{chart_label}: Missing a Climax beat (Corebook Rule 2)."})
    if counts.get("resolution", 0) == 0:
        issues.append({"severity": "warning", "code": "NO_RESOLUTION", "message": f"{chart_label}: Missing a Resolution beat (Corebook Rule 2)."})

    # Corebook Rule 3: Alternate Developments and Cliffhangers
    for edge in edges:
        src = node_map.get(edge.source)
        tgt = node_map.get(edge.target)
        if not src or not tgt:
            continue
        if src.type == "development" and tgt.type == "development" and edge.style == "main":
            issues.append({
                "severity": "info",
                "code": "CONSECUTIVE_DEV",
                "message": f"{chart_label}: Two Developments in a row ('{src.title}' → '{tgt.title}'). Corebook Rule 3 recommends alternating Developments and Cliffhangers to keep tension high.",
            })
        if src.type == "cliffhanger" and tgt.type == "cliffhanger" and edge.style == "main":
            issues.append({
                "severity": "warning",
                "code": "CONSECUTIVE_CLIFF",
                "message": f"{chart_label}: Back-to-back Cliffhangers ('{src.title}' → '{tgt.title}'). Add a breathing-room Development between intense action beats.",
            })

    # Orphan / disconnected beat check
    if len(nodes) > 1:
        connected = set()
        for e in edges:
            connected.add(e.source)
            connected.add(e.target)
        orphans = [n.title for n in nodes if n.id not in connected]
        if orphans:
            issues.append({
                "severity": "warning",
                "code": "ORPHAN_BEATS",
                "message": f"{chart_label}: Disconnected beat(s): {', '.join(orphans[:4])}. Connect them or remove them.",
            })

    # Empty writing content check
    empty_notes = [n.title for n in nodes if not (n.gm_notes.strip() or n.read_aloud.strip() or n.summary.strip())]
    if empty_notes:
        issues.append({
            "severity": "info",
            "code": "SPARSE_BEATS",
            "message": f"{chart_label}: {len(empty_notes)} beat(s) have empty GM notes/read-aloud ({', '.join(empty_notes[:3])}).",
        })

    return {
        "valid": not any(i["severity"] == "error" for i in issues),
        "total_minutes": total_minutes,
        "estimated_hours": round(total_minutes / 60.0, 1),
        "counts": counts,
        "issues": issues,
    }


def evaluate_encounter_balance(enc: Encounter, party_size: int = 4) -> Dict[str, Any]:
    """Corebook p. 399-400 official encounter balance weights: Mook=1, Lt=2, Mini-Boss=3, Boss=4."""
    weights = {"Mook": 1, "Lieutenant": 2, "Mini-Boss": 3, "Boss": 4}
    enemy_power = sum(weights.get(u.tier, 1) * max(1, u.quantity) for u in enc.units)
    ratio = enemy_power / max(1, party_size)

    if enemy_power == 0:
        rating = "Empty"
        color = "#64748B"
    elif ratio <= 0.75:
        rating = "Skirmish / Easy"
        color = "#10B981"
    elif ratio <= 1.25:
        rating = "Balanced (Standard)"
        color = "#06B6D4"
    elif ratio <= 1.75:
        rating = "Dangerous / Climactic"
        color = "#F59E0B"
    else:
        rating = "Deadly / Overwhelming"
        color = "#E61E2A"

    return {
        "enemy_power": enemy_power,
        "party_power": party_size,
        "ratio": round(ratio, 2),
        "rating": rating,
        "color": color,
    }


def audit_adventure_readiness(project: AdventureProject) -> Dict[str, Any]:
    checks: List[Dict[str, Any]] = []

    def add(name: str, passed: bool, detail: str, category: str = "Core"):
        checks.append({"name": name, "passed": passed, "detail": detail, "category": category})

    add("Title & Premise", bool(project.title.strip() and project.player_pitch.strip()),
        "Adventure has both a Title and Player Pitch." if project.player_pitch.strip() else "Add a Player Pitch in Overview.", "Overview")
    add("The Rest of the Story (GM Truth)", bool(project.rest_of_the_story.strip()),
        "GM behind-the-scenes truth is documented." if project.rest_of_the_story.strip() else "Fill in 'The Rest of the Story' so GMs know what's really happening.", "Overview")
    add("Lifepath / Role Hooks", bool(project.lifepath_hooks.strip() or any(r.hook_or_moment.strip() for r in project.role_spotlights)),
        "Character tie-ins are ready." if project.lifepath_hooks.strip() else "Add Lifepath Hooks or Role Spotlights to make the gig personal.", "Overview")

    # Episodes & Beat Charts
    total_beats = 0
    total_minutes = 0
    beat_issues: List[Dict[str, str]] = []
    for ep in project.episodes:
        res = validate_beat_chart(ep.beat_chart, ep.title)
        total_beats += len(ep.beat_chart.nodes)
        total_minutes += res["total_minutes"]
        beat_issues.extend(res["issues"])

    if project.adventure_format in ("mini_campaign", "full_campaign", "sandbox_district"):
        has_campaign_chart = len(project.campaign_beat_chart.nodes) > 0
        add("Master Campaign Arc Chart", has_campaign_chart,
            f"{len(project.campaign_beat_chart.nodes)} arc nodes linking your campaign." if has_campaign_chart else "Map your multi-episode flow in the Master Campaign Arc chart.", "Campaign")

    add("Beat Charts Structured", total_beats >= 3 and not any(i["severity"] == "error" for i in beat_issues),
        f"{len(project.episodes)} episode(s), {total_beats} total beats (~{round(total_minutes/60.0, 1)} hrs table time).", "Beat Charts")

    has_read_aloud = any(n.read_aloud.strip() for ep in project.episodes for n in ep.beat_chart.nodes)
    add("Read-Aloud Atmosphere", has_read_aloud,
        "Boxed Read-Aloud descriptions included." if has_read_aloud else "Add sensory Read-Aloud prose to key beats for Cyberpunk RED tone.", "Manuscript")

    add("Night City Locations", len(project.locations) > 0,
        f"{len(project.locations)} location(s) with Threat Ratings." if project.locations else "Add at least one Location with District & Threat Rating.", "World")

    add("Cast & NPC Statblocks", len(project.npcs) > 0,
        f"{len(project.npcs)} NPC(s) built." if project.npcs else "Add Fixers, Contacts, and Opposition NPCs.", "World")

    add("Player Handouts / Screamsheets", len(project.handouts) > 0,
        f"{len(project.handouts)} player handout(s) ready for print." if project.handouts else "Create a Night City Today Screamsheet or Agent ZChat handout!", "Handouts")

    add("Payouts & Improvement Points", bool(project.rewards.base_payout_per_pc > 0 and project.rewards.recommended_ip_max > 0),
        f"{project.rewards.base_payout_per_pc}eb/PC · {project.rewards.recommended_ip_min}-{project.rewards.recommended_ip_max} IP.", "Rewards")

    # Warnings on encounter balance
    enc_summaries = []
    for enc in project.encounters:
        bal = evaluate_encounter_balance(enc, project.party_size)
        enc_summaries.append({"id": enc.id, "name": enc.name, **bal})

    passed_count = sum(1 for c in checks if c["passed"])
    score = int(round((passed_count / max(1, len(checks))) * 100))

    return {
        "score": score,
        "passed": passed_count,
        "total": len(checks),
        "total_beats": total_beats,
        "estimated_hours": round(total_minutes / 60.0, 1),
        "checks": checks,
        "beat_issues": beat_issues,
        "encounter_balances": enc_summaries,
    }
