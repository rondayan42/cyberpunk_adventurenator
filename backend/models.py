from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field
import uuid
from datetime import datetime, timezone


def new_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Beat Charts & Scenes
# ---------------------------------------------------------------------------

BeatType = Literal[
    "hook",
    "development",
    "cliffhanger",
    "climax",
    "resolution",
    "side_quest",
    "downtime",
]

EdgeStyle = Literal["main", "branch", "fail_forward", "secret"]


class SkillCheck(BaseModel):
    id: str = Field(default_factory=lambda: new_id("chk"))
    skill: str = "Perception"
    dv: int = 13
    context: str = ""
    success_text: str = ""
    failure_text: str = ""


class BeatNode(BaseModel):
    id: str = Field(default_factory=lambda: new_id("beat"))
    type: BeatType = "development"
    subtype: str = "Clue"
    title: str = "Untitled Beat"
    summary: str = ""
    duration_minutes: int = 30
    x: float = 120.0
    y: float = 120.0
    read_aloud: str = ""
    gm_notes: str = ""
    fail_forward: str = ""
    clues: List[str] = Field(default_factory=list)
    skill_checks: List[SkillCheck] = Field(default_factory=list)
    linked_npc_ids: List[str] = Field(default_factory=list)
    linked_location_ids: List[str] = Field(default_factory=list)
    linked_net_ids: List[str] = Field(default_factory=list)
    linked_encounter_ids: List[str] = Field(default_factory=list)
    linked_handout_ids: List[str] = Field(default_factory=list)
    linked_clock_ids: List[str] = Field(default_factory=list)
    linked_episode_id: Optional[str] = None  # For Master Campaign Chart linking to an Episode
    tags: List[str] = Field(default_factory=list)


class BeatEdge(BaseModel):
    id: str = Field(default_factory=lambda: new_id("edge"))
    source: str
    target: str
    label: str = ""
    style: EdgeStyle = "main"


class BeatChart(BaseModel):
    nodes: List[BeatNode] = Field(default_factory=list)
    edges: List[BeatEdge] = Field(default_factory=list)
    layout_direction: Literal["LR", "TB"] = "LR"


class Episode(BaseModel):
    id: str = Field(default_factory=lambda: new_id("ep"))
    number: int = 1
    title: str = "Episode 1: The Gig"
    subtitle: str = ""
    episode_type: Literal["gig", "chapter", "sandbox_thread", "interlude"] = "gig"
    status: Literal["draft", "in_progress", "playtested", "final"] = "draft"
    synopsis: str = ""
    gm_prep_notes: str = ""
    opening_read_aloud: str = ""
    pay_tier: Literal["easy", "typical", "dangerous", "custom"] = "typical"
    custom_pay_eb: int = 1000
    beat_chart: BeatChart = Field(default_factory=BeatChart)


# ---------------------------------------------------------------------------
# Locations & Tactical Maps
# ---------------------------------------------------------------------------

class LocationZone(BaseModel):
    id: str = Field(default_factory=lambda: new_id("area"))
    name: str = "Main Floor"
    description: str = ""
    tactical_notes: str = ""  # Cover HP, sightlines, lighting, hazards


class Location(BaseModel):
    id: str = Field(default_factory=lambda: new_id("loc"))
    name: str = "Unnamed Location"
    zone_type: str = "Rebuilding Urban Center"
    district: str = "Watson Development"
    threat_rating: Literal["Executive", "Corporate", "Moderate", "Combat", "Outskirts"] = "Moderate"
    location_role: str = "Mission Site"  # Hub, Meet, Mission Site, Safehouse, Night Market, etc.
    read_aloud: str = ""
    description: str = ""
    security_details: str = ""
    response_time: str = "1d10 rounds (NCPD / Corp Sec)"
    entry_exit_points: str = ""
    areas: List[LocationZone] = Field(default_factory=list)
    linked_net_ids: List[str] = Field(default_factory=list)
    map_image: str = ""  # Relative asset URL
    gm_secrets: str = ""


# ---------------------------------------------------------------------------
# NPCs & Statblocks (Full Corebook + 3-Goon Method)
# ---------------------------------------------------------------------------

class NPCStats(BaseModel):
    INT: int = 5
    REF: int = 6
    DEX: int = 5
    TECH: int = 4
    COOL: int = 5
    WILL: int = 5
    LUCK: int = 0
    MOVE: int = 5
    BODY: int = 5
    EMP: int = 4


class NPCWeapon(BaseModel):
    name: str = "Very Heavy Pistol"
    damage: str = "4d6"
    rof: int = 1
    ammo: str = "8"
    quality: Literal["Poor", "Standard", "Excellent"] = "Standard"
    notes: str = ""


class NPC(BaseModel):
    id: str = Field(default_factory=lambda: new_id("npc"))
    name: str = "Unnamed NPC"
    handle: str = ""
    tier: Literal["Mook", "Lieutenant", "Mini-Boss", "Boss", "Contact / Ally", "Fixer / Client", "Civilian"] = "Mook"
    role: str = "Solo"
    role_rank: int = 0
    faction_id: Optional[str] = None
    faction_name: str = ""
    statblock_mode: Literal["full", "three_goon", "narrative"] = "full"
    # 3-Goon Method fields
    combat_number: int = 10
    # Corebook Stats
    stats: NPCStats = Field(default_factory=NPCStats)
    hp: int = 35
    seriously_wounded: int = 18
    death_save: int = 5
    armor_name: str = "Light Armorjack"
    head_sp: int = 11
    body_sp: int = 11
    weapons: List[NPCWeapon] = Field(default_factory=list)
    skill_bases: str = "Athletics 10, Brawling 10, Evasion 10, Handgun 12, Perception 9, Stealth 8"
    cyberware_gear: str = "Agent, Radio Communicator"
    cyberdeck_programs: str = ""
    # Narrative / Smart Enemies (p. 392)
    appearance: str = ""
    personality: str = ""
    motivation: str = ""
    fears_weaknesses: str = ""
    secrets: str = ""
    tactics: str = ""
    quotes: str = ""
    loot: str = ""
    portrait_image: str = ""


# ---------------------------------------------------------------------------
# Combat Encounters & Random Street Encounter Tables
# ---------------------------------------------------------------------------

class EncounterUnit(BaseModel):
    id: str = Field(default_factory=lambda: new_id("unit"))
    npc_id: Optional[str] = None
    name: str = "Boosterganger"
    tier: Literal["Mook", "Lieutenant", "Mini-Boss", "Boss"] = "Mook"
    quantity: int = 4
    role_in_fight: str = "Frontline"
    notes: str = ""


class Encounter(BaseModel):
    id: str = Field(default_factory=lambda: new_id("enc"))
    name: str = "Alley Ambush"
    location_id: Optional[str] = None
    encounter_type: Literal["Ambush", "Battle", "Skirmish", "Chase / Dogfight", "Boss Fight", "Social / Standoff", "Hazard / Trap"] = "Battle"
    trigger: str = ""
    environment_tactics: str = ""
    reinforcements: str = ""
    retreat_morale: str = ""
    non_combat_resolution: str = ""
    units: List[EncounterUnit] = Field(default_factory=list)


class RandomEncounterEntry(BaseModel):
    id: str = Field(default_factory=lambda: new_id("re"))
    roll_range: str = "1-2"
    title: str = "Patrol"
    time_of_day: Literal["Any", "Daytime", "Evening", "Midnight"] = "Any"
    threat_rating: str = "Moderate"
    description: str = ""
    stat_reference: str = ""


# ---------------------------------------------------------------------------
# NET Architectures
# ---------------------------------------------------------------------------

class NetFloor(BaseModel):
    id: str = Field(default_factory=lambda: new_id("flr"))
    floor_number: int = 1
    branch: str = "Main"  # "Main", "Branch A", "Branch B"
    branch_from_floor: Optional[int] = None
    node_type: Literal["Password", "File", "Control Node", "Black ICE", "Empty"] = "Password"
    label: str = "Password"
    dv: Optional[int] = 8
    black_ice: List[str] = Field(default_factory=list)  # e.g. ["Hellhound", "Killer"]
    details: str = ""  # File contents, password hint, or linked meatspace defense
    defense_type: str = ""  # Automated Turret, Observation Cameras, Laser Grid, etc.


class NetArchitecture(BaseModel):
    id: str = Field(default_factory=lambda: new_id("net"))
    name: str = "Local Security Subnet"
    location_id: Optional[str] = None
    difficulty: Literal["Basic", "Standard", "Uncommon", "Advanced"] = "Standard"
    access_points: str = "Server closet terminal (DV13 Pick Lock) or Guard Desk jack."
    demon: Literal["None", "Imp", "Efreet", "Balron"] = "None"
    demon_triggers: str = ""
    meatspace_notes: str = ""
    floors: List[NetFloor] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Factions & Ticking Clocks
# ---------------------------------------------------------------------------

class FactionRelation(BaseModel):
    target_faction: str = ""
    stance: Literal["Allied", "Trade Partner", "Rival", "Cold War", "Open War", "Subservient"] = "Rival"
    notes: str = ""


class Faction(BaseModel):
    id: str = Field(default_factory=lambda: new_id("fac"))
    name: str = "New Faction"
    faction_type: Literal["Megacorp", "Boostergang", "Nomad Clan", "Fixer Network", "Syndicate", "Law Enforcement", "Cult", "Community / Reclaimers", "Edgerunner Crew"] = "Boostergang"
    turf: str = ""
    leader: str = ""
    resources: str = ""
    goals: str = ""
    crew_attitude: Literal["Allied", "Friendly", "Neutral", "Suspicious", "Hostile", "Kill on Sight"] = "Neutral"
    notes: str = ""
    relations: List[FactionRelation] = Field(default_factory=list)


class CountdownClock(BaseModel):
    id: str = Field(default_factory=lambda: new_id("clk"))
    name: str = "Corporate Retaliation"
    segments: int = 6  # 4, 6, 8, 10
    filled: int = 0
    clock_type: Literal["Threat", "Faction Scheme", "Mission Timer", "Investigation", "Neighborhood"] = "Threat"
    faction_id: Optional[str] = None
    advance_trigger: str = ""
    completion_outcome: str = ""


# ---------------------------------------------------------------------------
# Screamsheets & In-World Player Handouts
# ---------------------------------------------------------------------------

class ScreamsheetArticle(BaseModel):
    id: str = Field(default_factory=lambda: new_id("art"))
    headline: str = "BREAKING STORY IN NIGHT CITY"
    byline: str = "by Jackie McGee"
    body: str = ""
    links: List[str] = Field(default_factory=list)


class ChatMessage(BaseModel):
    sender: str = "Fixer"
    time: str = "23:14"
    text: str = ""
    is_incoming: bool = True


class Handout(BaseModel):
    id: str = Field(default_factory=lambda: new_id("hnd"))
    title: str = "Night City Today Screamsheet"
    handout_type: Literal["screamsheet", "agent_chat", "corp_memo", "datapool_post", "image_prop"] = "screamsheet"
    player_facing: bool = True
    # Screamsheet fields
    masthead: str = "NIGHT CITY TODAY"
    timestamp: str = "3:56 PM"
    active_tab: str = "LOCAL"
    articles: List[ScreamsheetArticle] = Field(default_factory=list)
    sidebar_ad_title: str = ""
    sidebar_ad_body: str = ""
    # Agent Chat fields
    chat_channel: str = "ENCRYPTED ZCHAT // BURNER-09"
    messages: List[ChatMessage] = Field(default_factory=list)
    # Corp Memo / Datapool fields
    doc_classification: str = "CONFIDENTIAL // INTERNAL EYES ONLY"
    doc_from: str = ""
    doc_to: str = ""
    doc_date: str = "2045-08-14"
    doc_subject: str = ""
    doc_body: str = ""
    # Image Prop
    image_url: str = ""
    caption: str = ""
    gm_note: str = ""


# ---------------------------------------------------------------------------
# Rewards, Loot, Lifepath Hooks & Role Spotlights
# ---------------------------------------------------------------------------

class LootItem(BaseModel):
    id: str = Field(default_factory=lambda: new_id("loot"))
    name: str = ""
    category: Literal["Weapon", "Armor", "Cyberware", "Program / Cyberdeck", "Gear", "Contraband", "Data / Intel", "Vehicle"] = "Gear"
    price_category: Literal["Cheap (10eb)", "Everyday (20eb)", "Costly (50eb)", "Premium (100eb)", "Expensive (500eb)", "Very Expensive (1,000eb)", "Luxury (5,000eb)", "Super Luxury (10,000eb+)"] = "Expensive (500eb)"
    location_or_holder: str = ""
    notes: str = ""


class RoleSpotlight(BaseModel):
    role: str
    hook_or_moment: str = ""


class RewardsAndAftermath(BaseModel):
    job_tier: Literal["Easy (500eb)", "Typical (1,000eb)", "Dangerous (2,000eb)", "Custom"] = "Typical (1,000eb)"
    base_payout_per_pc: int = 1000
    advance_eb: int = 0
    bonus_payouts: str = ""
    fixer_cut_notes: str = ""
    loot_items: List[LootItem] = Field(default_factory=list)
    recommended_ip_min: int = 40
    recommended_ip_max: int = 60
    ip_warrior_note: str = ""
    ip_socializer_note: str = ""
    ip_explorer_note: str = ""
    ip_roleplayer_note: str = ""
    reputation_events: str = ""
    consequences_success: str = ""
    consequences_failure: str = ""
    sequel_hooks: str = ""


# ---------------------------------------------------------------------------
# PDF Export Options
# ---------------------------------------------------------------------------

class PdfOptions(BaseModel):
    theme: Literal["official_red", "noir_dark", "print_friendly"] = "official_red"
    page_size: Literal["Letter", "A4"] = "Letter"
    packet_mode: Literal["full_book", "player_handouts", "gm_runbook"] = "full_book"
    two_column_scenes: bool = True
    include_cover: bool = True
    include_toc: bool = True
    include_overview: bool = True
    include_beat_charts: bool = True
    include_scenes: bool = True
    include_locations: bool = True
    include_npcs: bool = True
    include_encounters: bool = True
    include_net_architectures: bool = True
    include_factions_clocks: bool = True
    include_rewards: bool = True
    include_handouts: bool = True
    include_gm_reference_appendix: bool = False
    cover_motif: Literal["skyline", "circuit", "crosshair", "netgrid"] = "skyline"


# ---------------------------------------------------------------------------
# Live Session / Current Game Manager State (Synced with Adventure)
# ---------------------------------------------------------------------------

class ActiveInjury(BaseModel):
    id: str = Field(default_factory=lambda: new_id("inj"))
    location: Literal["Body", "Head"] = "Body"
    roll: int = 7
    name: str = "Foreign Object"
    effect: str = ""
    quick_fix: str = "First Aid / Paramedic DV13"
    treatment: str = ""
    death_save_mod: int = 0
    quick_fixed: bool = False


class CrewMember(BaseModel):
    id: str = Field(default_factory=lambda: new_id("pc"))
    handle: str = "V"
    player_name: str = ""
    role: str = "Solo"
    role_rank: int = 4
    playstyle: Literal["Warrior", "Socializer", "Explorer", "Roleplayer"] = "Warrior"
    ref: int = 7
    body: int = 6
    will: int = 6
    move: int = 6
    emp: int = 6
    luck_max: int = 6
    luck_current: int = 6
    hp_max: int = 40
    hp_current: int = 40
    head_sp_max: int = 11
    head_sp: int = 11
    body_sp_max: int = 11
    body_sp: int = 11
    humanity_max: int = 60
    humanity_current: int = 45
    reputation: int = 1
    eurobucks: int = 500
    session_ip: int = 0
    weapons_summary: str = "Heavy Pistol (3d6, ROF 2), Assault Rifle (5d6)"
    lifepath_note: str = ""
    portrait_image: str = ""
    injuries: List[ActiveInjury] = Field(default_factory=list)


class CombatantWeapon(BaseModel):
    name: str = "Very Heavy Pistol"
    damage: str = "4d6"
    rof: int = 1
    ammo_max: int = 8
    ammo_current: int = 8
    notes: str = ""


class Combatant(BaseModel):
    id: str = Field(default_factory=lambda: new_id("cmb"))
    source_id: Optional[str] = None  # Links to CrewMember.id or NPC.id
    name: str = "Combatant"
    side: Literal["pc", "enemy", "ally", "neutral"] = "enemy"
    tier: str = "Mook"
    initiative: int = 10
    ref: int = 6
    body: int = 5
    move: int = 5
    combat_number: int = 10
    hp_max: int = 30
    hp_current: int = 30
    head_sp_max: int = 7
    head_sp: int = 7
    body_sp_max: int = 7
    body_sp: int = 7
    death_save_penalty: int = 0
    is_dead: bool = False
    statuses: List[str] = Field(default_factory=list)
    injuries: List[ActiveInjury] = Field(default_factory=list)
    weapons: List[CombatantWeapon] = Field(default_factory=list)
    portrait_image: str = ""
    notes: str = ""


class CoverOrVehicle(BaseModel):
    id: str = Field(default_factory=lambda: new_id("cov"))
    name: str = "Concrete Barricade"
    kind: Literal["Cover", "Vehicle", "Defense"] = "Cover"
    hp_max: int = 25
    hp_current: int = 25
    move: int = 0
    notes: str = ""


class ActiveIceInstance(BaseModel):
    id: str = Field(default_factory=lambda: new_id("ice"))
    floor_id: str = ""
    floor_number: int = 1
    branch: str = "Main"
    name: str = "Hellhound"
    rez_max: int = 20
    rez_current: int = 20
    status: Literal["Waiting", "Active / Chasing", "Slid Away", "Derezzed"] = "Waiting"


class LiveNetRun(BaseModel):
    active: bool = False
    net_id: Optional[str] = None
    netrunner_name: str = "Netrunner"
    interface_rank: int = 4
    net_actions_max: int = 3
    net_actions_left: int = 3
    current_floor: int = 1
    current_branch: str = "Main"
    demon_rez_max: int = 0
    demon_rez_current: int = 0
    demon_actions_left: int = 0
    cracked_floor_ids: List[str] = Field(default_factory=list)
    controlled_floor_ids: List[str] = Field(default_factory=list)
    copied_floor_ids: List[str] = Field(default_factory=list)
    virus_planted: str = ""
    ice_instances: List[ActiveIceInstance] = Field(default_factory=list)


class SessionLogEntry(BaseModel):
    id: str = Field(default_factory=lambda: new_id("log"))
    time: str = ""
    category: Literal["story", "combat", "roll", "net", "clock", "loot", "note"] = "note"
    text: str = ""


class SessionLootEntry(BaseModel):
    id: str = Field(default_factory=lambda: new_id("sloot"))
    item: str = ""
    holder: str = "Crew Pool"
    value_eb: int = 0
    notes: str = ""


class LiveSessionState(BaseModel):
    session_number: int = 1
    session_title: str = "Session 1"
    in_game_time: str = "2045-10-19 // 23:15 (Night)"
    weather: str = "Red-Tinted Acid Drizzle"
    elapsed_seconds: int = 0
    active_episode_id: Optional[str] = None
    active_beat_id: Optional[str] = None
    active_location_id: Optional[str] = None
    completed_beat_ids: List[str] = Field(default_factory=list)
    skipped_beat_ids: List[str] = Field(default_factory=list)
    discovered_clues: List[str] = Field(default_factory=list)  # "beatId::clueIndex"
    given_handout_ids: List[str] = Field(default_factory=list)
    response_countdown: int = 0  # NCPD / Corp-Sec arrival countdown rounds
    combat_round: int = 1
    turn_index: int = 0
    crew: List[CrewMember] = Field(default_factory=list)
    combatants: List[Combatant] = Field(default_factory=list)
    cover_objects: List[CoverOrVehicle] = Field(default_factory=list)
    net_run: LiveNetRun = Field(default_factory=LiveNetRun)
    session_loot: List[SessionLootEntry] = Field(default_factory=list)
    session_log: List[SessionLogEntry] = Field(default_factory=list)
    gm_scratchpad: str = ""


# ---------------------------------------------------------------------------
# Top-Level Adventure / Campaign Document
# ---------------------------------------------------------------------------

AdventureFormat = Literal[
    "oneshot_screamsheet",
    "multi_session_gig",
    "mini_campaign",
    "full_campaign",
    "sandbox_district",
]


class AdventureProject(BaseModel):
    id: str = Field(default_factory=lambda: new_id("adv"))
    title: str = "Untitled Cyberpunk RED Adventure"
    subtitle: str = "A Cyberpunk RED Scenario in the Time of the Red"
    author: str = "Gamemaster"
    version: str = "v1.0"
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)

    adventure_format: AdventureFormat = "oneshot_screamsheet"
    genre_tags: List[str] = Field(default_factory=lambda: ["Caper / Heist", "Street Level"])
    team_archetype: str = "Mercenaries"
    party_size: int = 4
    recommended_rank: str = "Starting Edgerunners (Role Rank 4)"
    primary_zone: str = "Rebuilding Urban Center"
    primary_district: str = "Watson Development"
    year_setting: str = "Night City, 2045 (Time of the Red)"
    content_warnings: str = "Cyberpunk violence, corporate exploitation, body horror."

    cover_image: str = ""
    tagline: str = ""
    player_pitch: str = ""
    rest_of_the_story: str = ""  # GM-only secret truth behind the job!
    hub_and_campaign_frame: str = ""  # Essential for campaigns & sandboxes
    lifepath_hooks: str = ""
    role_spotlights: List[RoleSpotlight] = Field(default_factory=list)
    atmosphere_mood: str = ""  # Weather, soundtrack, smells, neon palette

    # Campaign-level Master Beat Chart (for Multi-Gig / Campaign / Sandbox linking episodes)
    campaign_beat_chart: BeatChart = Field(default_factory=BeatChart)

    # Episodes / Gigs (1 for One-Shot, many for Mini-Campaign / Campaign / Sandbox)
    episodes: List[Episode] = Field(default_factory=list)

    # Worldbuilding & Mechanical Libraries
    locations: List[Location] = Field(default_factory=list)
    npcs: List[NPC] = Field(default_factory=list)
    encounters: List[Encounter] = Field(default_factory=list)
    random_encounters: List[RandomEncounterEntry] = Field(default_factory=list)
    net_architectures: List[NetArchitecture] = Field(default_factory=list)
    factions: List[Faction] = Field(default_factory=list)
    clocks: List[CountdownClock] = Field(default_factory=list)
    handouts: List[Handout] = Field(default_factory=list)
    rewards: RewardsAndAftermath = Field(default_factory=RewardsAndAftermath)
    pdf_options: PdfOptions = Field(default_factory=PdfOptions)
    live_session: LiveSessionState = Field(default_factory=LiveSessionState)
    custom_notes: str = ""
