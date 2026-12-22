"""
Cyberpunk RED Core Rulebook (v1.22) Reference Database & Generators.
All tables, stats, Beat subtypes, Black ICE, Demons, Defenses, Mooks, Night City Zones,
Gangs, DVs, and Payouts faithfully derived from the Cyberpunk RED Core Rulebook.
"""

from __future__ import annotations
import random
from typing import Any, Dict, List

# ---------------------------------------------------------------------------
# Official Beat Chart Subtypes (Corebook p. 397-407)
# ---------------------------------------------------------------------------

BEAT_TYPES_META: Dict[str, Dict[str, Any]] = {
    "hook": {
        "label": "Hook",
        "color": "#F59E0B",
        "bg": "#2B2008",
        "rule": "Starts the adventure (occurs once). Pulls the Edgerunners straight into action or intrigue.",
        "subtypes": [
            {"name": "Coronet Blue", "desc": "Edgerunners wake up in a dangerous situation with missing memory while everyone assumes they know the score."},
            {"name": "Crisis", "desc": "An ongoing city-wide or block-wide disaster immediately engulfs the Crew (corp war, gang riot, quake, plague)."},
            {"name": "Discovery", "desc": "The Crew uncovers a lost piece of pre-War tech, encrypted chip, or dangerous datafile tied to the main plot."},
            {"name": "False Accusation", "desc": "Framed for a crime they didn't commit; limited options: fight impossible odds or flee and clear their names."},
            {"name": "Kidnapped", "desc": "The Crew or someone they value is snatched by a mysterious, superior force."},
            {"name": "Looming Threat", "desc": "Ominous portents before the storm breaks—gangs massing, Corps mobilizing, strange deaths."},
            {"name": "Murder", "desc": "A friend, ally, or innocent is murdered near the Crew; the killer escapes to drive the investigation."},
            {"name": "Play a Cliffhanger", "desc": "In media res! Open with a furious Ambush, Confrontation, or Fist Fight to launch the Crew straight into trouble."},
            {"name": "Play a Development", "desc": "Mystery/noir opening via Secret Meeting, Mistaken Identity, Romance, or Treachery (e.g., Fixer briefing)."},
            {"name": "Revelation", "desc": "A hidden truth changes everything—secret past, inheritance, or an unpurgeable virus in their cyberware."},
            {"name": "Fixer Contract / Screamsheet", "desc": "Classic Night City opening: a Fixer calls with an urgent gig or a Screamsheet headline drops a lucrative lead."},
        ],
    },
    "development": {
        "label": "Development",
        "color": "#06B6D4",
        "bg": "#08242C",
        "rule": "Non-action narrative beat (clues, investigation, roleplay, twists). Alternate with Cliffhangers!",
        "subtypes": [
            {"name": "Advantage Revealed", "desc": "Crew uncovers a tool, weapon, cyberware, or crucial technique that helps against the antagonist."},
            {"name": "Alliance", "desc": "Gaining outside manpower or support—powerful enough to help, not enough to solve the fight alone."},
            {"name": "Back from the Dead", "desc": "An old foe supposedly flatlined returns with a plausible survival story."},
            {"name": "Betrayal", "desc": "A trusted ally, Fixer, or lover sells out the Crew. Always give a chance to catch or avenge them."},
            {"name": "Clue", "desc": "An ambiguous partial revelation—one piece of the puzzle without exposing the whole conspiracy."},
            {"name": "Foreshadowing", "desc": "Hazy, ominous hint of future danger (not immediately preceding the event)."},
            {"name": "Framed!", "desc": "Authorities receive convincing forged evidence pinning a crime on the Crew."},
            {"name": "Gain Mastery", "desc": "Compressed training montage, tech fabrication, or intel study to gain the edge needed."},
            {"name": "Hazardous Quest", "desc": "Arduous trek through the Hot Zone, flooded subways, or Badlands with environmental peril."},
            {"name": "Hesitation", "desc": "Opposition pauses hostilities to offer a temporary truce or shady deal (likely a future double-cross)."},
            {"name": "Lie Revealed", "desc": "Something previously believed turns out to be false—without necessarily revealing the full truth yet."},
            {"name": "Mistaken Identity", "desc": "An Edgerunner is mistaken for (or poses as) a VIP, celebrity, or infamous legend."},
            {"name": "Monologue", "desc": "Antagonist gloats about the Master Plan while holding leverage or having the Crew cornered."},
            {"name": "Not What It Seems", "desc": "A prior scene recontextualizes—an enemy was a double agent, or a curse was actually help."},
            {"name": "Obsession", "desc": "An NPC shadows a PC out of love, hate, or morbid curiosity without attacking directly."},
            {"name": "Personal Stake", "desc": "Raises the ante personally—poisoned PC needing antidote, kidnapped loved one, Lifepath nemesis."},
            {"name": "Puzzle", "desc": "A riddle, cipher, or technical lock that must be solved using clues present in this or earlier scenes."},
            {"name": "Rescuers!", "desc": "Crew must extract someone from captivity or imminent death."},
            {"name": "Retreat", "desc": "After a Cliffhanger, foes abruptly disengage using delaying tactics (smoke, collapsed stairs, traffic)."},
            {"name": "Revealed Weakness", "desc": "Clear, actionable flaw in the antagonist's armor, FBC power core, NET, or operation."},
            {"name": "Revelation", "desc": "The full truth of what's really going on snaps into focus."},
            {"name": "Romance", "desc": "A passionate entanglement—complete with rivals, Corp secrets, or lethal complications."},
            {"name": "Sabotage!", "desc": "Crew's gear, cyberware, or vehicle is tampered with (give a chance to detect/repair)."},
            {"name": "Second Chance", "desc": "A lifeline after a major setback—use sparingly to rescue a collapsing plan."},
            {"name": "Secret Meeting", "desc": "Clandestine rendezvous to gain intel or allies—half the drama is getting there safely."},
            {"name": "Strange Bedfellows", "desc": "A compelling shared threat forces temporary alliance with an enemy."},
            {"name": "Turnabout!", "desc": "An enemy lieutenant flips sides to aid the Crew for their own motives."},
            {"name": "Vengeance!", "desc": "An opponent singles out one specific PC with reckless tunnel vision."},
            {"name": "Warning", "desc": "Explicit warning (via NET voice, dead drop, or ally) naming an imminent specific threat."},
            {"name": "Legwork & Recon", "desc": "Staking out the target, bribing informants, running Night Market errands, or mapping patrol routes."},
        ],
    },
    "cliffhanger": {
        "label": "Cliffhanger",
        "color": "#E61E2A",
        "bg": "#2E090E",
        "rule": "Active peril or contest whose outcome is in doubt! Alternate with Developments; escalate lethality.",
        "subtypes": [
            {"name": "Ambush", "desc": "One side gets a surprise opening strike; Perception vs Stealth check to spot before shots fly."},
            {"name": "Battle", "desc": "Full open firefight. Escalate across the gig: Mooks (1:1) -> Lieutenants (1:2) -> Mini-Boss (1:3)."},
            {"name": "Chase", "desc": "Hot foot or vehicle pursuit of a fleeing target (great right after Kidnapping or Revelation)."},
            {"name": "Confrontation", "desc": "High-tension verbal standoff under threat of overwhelming force—threats, Facedowns, intimidation."},
            {"name": "Contest", "desc": "Ritualized competition of skill, wits, or strength resolved fairly by dice & roleplay."},
            {"name": "Dogfight", "desc": "Vehicular combat—bikes, nomad rigs, AV-4s, or boats trading fire at speed."},
            {"name": "Duel", "desc": "One-on-one ritualized fight with matched weapons (e.g., Combat Pit or honor challenge)."},
            {"name": "Fist Fight", "desc": "Weaponless brawling/martial arts clash, often under local bar or street rules."},
            {"name": "Monster", "desc": "Non-intelligent lethal threat—security drones, automated turrets, rogue combat bots, bioweapons."},
            {"name": "Obstacles", "desc": "Lethal or non-lethal traps/hazards (electrified floor, collapsing ruin, gas elevator, ticking bomb)."},
            {"name": "Pursuit", "desc": "The Crew is the quarry, hunted by vastly superior forces—escape is the only smart move."},
            {"name": "Race", "desc": "Beat a rival crew or faction to a crucial person, data cache, or extraction point."},
            {"name": "Skirmish!", "desc": "Short sharp clash where foes escape via smoke/tricks if losing, or capture/wound PCs if winning."},
            {"name": "NET Run Under Fire", "desc": "Split-screen tension: Netrunner battles Black ICE/Demon while Meatspace crew holds the doorway."},
        ],
    },
    "climax": {
        "label": "Climax",
        "color": "#F43F5E",
        "bg": "#360A18",
        "rule": "The apex finale (occurs once near the end). Only Resolution can follow.",
        "subtypes": [
            {"name": "Final Battle", "desc": "All-out showdown against the Antagonist, Lieutenants, Drones, and traps on grand scale."},
            {"name": "Final Revelation", "desc": "Noir unmasking—exposing the conspiracy, murderer, or corrupt Exec in front of witnesses/Media."},
            {"name": "Final Act", "desc": "Heist/stealth execution peak—cracking the vault, planting the Virus, or pulling off the grand con."},
        ],
    },
    "resolution": {
        "label": "Resolution",
        "color": "#10B981",
        "bg": "#06261C",
        "rule": "The tag line / aftermath (occurs once at the end). Pays out eddies/IP and seeds the next hook.",
        "subtypes": [
            {"name": "Happy Ending", "desc": "Job done, Fixer pays up, everyone walks away alive. Rare gold in Night City."},
            {"name": "Pyrrhic Victory", "desc": "The Crew succeeded, but at brutal cost—lost safehouse, dead ally, permanent scars."},
            {"name": "Antagonist Killed", "desc": "Target flatlined; hand out IP and watch who moves into the power vacuum."},
            {"name": "Antagonist Toppled", "desc": "Foe survives but stripped of power (prison, exile, disgrace)—can return in a new form."},
            {"name": "Antagonist Escapes", "desc": "Slippery escape or bodysculpted double—sets up a recurring campaign nemesis."},
            {"name": "Greater Threat", "desc": "The defeated foe was just a pawn; a much bigger Corp or Syndicate steps out of the shadows."},
            {"name": "Ending Cliffhanger", "desc": "Just as they pop the Smash, a new shock hits—perfect bridge to the next Episode."},
            {"name": "Edgerunners Captured", "desc": "Defeat without TPK—locked in a Corp blacksite, setting up a daring escape arc."},
            {"name": "Edgerunners Escape", "desc": "Third-party chaos or emergency AV extracts battered PCs to fight another day."},
        ],
    },
    "side_quest": {
        "label": "Side Quest",
        "color": "#A855F7",
        "bg": "#210E36",
        "rule": "Optional branch tied to a PC's Lifepath, Role Ability, or Sandbox thread.",
        "subtypes": [
            {"name": "Lifepath Detour", "desc": "An enemy, ex-lover, or family debt intersects the mission."},
            {"name": "Role Spotlight", "desc": "Custom opportunity for Fixer Night Market, Media scoop, Tech jury-rig, or Nomad convoy."},
            {"name": "Optional Score", "desc": "Side vault, bounty, or blackmail file offering extra eddies at extra risk."},
        ],
    },
    "downtime": {
        "label": "Downtime / Hub",
        "color": "#64748B",
        "bg": "#161B26",
        "rule": "Between-gig campaign beat: Healing, Therapy, Hustles, Night Markets, and Faction Clock ticks.",
        "subtypes": [
            {"name": "Hustle & Rent Due", "desc": "7-day downtime: roll Role Hustles, pay housing/lifestyle, heal Critical Injuries."},
            {"name": "Night Market & Upgrades", "desc": "Fixer secures Expensive+ gear, Tech fabricates/upgrades, Ripperdoc installs chrome."},
            {"name": "Faction Clock Interlude", "desc": "Advance off-screen Faction Clocks and drop new Screamsheets for the Crew to choose their next Gig."},
        ],
    },
}

# ---------------------------------------------------------------------------
# Official Corebook Mooks, Lieutenants, Mini-Bosses & Bosses (p. 412-416)
# ---------------------------------------------------------------------------

NPC_PRESETS: List[Dict[str, Any]] = [
    {
        "preset_id": "bodyguard",
        "name": "Bodyguard",
        "tier": "Mook",
        "role": "Solo",
        "role_rank": 0,
        "combat_number": 10,
        "stats": {"INT": 3, "REF": 6, "DEX": 5, "TECH": 2, "COOL": 4, "WILL": 4, "LUCK": 0, "MOVE": 4, "BODY": 6, "EMP": 3},
        "hp": 35, "seriously_wounded": 18, "death_save": 6,
        "armor_name": "Kevlar", "head_sp": 7, "body_sp": 7,
        "weapons": [
            {"name": "Poor Quality Shotgun", "damage": "5d6", "rof": 1, "ammo": "4", "quality": "Poor", "notes": "Jams on crit fail"},
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Athletics 9, Brawling 11, Concentration 6, Conversation 5, Drive Land Vehicle 10, Education 5, Endurance 9, Evasion 7, First Aid 4, Handgun 10, Human Perception 5, Interrogation 6, Perception 9, Persuasion 6, Resist Torture/Drugs 8, Shoulder Arms 10, Stealth 7",
        "cyberware_gear": "Slug Ammo x25, Very Heavy Pistol Ammo x25, Radio Communicator",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "boosterganger",
        "name": "Boosterganger",
        "tier": "Mook",
        "role": "Ganger",
        "role_rank": 0,
        "combat_number": 10,
        "stats": {"INT": 2, "REF": 6, "DEX": 5, "TECH": 2, "COOL": 4, "WILL": 2, "LUCK": 0, "MOVE": 4, "BODY": 4, "EMP": 3},
        "hp": 20, "seriously_wounded": 10, "death_save": 4,
        "armor_name": "Leather", "head_sp": 4, "body_sp": 4,
        "weapons": [
            {"name": "Poor Quality Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Poor", "notes": ""},
            {"name": "Rippers", "damage": "2d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": "Medium Melee Cyberweapon, halves SP"},
        ],
        "skill_bases": "Athletics 9, Brawling 9, Conceal/Reveal Object 4, Concentration 4, Conversation 5, Drive Land Vehicle 10, Endurance 6, Evasion 7, First Aid 4, Handgun 12, Human Perception 5, Interrogation 6, Melee Weapon 11, Perception 6, Persuasion 6, Resist Torture/Drugs 4, Stealth 7",
        "cyberware_gear": "VH Pistol Ammo x30, Disposable Cellphone, Rippers, Techhair",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "road_ganger",
        "name": "Road Ganger",
        "tier": "Mook",
        "role": "Nomad",
        "role_rank": 0,
        "combat_number": 10,
        "stats": {"INT": 4, "REF": 6, "DEX": 4, "TECH": 4, "COOL": 3, "WILL": 3, "LUCK": 0, "MOVE": 3, "BODY": 3, "EMP": 3},
        "hp": 25, "seriously_wounded": 13, "death_save": 3,
        "armor_name": "Leather", "head_sp": 4, "body_sp": 4,
        "weapons": [
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Crossbow", "damage": "4d6", "rof": 1, "ammo": "1", "quality": "Standard", "notes": "Silent"},
            {"name": "Light Melee Weapon", "damage": "1d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": "Halves SP"},
        ],
        "skill_bases": "Archery 10, Athletics 10, Brawling 6, Concentration 5, Conversation 6, Drive Land Vehicle 12, Endurance 5, Evasion 6, First Aid 6, Handgun 10, Land Vehicle Tech 10, Melee Weapon 8, Perception 6, Persuasion 5, Stealth 8, Tracking 8, Wilderness Survival 8",
        "cyberware_gear": "VH Pistol Ammo x20, Arrow Ammo x20, Rope, Flashlight, Neural Link (Interface Plugs)",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "security_operative",
        "name": "Security Operative",
        "tier": "Mook",
        "role": "Security",
        "role_rank": 0,
        "combat_number": 10,
        "stats": {"INT": 3, "REF": 7, "DEX": 4, "TECH": 2, "COOL": 2, "WILL": 3, "LUCK": 0, "MOVE": 3, "BODY": 5, "EMP": 3},
        "hp": 30, "seriously_wounded": 15, "death_save": 5,
        "armor_name": "Kevlar", "head_sp": 7, "body_sp": 7,
        "weapons": [
            {"name": "Poor Quality Assault Rifle", "damage": "5d6", "rof": 1, "ammo": "25", "quality": "Poor", "notes": "Autofire (4)"},
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Medium Melee Weapon (Baton)", "damage": "2d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Athletics 8, Autofire 10, Brawling 6, Concentration 7, Conversation 5, Evasion 6, First Aid 4, Handgun 10, Interrogation 6, Melee Weapon 6, Perception 5, Persuasion 4, Resist Torture/Drugs 5, Shoulder Arms 10, Stealth 6",
        "cyberware_gear": "Rifle Ammo x40, VH Pistol Ammo x20, Radio Communicator",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "netrunner_lt",
        "name": "Netrunner",
        "tier": "Lieutenant",
        "role": "Netrunner",
        "role_rank": 4,
        "combat_number": 11,
        "stats": {"INT": 7, "REF": 5, "DEX": 4, "TECH": 7, "COOL": 4, "WILL": 5, "LUCK": 0, "MOVE": 5, "BODY": 3, "EMP": 4},
        "hp": 30, "seriously_wounded": 15, "death_save": 3,
        "armor_name": "Bodyweight Suit", "head_sp": 11, "body_sp": 11,
        "weapons": [
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Interface 4, Athletics 9, Basic Tech 13, Brawling 6, Conceal/Reveal Object 11, Concentration 9, Conversation 6, Cryptography 11, Deduction 11, Education 11, Electronics/Security Tech 11, Evasion 6, First Aid 9, Forgery 13, Handgun 10, Library Search 9, Perception 11, Pick Lock 11, Resist Torture/Drugs 7, Stealth 8",
        "cyberware_gear": "VH Pistol Ammo x50, Flashlight, Virtuality Goggles, Neural Link (Interface Plugs)",
        "cyberdeck_programs": "Banhammer, DeckKRASH, Eraser, Hellbolt, Shield, Sword, Worm",
    },
    {
        "preset_id": "reclaimer_chief",
        "name": "Reclaimer Chief",
        "tier": "Lieutenant",
        "role": "Nomad / Tech",
        "role_rank": 0,
        "combat_number": 11,
        "stats": {"INT": 3, "REF": 6, "DEX": 6, "TECH": 5, "COOL": 4, "WILL": 5, "LUCK": 0, "MOVE": 4, "BODY": 6, "EMP": 4},
        "hp": 40, "seriously_wounded": 20, "death_save": 6,
        "armor_name": "Light Armorjack", "head_sp": 11, "body_sp": 11,
        "weapons": [
            {"name": "Shotgun", "damage": "5d6", "rof": 1, "ammo": "4", "quality": "Standard", "notes": ""},
            {"name": "Heavy Pistol", "damage": "3d6", "rof": 2, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Heavy Melee Weapon", "damage": "3d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Athletics 12, Basic Tech 9, Brawling 8, Concentration 7, Deduction 7, Drive Land Vehicle 10, Electronics/Security Tech 9, Endurance 11, Evasion 8, First Aid 7, Handgun 10, Land Vehicle Tech 7, Melee Weapon 10, Paramedic 7, Perception 8, Pick Lock 7, Resist Torture/Drugs 10, Shoulder Arms 10, Stealth 10, Weaponstech 9, Wilderness Survival 7",
        "cyberware_gear": "Slug Ammo x25, H Pistol Ammo x25, Agent, Grapple Gun, Radio Communicator, Nasal Filters, Neural Link (Chipware Socket, Tactile Boost)",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "security_officer",
        "name": "Security Officer",
        "tier": "Lieutenant",
        "role": "Lawman / Solo",
        "role_rank": 0,
        "combat_number": 12,
        "stats": {"INT": 4, "REF": 8, "DEX": 6, "TECH": 4, "COOL": 6, "WILL": 5, "LUCK": 0, "MOVE": 6, "BODY": 7, "EMP": 4},
        "hp": 40, "seriously_wounded": 20, "death_save": 7,
        "armor_name": "Medium Armorjack (-2 REF/DEX/MOVE)", "head_sp": 13, "body_sp": 13,
        "weapons": [
            {"name": "Assault Rifle", "damage": "5d6", "rof": 1, "ammo": "25", "quality": "Standard", "notes": "Autofire (4)"},
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Medium Melee Weapon", "damage": "2d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Athletics 10(8), Autofire 12(10), Brawling 10(8), Concentration 7, Drive Land Vehicle 12(10), Evasion 10(8), Handgun 10(8), Interrogation 8, Melee Weapon 10(8), Perception 6, Persuasion 8, Resist Torture/Drugs 10, Shoulder Arms 10(8), Stealth 6(4), Tactics 8",
        "cyberware_gear": "Rifle Ammo x50, VH Pistol Ammo x30, Bulletproof Shield (10 HP), Binoculars, Handcuffs x2, Radio Communicator, Neural Link (Kerenzikov Speedware +2 Init)",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "outrider",
        "name": "Outrider",
        "tier": "Mini-Boss",
        "role": "Nomad",
        "role_rank": 4,
        "combat_number": 14,
        "stats": {"INT": 6, "REF": 8, "DEX": 8, "TECH": 3, "COOL": 5, "WILL": 6, "LUCK": 0, "MOVE": 6, "BODY": 6, "EMP": 6},
        "hp": 40, "seriously_wounded": 20, "death_save": 6,
        "armor_name": "Light Armorjack", "head_sp": 11, "body_sp": 11,
        "weapons": [
            {"name": "Assault Rifle", "damage": "5d6", "rof": 1, "ammo": "25", "quality": "Standard", "notes": ""},
            {"name": "Very Heavy Pistol", "damage": "4d6", "rof": 1, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Light Melee Weapon", "damage": "1d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Moto Family 4, Athletics 14, Autofire 12, Brawling 14, Concentration 10, Criminology 10, Drive Land Vehicle 14, Endurance 10, Evasion 14, Handgun 14, Local Expert (Badlands) 10, Melee Weapons 12, Perception 14, Resist Torture/Drugs 12, Shoulder Arms 14, Stealth 12, Streetwise 9, Tracking 10",
        "cyberware_gear": "Rifle Ammo x60, VH Pistol Ammo x40, Handcuffs x2, Homing Tracers, Radio Communicator, Cyberaudio Suite (Amplified Hearing), Cybereye (Targeting Scope, TeleOptics), Neural Link (Interface Plugs)",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "pyro",
        "name": "Pyro",
        "tier": "Mini-Boss",
        "role": "Solo",
        "role_rank": 4,
        "combat_number": 14,
        "stats": {"INT": 5, "REF": 8, "DEX": 6, "TECH": 7, "COOL": 4, "WILL": 4, "LUCK": 0, "MOVE": 6, "BODY": 5, "EMP": 3},
        "hp": 35, "seriously_wounded": 18, "death_save": 5,
        "armor_name": "Light Armorjack", "head_sp": 11, "body_sp": 11,
        "weapons": [
            {"name": "Flamethrower", "damage": "3d6", "rof": 1, "ammo": "4", "quality": "Standard", "notes": "Deadly On Fire (4 HP/turn)"},
            {"name": "Heavy Pistol", "damage": "3d6", "rof": 2, "ammo": "8", "quality": "Standard", "notes": ""},
            {"name": "Heavy Melee Weapon (Fire Axe)", "damage": "3d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": ""},
        ],
        "skill_bases": "Combat Awareness 4, Athletics 11, Basic Tech 12, Brawling 10, Concentration 8, Demolitions 13, Drive Land Vehicle 10, Evasion 13, First Aid 9, Handgun 14, Heavy Weapons 14, Interrogation 10, Melee Weapon 13, Perception 12, Resist Torture/Drugs 14, Science (Chemistry) 10, Stealth 10, Streetwise 8, Tactics 8",
        "cyberware_gear": "Flamethrower Ammo x8, VH Pistol Ammo x50, Incendiary Grenade x1, Flashbang Grenade x1, Cyberaudio Suite (Level Dampeners), Cybereye x2 (Anti-Dazzle x2), Nasal Filters",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "cyberpsycho",
        "name": "Cyberpsycho",
        "tier": "Boss",
        "role": "Solo",
        "role_rank": 6,
        "combat_number": 16,
        "stats": {"INT": 5, "REF": 8, "DEX": 8, "TECH": 5, "COOL": 4, "WILL": 7, "LUCK": 0, "MOVE": 8, "BODY": 10, "EMP": 0},
        "hp": 55, "seriously_wounded": 28, "death_save": 10,
        "armor_name": "Subdermal Armor", "head_sp": 11, "body_sp": 11,
        "weapons": [
            {"name": "Popup Grenade Launcher", "damage": "6d6", "rof": 1, "ammo": "2", "quality": "Standard", "notes": "Armor Piercing"},
            {"name": "Cybersnake", "damage": "4d6", "rof": 1, "ammo": "-", "quality": "Standard", "notes": "Very Heavy Melee"},
            {"name": "Popup Heavy SMG", "damage": "3d6", "rof": 1, "ammo": "40", "quality": "Standard", "notes": "Autofire (3)"},
            {"name": "Wolvers", "damage": "3d6", "rof": 2, "ammo": "-", "quality": "Standard", "notes": "Heavy Melee"},
        ],
        "skill_bases": "Athletics 16, Autofire 14, Basic Tech 11, Brawling 15, Concentration 6, Endurance 10, Evasion 13, Handgun 12, Heavy Weapons 14, Interrogation 13, Melee Weapon 17, Perception 9, Resist Torture/Drugs 15, Stealth 10, Tracking 10",
        "cyberware_gear": "Armor Piercing Grenade x2, Heavy Pistol Ammo x100, Cyberarm x2 (Popup Grenade Launcher x2, Popup Heavy SMG, Wolvers), Cyberleg x2 (Jump Boosters x2), Cybersnake, Grafted Muscle & Bone Lace, Neural Link (Chipware Socket, Pain Editor - ignores Seriously Wounded!), Subdermal Armor",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "fixer_contact",
        "name": "Street Fixer",
        "tier": "Fixer / Client",
        "role": "Fixer",
        "role_rank": 5,
        "combat_number": 9,
        "stats": {"INT": 7, "REF": 5, "DEX": 5, "TECH": 4, "COOL": 8, "WILL": 6, "LUCK": 0, "MOVE": 5, "BODY": 4, "EMP": 7},
        "hp": 35, "seriously_wounded": 18, "death_save": 4,
        "armor_name": "Kevlar Suit", "head_sp": 0, "body_sp": 7,
        "weapons": [
            {"name": "Concealed Medium Pistol", "damage": "2d6", "rof": 2, "ammo": "12", "quality": "Excellent", "notes": "+1 Attack"},
        ],
        "skill_bases": "Operator 5, Bribery 14, Business 13, Conversation 14, Human Perception 14, Local Expert 14, Perception 12, Persuasion 15, Streetwise 15, Trading 15, Handgun 9",
        "cyberware_gear": "Internal Agent, Cyberaudio Suite (Voice Stress Analyzer), Cryptographic Chip",
        "cyberdeck_programs": "",
    },
    {
        "preset_id": "corp_exec",
        "name": "Corporate Executive",
        "tier": "Fixer / Client",
        "role": "Exec",
        "role_rank": 5,
        "combat_number": 8,
        "stats": {"INT": 7, "REF": 4, "DEX": 5, "TECH": 4, "COOL": 8, "WILL": 6, "LUCK": 0, "MOVE": 5, "BODY": 4, "EMP": 6},
        "hp": 35, "seriously_wounded": 18, "death_save": 4,
        "armor_name": "Kevlar Businesswear", "head_sp": 0, "body_sp": 7,
        "weapons": [
            {"name": "Medium Pistol", "damage": "2d6", "rof": 2, "ammo": "12", "quality": "Standard", "notes": "Rarely fires first; calls Trauma Team"},
        ],
        "skill_bases": "Teamwork 5, Accounting 13, Bribery 13, Bureaucracy 14, Business 14, Conversation 12, Education 13, Human Perception 12, Persuasion 14, Handgun 8",
        "cyberware_gear": "Trauma Team Executive Card, Internal Agent, Biomonitor, Encrypted Datashard",
        "cyberdeck_programs": "",
    },
]

# ---------------------------------------------------------------------------
# Black ICE, Demons & Defenses (Corebook p. 206-218)
# ---------------------------------------------------------------------------

BLACK_ICE_CATALOG: Dict[str, Dict[str, Any]] = {
    "Asp": {"class": "Anti-Personnel", "per": 4, "spd": 6, "atk": 2, "def": 2, "rez": 15, "cost": 100, "effect": "Destroys 1 installed Program on Cyberdeck at random.", "icon": "Golden Egyptian cobra spitting neon green light."},
    "Giant": {"class": "Anti-Personnel", "per": 2, "spd": 2, "atk": 8, "def": 4, "rez": 25, "cost": 1000, "effect": "3d6 brain damage + forcible unsafe Jack Out (triggers all other encountered Black ICE).", "icon": "Massive pair of feet towering above Netrunner."},
    "Hellhound": {"class": "Anti-Personnel", "per": 6, "spd": 6, "atk": 6, "def": 2, "rez": 20, "cost": 500, "effect": "2d6 brain damage + Cyberdeck/clothing catches fire (2 HP/turn unless insulated).", "icon": "Huge black metal wolf wreathed in white-eyed fire."},
    "Kraken": {"class": "Anti-Personnel", "per": 6, "spd": 2, "atk": 8, "def": 4, "rez": 30, "cost": 1000, "effect": "3d6 brain damage; cannot descend deeper or safely Jack Out until end of next Turn.", "icon": "Thrashing orange tentacles dripping sticky red goop."},
    "Liche": {"class": "Anti-Personnel", "per": 8, "spd": 2, "atk": 6, "def": 2, "rez": 25, "cost": 500, "effect": "Lowers INT, REF, and DEX each by 1d6 for 1 hour (min 1).", "icon": "Metallic skeleton in black robes with sparking rings."},
    "Raven": {"class": "Anti-Personnel", "per": 6, "spd": 4, "atk": 4, "def": 2, "rez": 15, "cost": 50, "effect": "Derezzes 1 random Defender Program + 1d6 brain damage.", "icon": "Armored raven wielding a glowing white lance."},
    "Scorpion": {"class": "Anti-Personnel", "per": 2, "spd": 6, "atk": 2, "def": 2, "rez": 15, "cost": 100, "effect": "Lowers MOVE by 1d6 for 1 hour (min 1).", "icon": "Tiny black scorpion hissing loudly when Netrunner speaks."},
    "Skunk": {"class": "Anti-Personnel", "per": 2, "spd": 4, "atk": 4, "def": 2, "rez": 10, "cost": 500, "effect": "Until Derezzed, Netrunner suffers -2 to all Slide checks (stacks).", "icon": "Cartoon skunk trailing too closely behind Netrunner."},
    "Wisp": {"class": "Anti-Personnel", "per": 4, "spd": 4, "atk": 4, "def": 2, "rez": 15, "cost": 50, "effect": "1d6 brain damage + lowers total NET Actions next turn by 1 (min 2).", "icon": "Crackling orb of light with a single tiny eye."},
    "Dragon": {"class": "Anti-Program", "per": 6, "spd": 4, "atk": 6, "def": 6, "rez": 30, "cost": 1000, "effect": "6d6 REZ damage to a Program; if Derezzed, Destroyed instead.", "icon": "Golden-scaled robotic dragon wreathed in lightning."},
    "Killer": {"class": "Anti-Program", "per": 4, "spd": 8, "atk": 6, "def": 2, "rez": 20, "cost": 500, "effect": "4d6 REZ damage to a Program; if Derezzed, Destroyed instead.", "icon": "Robotic samurai with red eyes and glowing katana."},
    "Sabertooth": {"class": "Anti-Program", "per": 8, "spd": 6, "atk": 6, "def": 2, "rez": 25, "cost": 1000, "effect": "6d6 REZ damage to a Program; if Derezzed, Destroyed instead.", "icon": "Hulking cyber-cat with glowing white tusks."},
}

DEMONS_CATALOG: Dict[str, Dict[str, Any]] = {
    "None": {"rez": 0, "interface": 0, "net_actions": 0, "combat_number": 0, "cost": 0, "icon": "No Demon installed."},
    "Imp": {"rez": 15, "interface": 3, "net_actions": 2, "combat_number": 14, "cost": 1000, "icon": "Small orange sphere of light with red horns."},
    "Efreet": {"rez": 25, "interface": 4, "net_actions": 3, "combat_number": 14, "cost": 5000, "icon": "Tall, powerfully built figure in elegant evening clothes with fez and dagger."},
    "Balron": {"rez": 30, "interface": 7, "net_actions": 4, "combat_number": 14, "cost": 10000, "icon": "Huge humanoid monster in futuristic black armor with glowing green tentacles."},
}

DEFENSES_CATALOG: List[Dict[str, Any]] = [
    {"name": "Observation Cameras", "category": "Environmental", "counter_dv": 9, "cost": 500, "hp": "5 HP", "stats": "Low-Light/IR/UV; Perception DV17 to spot."},
    {"name": "Electronic Door Locks", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "Steel Door", "stats": "Remotely locks/unlocks security bulkheads."},
    {"name": "Automated Turret", "category": "Emplaced", "counter_dv": 17, "cost": 5000, "hp": "25 HP", "stats": "CN 14. Assault Rifle (5d6), Heavy SMG (3d6), V. Heavy Pistol AP (4d6), Dartgun, or Flamethrower."},
    {"name": "Automated Melee Weapon", "category": "Emplaced", "counter_dv": 17, "cost": 5000, "hp": "25 HP", "stats": "CN 14. Very Heavy Melee (4d6, halves SP). Monowire/water cutter."},
    {"name": "Automated Blood Swarm", "category": "Emplaced", "counter_dv": 21, "cost": 10000, "hp": "System", "stats": "Nanite red fog: DV15 Resist Torture/Drugs or 3d6 direct HP (ignores armor)."},
    {"name": "Air Swarm Drone Cloud", "category": "Active (Needs Demon)", "counter_dv": 17, "cost": 5000, "hp": "15 HP", "stats": "8 MOVE. Treats cloud as Very Heavy Melee (4d6)."},
    {"name": "Mini Air Drone", "category": "Active (Needs Demon)", "counter_dv": 17, "cost": 5000, "hp": "15 HP", "stats": "6 MOVE. 1x Dartgun, VH Pistol (AP), or Camera."},
    {"name": "Large Air Drone", "category": "Active (Needs Demon)", "counter_dv": 21, "cost": 10000, "hp": "20 HP", "stats": "6 MOVE. 2x Dartgun / VH Pistol (AP) / Camera."},
    {"name": "Ground Drone", "category": "Active (Needs Demon)", "counter_dv": 21, "cost": 10000, "hp": "30 HP", "stats": "4 MOVE. 2x VH Pistol (AP), SMG, or Camera."},
    {"name": "Spider Walking Drone", "category": "Active (Needs Demon)", "counter_dv": 21, "cost": 10000, "hp": "40 HP", "stats": "4 MOVE. 2x Teargas GL, VH Melee, Heavy SMG, or Camera."},
    {"name": "Electrical Flooring", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "20 HP", "stats": "6d6 shock (reduced by armor, doesn't ablate) each turn on grid. Spot DV17."},
    {"name": "Laser Grid", "category": "Environmental", "counter_dv": 17, "cost": 5000, "hp": "Emitter", "stats": "VH Melee (4d6) on touch; DV17 Contortionist to cross. Spot DV17."},
    {"name": "Tanglefoot Flooring", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "20 HP", "stats": "Nanowire reduces MOVE by 1d6. Spot DV17."},
    {"name": "Tip-Floor Pit Trap", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "Floor", "stats": "DV15 Athletics to avoid falling into 6d6 spikes/nanowire pit."},
    {"name": "Sleep Gas Elevator", "category": "Environmental", "counter_dv": 17, "cost": 5000, "hp": "60 HP", "stats": "Seals room; DV13 Resist Torture/Drugs each turn or Unconscious."},
    {"name": "Stun Panels", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "5 HP", "stats": "10x10m flash/sonic blast: DV15 Resist or Damaged Eye & Ear for 1 min."},
    {"name": "Ceiling/Wall Punchers", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "20 HP", "stats": "6d6 crushing damage. Spot DV17."},
    {"name": "Slip-Floor / Goop Sprayers", "category": "Environmental", "counter_dv": 13, "cost": 1000, "hp": "10 HP", "stats": "DV15 Athletics or Prone / -2d6 MOVE."},
]

NET_DIFFICULTY_META: Dict[str, Dict[str, Any]] = {
    "Basic": {"dv": 6, "fighting_chance_interface": 2, "danger_interface": "N/A"},
    "Standard": {"dv": 8, "fighting_chance_interface": 4, "danger_interface": "2 or less"},
    "Uncommon": {"dv": 10, "fighting_chance_interface": 6, "danger_interface": "4 or less"},
    "Advanced": {"dv": 12, "fighting_chance_interface": 8, "danger_interface": "6 or less"},
}

# Exact Corebook p. 211 generation tables
_LOBBY_TABLE = [
    ("File", None, 6),
    ("Password", None, 6),
    ("Password", None, 8),
    ("Black ICE", ["Skunk"], None),
    ("Black ICE", ["Wisp"], None),
    ("Black ICE", ["Killer"], None),
]

_BODY_TABLES: Dict[str, Dict[int, tuple]] = {
    "Basic": {
        3: ("Black ICE", ["Hellhound"]), 4: ("Black ICE", ["Sabertooth"]), 5: ("Black ICE", ["Raven", "Raven"]),
        6: ("Black ICE", ["Hellhound"]), 7: ("Black ICE", ["Wisp"]), 8: ("Black ICE", ["Raven"]),
        9: ("Password", None), 10: ("File", None), 11: ("Control Node", None), 12: ("Password", None),
        13: ("Black ICE", ["Skunk"]), 14: ("Black ICE", ["Asp"]), 15: ("Black ICE", ["Scorpion"]),
        16: ("Black ICE", ["Killer", "Skunk"]), 17: ("Black ICE", ["Wisp", "Wisp", "Wisp"]), 18: ("Black ICE", ["Liche"]),
    },
    "Standard": {
        3: ("Black ICE", ["Hellhound", "Hellhound"]), 4: ("Black ICE", ["Hellhound", "Killer"]), 5: ("Black ICE", ["Skunk", "Skunk"]),
        6: ("Black ICE", ["Sabertooth"]), 7: ("Black ICE", ["Scorpion"]), 8: ("Black ICE", ["Hellhound"]),
        9: ("Password", None), 10: ("File", None), 11: ("Control Node", None), 12: ("Password", None),
        13: ("Black ICE", ["Asp"]), 14: ("Black ICE", ["Killer"]), 15: ("Black ICE", ["Liche"]),
        16: ("Black ICE", ["Asp"]), 17: ("Black ICE", ["Raven", "Raven", "Raven"]), 18: ("Black ICE", ["Liche", "Raven"]),
    },
    "Uncommon": {
        3: ("Black ICE", ["Kraken"]), 4: ("Black ICE", ["Hellhound", "Scorpion"]), 5: ("Black ICE", ["Hellhound", "Killer"]),
        6: ("Black ICE", ["Raven", "Raven"]), 7: ("Black ICE", ["Sabertooth"]), 8: ("Black ICE", ["Hellhound"]),
        9: ("Password", None), 10: ("File", None), 11: ("Control Node", None), 12: ("Password", None),
        13: ("Black ICE", ["Killer"]), 14: ("Black ICE", ["Liche"]), 15: ("Black ICE", ["Dragon"]),
        16: ("Black ICE", ["Asp", "Raven"]), 17: ("Black ICE", ["Dragon", "Wisp"]), 18: ("Black ICE", ["Giant"]),
    },
    "Advanced": {
        3: ("Black ICE", ["Hellhound", "Hellhound", "Hellhound"]), 4: ("Black ICE", ["Asp", "Asp"]), 5: ("Black ICE", ["Hellhound", "Liche"]),
        6: ("Black ICE", ["Wisp", "Wisp", "Wisp"]), 7: ("Black ICE", ["Hellhound", "Sabertooth"]), 8: ("Black ICE", ["Kraken"]),
        9: ("Password", None), 10: ("File", None), 11: ("Control Node", None), 12: ("Password", None),
        13: ("Black ICE", ["Giant"]), 14: ("Black ICE", ["Dragon"]), 15: ("Black ICE", ["Killer", "Scorpion"]),
        16: ("Black ICE", ["Kraken"]), 17: ("Black ICE", ["Raven", "Wisp", "Hellhound"]), 18: ("Black ICE", ["Dragon", "Dragon"]),
    },
}


def generate_random_net_architecture(difficulty: str = "Standard", floor_count: int | None = None) -> Dict[str, Any]:
    """Implements Corebook p. 210-211 exact 3-step NET Architecture generator."""
    diff = difficulty if difficulty in _BODY_TABLES else "Standard"
    base_dv = NET_DIFFICULTY_META[diff]["dv"]
    total_floors = floor_count if floor_count and 3 <= floor_count <= 18 else max(4, min(12, sum(random.randint(1, 6) for _ in range(3))))

    # Determine branches (d10 >= 7 adds a branch, max 2 branches for clean readability)
    branches = 0
    while branches < 2 and total_floors >= 5 and random.randint(1, 10) >= 7:
        branches += 1

    # Distribute floors: Main gets at least 3 + deepest bottom; branches split after floor 2
    branch_alloc: List[tuple[str, int, int]] = []  # (branch_name, start_after, count)
    remaining = total_floors
    if branches >= 1:
        b1_count = max(1, min(3, remaining // 3))
        branch_alloc.append(("Branch A", 2, b1_count))
        remaining -= b1_count
    if branches >= 2 and remaining >= 5:
        b2_count = max(1, min(2, remaining // 3))
        branch_alloc.append(("Branch B", min(3, remaining - 1), b2_count))
        remaining -= b2_count

    main_count = max(3, remaining)

    used_signatures = set()
    floors: List[Dict[str, Any]] = []
    control_nodes_count = 0

    def roll_lobby(idx: int) -> Dict[str, Any]:
        for _ in range(10):
            nt, ice, ldv = random.choice(_LOBBY_TABLE)
            sig = (nt, tuple(ice or []))
            if nt == "File" or sig not in used_signatures:
                used_signatures.add(sig)
                return {
                    "id": f"flr_{random.randint(10000,99999)}",
                    "floor_number": idx,
                    "branch": "Main",
                    "branch_from_floor": None,
                    "node_type": nt,
                    "label": ", ".join(ice) if ice else nt,
                    "dv": ldv if nt != "Black ICE" else None,
                    "black_ice": ice or [],
                    "details": "Lobby visitor log / directory" if nt == "File" else ("Standard access password" if nt == "Password" else ""),
                    "defense_type": "",
                }
        return {"id": f"flr_{idx}", "floor_number": idx, "branch": "Main", "branch_from_floor": None, "node_type": "Password", "label": "Password", "dv": base_dv, "black_ice": [], "details": "Facility access code", "defense_type": ""}

    def roll_body(idx: int, branch_name: str, b_from: int | None) -> Dict[str, Any]:
        nonlocal control_nodes_count
        table = _BODY_TABLES[diff]
        for _ in range(12):
            r = sum(random.randint(1, 6) for _ in range(3))
            nt, ice = table[r]
            sig = (nt, tuple(ice or []))
            if nt in ("File", "Control Node") or sig not in used_signatures:
                used_signatures.add(sig)
                defense = ""
                details = ""
                if nt == "Control Node":
                    control_nodes_count += 1
                    defense = random.choice(["Observation Cameras", "Automated Turret", "Electronic Door Locks", "Laser Grid", "Electrical Flooring"])
                    details = f"Controls {defense} in Meatspace."
                elif nt == "File":
                    details = random.choice(["Encrypted security logs", "Financial ledger / blackmail", "Facility schematics & patrol schedule", "Research data / corporate secrets"])
                elif nt == "Password":
                    details = "Known by Security Chief or Facility Admin."
                return {
                    "id": f"flr_{random.randint(10000,99999)}",
                    "floor_number": idx,
                    "branch": branch_name,
                    "branch_from_floor": b_from,
                    "node_type": nt,
                    "label": ", ".join(ice) if ice else (f"Control Node ({defense})" if defense else nt),
                    "dv": base_dv if nt != "Black ICE" else None,
                    "black_ice": ice or [],
                    "details": details,
                    "defense_type": defense,
                }
        return {"id": f"flr_{idx}_{branch_name}", "floor_number": idx, "branch": branch_name, "branch_from_floor": b_from, "node_type": "File", "label": "Encrypted File", "dv": base_dv, "black_ice": [], "details": "Core vault data.", "defense_type": ""}

    for i in range(1, main_count + 1):
        if i <= 2:
            floors.append(roll_lobby(i))
        else:
            floors.append(roll_body(i, "Main", None))

    for b_name, b_after, b_cnt in branch_alloc:
        for j in range(1, b_cnt + 1):
            floors.append(roll_body(b_after + j, b_name, b_after if j == 1 else None))

    demon = "None"
    if control_nodes_count > 0:
        demon = {"Basic": "Imp", "Standard": "Imp", "Uncommon": "Efreet", "Advanced": "Balron"}[diff]

    return {
        "difficulty": diff,
        "demon": demon,
        "demon_triggers": "Attacks intruders spotted on Cameras without valid Corp RFID badge." if demon != "None" else "",
        "floors": floors,
    }


def calculate_net_architecture_cost(net: Dict[str, Any]) -> Dict[str, Any]:
    """Exact Home Security 2045 cost breakdown (Corebook p. 217-218)."""
    floors = net.get("floors", [])
    n_floors = len(floors)
    if n_floors <= 6:
        per_floor = 1000
        portable = True
        max_cn = 2
    elif n_floors <= 12:
        per_floor = 5000
        portable = False
        max_cn = 3
    else:
        per_floor = 10000
        portable = False
        max_cn = 99

    floor_base_cost = n_floors * per_floor
    dv_cost_map = {6: 500, 8: 1000, 10: 5000, 12: 10000}
    defense_cost_map = {d["name"]: d["cost"] for d in DEFENSES_CATALOG}

    nodes_cost = 0
    ice_cost = 0
    defenses_cost = 0
    cn_count = 0

    for fl in floors:
        nt = fl.get("node_type")
        if nt in ("Password", "File", "Control Node"):
            dv = fl.get("dv") or 8
            nodes_cost += dv_cost_map.get(dv, 1000)
            if nt == "Control Node":
                cn_count += 1
                dt = fl.get("defense_type", "")
                if dt in defense_cost_map:
                    defenses_cost += defense_cost_map[dt]
        elif nt == "Black ICE":
            ices = fl.get("black_ice") or []
            mult = max(1, min(3, len(ices)))
            for ice_name in ices:
                ice_cost += BLACK_ICE_CATALOG.get(ice_name, {}).get("cost", 500) * mult

    demon_name = net.get("demon", "None")
    demon_cost = DEMONS_CATALOG.get(demon_name, {}).get("cost", 0)
    total = floor_base_cost + nodes_cost + ice_cost + demon_cost + defenses_cost

    return {
        "floor_count": n_floors,
        "portable": portable,
        "max_control_nodes": max_cn,
        "control_nodes_used": cn_count,
        "floor_base_cost": floor_base_cost,
        "nodes_cost": nodes_cost,
        "ice_cost": ice_cost,
        "demon_cost": demon_cost,
        "defenses_cost": defenses_cost,
        "total_eb": total,
    }


# ---------------------------------------------------------------------------
# Night City Zones, Districts, Gangs, Roles, Teams, DVs & Payouts
# ---------------------------------------------------------------------------

NIGHT_CITY_ZONES: List[Dict[str, Any]] = [
    {
        "zone": "Rebuilding Urban Center",
        "threat": "Corporate",
        "desc": "Cranes, Zhirafa mechs, rising megabuildings, private corporate armies, and periodic seawall flooding.",
        "districts": ["The Glen", "Little Europe", "Watson Development (Kabuki)", "Upper Marina", "University District", "Pacifica Playground", "NorCal Military Base", "Morro Rock"],
    },
    {
        "zone": "Executive Zone",
        "threat": "Executive",
        "desc": "Gated hilltop utopia for top Corporate execs connected via secure maglev. Instant overwhelming Corp-sec response.",
        "districts": ["The Executive Zone"],
    },
    {
        "zone": "Overpacked Suburbs",
        "threat": "Moderate",
        "desc": "Tent cities, overcrowded cargo-container sprawls, old Beavervilles, and industrial docks on the edge of chaos.",
        "districts": ["Heywood (North / Santo Domingo)", "Heywood Industrial Zone", "New Westbrook", "Rancho Coronado"],
    },
    {
        "zone": "Combat Zones",
        "threat": "Combat",
        "desc": "Lawless gang-ruled ruins where the only law comes from the barrel of a gun. No police response; no cleanup.",
        "districts": ["Little China", "Old Japantown", "Old Combat Zone", "South Night City"],
    },
    {
        "zone": "Hot Zone",
        "threat": "Combat",
        "desc": "Radioactive wreckage of the 2023 Night City Nuke. Haunted by scavvers, psychos, and buried pre-War vaults.",
        "districts": ["Old Corporate Center", "Old City Center", "Old Bank Block", "Old Medical Center", "Totentanz Fringe"],
    },
    {
        "zone": "Reclaimed Perimeter",
        "threat": "Outskirts",
        "desc": "Surrounding towns being rebuilt by Reclaimers backed by Nomad Families.",
        "districts": ["Atascadero", "Avila Beach", "Cambria", "Los Osos", "Paso Robles", "Pismo Beach", "San Luis Obispo", "San Simeon"],
    },
    {
        "zone": "The Open Road",
        "threat": "Outskirts",
        "desc": "Highways ruled by Nomad convoys, Aerozeps, and roving road gangers.",
        "districts": ["State Route 828", "Interstate 5", "Interstate 101", "Badlands Highway"],
    },
]

NIGHT_CITY_GANGS: List[Dict[str, str]] = [
    {"name": "Maelstrom", "type": "Combat Gang", "vibe": "Extreme visible cyberware, meat-hating border-psychos, bitter war with Inquisitors."},
    {"name": "Inquisitors", "type": "Anti-Cyberware Cult", "vibe": "Religious zealots who rip cyberware out of victims to 'save their souls'. Hated by everyone."},
    {"name": "Tyger Claws", "type": "Protector Gang", "vibe": "Fast bikes, martial arts, katanas, ex-Arasaka ties, protect Night City's Asian neighborhoods."},
    {"name": "6th Street", "type": "Vigilante Gang", "vibe": "4th Corp War vets protecting neighborhoods & Holy Angels Church; slipping into extortion/smuggling."},
    {"name": "The Bozos", "type": "Killer Clown Gang", "vibe": "Biosculpted nightmare clowns weaponizing phobias and lethal 'pranks'."},
    {"name": "Red Chrome Legion", "type": "Hate Gang", "vibe": "Militaristic neo-fascist extremists in heavy armorjack; ruthless street thugs."},
    {"name": "Iron Sights", "type": "Combat Gang", "vibe": "Borderline cyberpsychos with speedware and SMGs, newly backed by a mysterious benefactor."},
    {"name": "Voodoo Boys", "type": "Terrorist / Drug Gang", "vibe": "Non-synthetic drug dealers facing violent backlash from newly arrived Haitian refugees."},
    {"name": "Piranhas", "type": "Party Gang", "vibe": "Smash, drugs, muggings, wild parties—loud, reckless, everywhere."},
    {"name": "Philharmonic Vampyres", "type": "Prankster Gang", "vibe": "Tuxedos, capes, fangs, high-tech urban pranks (hacking DataTerms and street grids)."},
    {"name": "Prime-Time Players", "type": "Poser Gang", "vibe": "Biosculpted as classic sitcom characters; fiercely protective neighborhood family."},
    {"name": "Reckoners", "type": "Apocalyptic Cult", "vibe": "Preach the Harvest of Souls under red skies; radical cells hoard C4."},
    {"name": "Scavvers", "type": "Desperate Squatters", "vibe": "Ruin-crawlers stripping copper, cyberware, and pre-War salvage in the Hot Zone."},
    {"name": "Steel Vaqueros", "type": "Nomad Pack", "vibe": "Honest coastal convoy runners supplying Reclaimers from Salinas agriplots."},
]

CYBERPUNK_ROLES: List[Dict[str, str]] = [
    {"role": "Solo", "ability": "Combat Awareness", "spotlight": "Ambushes, bodyguard duty, tactical breach, high-threat neutralization."},
    {"role": "Netrunner", "ability": "Interface", "spotlight": "NET Architecture dives, turret/camera hijacks, file theft, Black ICE duels."},
    {"role": "Tech", "ability": "Maker", "spotlight": "Bypassing physical locks/traps, jury-rigging gear, inspecting prototype tech."},
    {"role": "Medtech", "ability": "Medicine", "spotlight": "Stabilizing Critical Injuries, forensics/autopsy clues, cryo-extractions, street pharmaceuticals."},
    {"role": "Fixer", "ability": "Operator", "spotlight": "Negotiating terms, sourcing Night Market items, greasing palms, streetwise rumors."},
    {"role": "Rockerboy", "ability": "Charismatic Impact", "spotlight": "Distracting crowds, rallying neighborhood support, VIP club access, Facedowns."},
    {"role": "Media", "ability": "Credibility", "spotlight": "Uncovering rumors, exposing Corp cover-ups, weaponizing the Data Pool & Screamsheets."},
    {"role": "Exec", "ability": "Teamwork", "spotlight": "Corporate bureaucracy, boardroom leverage, deploying loyal Team members, high-security credentials."},
    {"role": "Lawman", "ability": "Backup", "spotlight": "Crime scene access, NCPD records, calling armed Backup when combat escalates."},
    {"role": "Nomad", "ability": "Moto", "spotlight": "Getaway driving, Badlands navigation, convoy smuggling, upgraded combat vehicles."},
]

TEAM_ARCHETYPES: List[Dict[str, str]] = [
    {"name": "Mercenaries / Caper Crew", "desc": "Classic deniable assets hired by Fixers for heists, extractions, and wetwork."},
    {"name": "Neighborhood Reclaimers / Hope Reborn", "desc": "Grounded crew defending a shared local bar, block, or community from gangs and gentrifiers."},
    {"name": "Neocorporate Team", "desc": "Exec-led strike/ops squad running black projects from a Corporate skyscraper."},
    {"name": "Nomad Pack", "desc": "Close-knit mobile family escorting convoys and smuggling across the Open Road."},
    {"name": "Trauma Team Unit", "desc": "AV-4 armed paramedics dropping into active firefights to extract insured clients."},
    {"name": "Media Bureau Crew", "desc": "Hard-hitting reporters, net-sleuths, and bodyguards chasing explosive citywide scoops."},
    {"name": "Lawman / PI Agency", "desc": "Fortified precinct squad or Danger Girl-style private detectives working cases."},
    {"name": "Rockerboy Band & Roadies", "desc": "Touring chromer act stirring up riots, corporate lawsuits, and underground gigs."},
    {"name": "Counter-Gang / Street Crew", "desc": "Local protectors fighting turf wars to keep the Combat Zone off their doorstep."},
]

SKILL_DV_TABLE: List[Dict[str, Any]] = [
    {"label": "Everyday", "dv": 9, "example": "Routine driving, simple repairs, street common knowledge."},
    {"label": "Difficult", "dv": 13, "example": "Commercial lock, patching wounds under stress, civilian subnet."},
    {"label": "Professional", "dv": 15, "example": "Trained Edgerunner work, military security filter, solid interrogation."},
    {"label": "Heroic", "dv": 17, "example": "Acrobatic gunfire, decoding corp vaults, spotting hidden traps."},
    {"label": "Incredible", "dv": 21, "example": "Piloting through ash storms, countering elite automated swarms."},
    {"label": "Legendary", "dv": 24, "example": "Mythic feats whispered about in the Afterlife for years."},
]

RANGE_DV_TABLE: List[Dict[str, Any]] = [
    {"weapon": "Pistol", "r0_6": 13, "r7_12": 15, "r13_25": 20, "r26_50": 25, "r51_100": 30, "r101_200": 30, "r201_400": "N/A", "r401_800": "N/A"},
    {"weapon": "SMG", "r0_6": 15, "r7_12": 13, "r13_25": 15, "r26_50": 20, "r51_100": 25, "r101_200": 25, "r201_400": 30, "r401_800": "N/A"},
    {"weapon": "Shotgun (Slug)", "r0_6": 13, "r7_12": 15, "r13_25": 20, "r26_50": 25, "r51_100": 30, "r101_200": 35, "r201_400": "N/A", "r401_800": "N/A"},
    {"weapon": "Assault Rifle", "r0_6": 17, "r7_12": 16, "r13_25": 15, "r26_50": 13, "r51_100": 15, "r101_200": 20, "r201_400": 25, "r401_800": 30},
    {"weapon": "Sniper Rifle", "r0_6": 30, "r7_12": 25, "r13_25": 25, "r26_50": 20, "r51_100": 15, "r101_200": 16, "r201_400": 17, "r401_800": 20},
    {"weapon": "Bows & Crossbows", "r0_6": 15, "r7_12": 13, "r13_25": 15, "r26_50": 17, "r51_100": 20, "r101_200": 22, "r201_400": "N/A", "r401_800": "N/A"},
    {"weapon": "Grenade Launcher", "r0_6": 16, "r7_12": 15, "r13_25": 15, "r26_50": 17, "r51_100": 20, "r101_200": 22, "r201_400": 25, "r401_800": "N/A"},
    {"weapon": "Rocket Launcher", "r0_6": 17, "r7_12": 16, "r13_25": 15, "r26_50": 15, "r51_100": 20, "r101_200": 20, "r201_400": 25, "r401_800": 30},
]

JOB_PAYOUTS: List[Dict[str, Any]] = [
    {"tier": "Easy Job", "pay_eb": 500, "desc": "Armed resistance not expected (but never impossible). Escort a low-risk VIP or drop a package."},
    {"tier": "Typical Job", "pay_eb": 1000, "desc": "Armed resistance expected, but you can scout and prepare for it. Standard Night City gig."},
    {"tier": "Dangerous Job", "pay_eb": 2000, "desc": "Overwhelming opposition. Without heavy prep, smart tactics, and luck, you die."},
]

PRICE_CATEGORIES: List[Dict[str, str]] = [
    {"cat": "Cheap", "price": "10eb"},
    {"cat": "Everyday", "price": "20eb"},
    {"cat": "Costly", "price": "50eb"},
    {"cat": "Premium", "price": "100eb"},
    {"cat": "Expensive (Fixer/Night Market)", "price": "500eb"},
    {"cat": "Very Expensive (Fixer/Night Market)", "price": "1,000eb"},
    {"cat": "Luxury (Fixer/Night Market)", "price": "5,000eb"},
    {"cat": "Super Luxury (Midnight Market)", "price": "10,000eb+"},
]

PLAYSTYLE_IP_TABLE: List[Dict[str, Any]] = [
    {"ip": 10, "group": "Failed mission, tried valiantly", "note": "Used core playstyle often"},
    {"ip": 20, "group": "Barely accomplished goals", "note": "Effective consistent engagement"},
    {"ip": 30, "group": "Worked well together, most goals met", "note": "Frequent effective play"},
    {"ip": 40, "group": "Strong teamwork, most goals met well", "note": "Out-of-the-ordinary moment"},
    {"ip": 50, "group": "Goals met extremely well + stellar moments", "note": "Very clever/effective triumph"},
    {"ip": 60, "group": "Strong success on all mission goals", "note": "Playstyle was critical to character"},
    {"ip": 70, "group": "Resounding success + side goals", "note": "Playstyle was critical to whole Crew"},
    {"ip": 80, "group": "Legendary run + all side goals", "note": "Truly incredible iconic moment"},
]

# ---------------------------------------------------------------------------
# Official Corebook Critical Injuries, Cover HP, Vehicles & Hustles (p. 182-190, 382-385)
# ---------------------------------------------------------------------------

CRITICAL_INJURIES_BODY: Dict[int, Dict[str, Any]] = {
    2: {"name": "Dismembered Arm", "effect": "Arm is gone; drop held items immediately. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
    3: {"name": "Dismembered Hand", "effect": "Hand is gone; drop held items immediately. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
    4: {"name": "Collapsed Lung", "effect": "-2 to MOVE (min 1). +1 Base Death Save Penalty.", "quick_fix": "Paramedic DV15", "treatment": "Surgery DV15", "death_save_mod": 1},
    5: {"name": "Broken Ribs", "effect": "At end of every Turn moving >4m on foot, re-suffer 5 Bonus Damage direct to HP.", "quick_fix": "Paramedic DV13", "treatment": "Paramedic DV15 / Surgery DV13", "death_save_mod": 0},
    6: {"name": "Broken Arm", "effect": "Arm cannot be used; drop held items immediately.", "quick_fix": "Paramedic DV13", "treatment": "Paramedic DV15 / Surgery DV13", "death_save_mod": 0},
    7: {"name": "Foreign Object", "effect": "At end of every Turn moving >4m on foot, re-suffer 5 Bonus Damage direct to HP.", "quick_fix": "First Aid / Paramedic DV13", "treatment": "Quick Fix removes permanently", "death_save_mod": 0},
    8: {"name": "Broken Leg", "effect": "-4 to MOVE (min 1).", "quick_fix": "Paramedic DV13", "treatment": "Paramedic DV15 / Surgery DV13", "death_save_mod": 0},
    9: {"name": "Torn Muscle", "effect": "-2 to Melee Attacks.", "quick_fix": "First Aid / Paramedic DV13", "treatment": "Quick Fix removes permanently", "death_save_mod": 0},
    10: {"name": "Spinal Injury", "effect": "Next Turn cannot take an Action (Move Action only). +1 Base Death Save Penalty.", "quick_fix": "Paramedic DV15", "treatment": "Surgery DV15", "death_save_mod": 1},
    11: {"name": "Crushed Fingers", "effect": "-4 to all Actions involving that hand.", "quick_fix": "Paramedic DV13", "treatment": "Surgery DV15", "death_save_mod": 0},
    12: {"name": "Dismembered Leg", "effect": "Leg is gone. -6 MOVE (min 1), cannot dodge attacks. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
}

CRITICAL_INJURIES_HEAD: Dict[int, Dict[str, Any]] = {
    2: {"name": "Lost Eye", "effect": "Eye is gone. -4 Ranged Attacks & Vision Perception. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
    3: {"name": "Brain Injury", "effect": "-2 to ALL Actions. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
    4: {"name": "Damaged Eye", "effect": "-2 Ranged Attacks & Vision Perception.", "quick_fix": "Paramedic DV15", "treatment": "Surgery DV13", "death_save_mod": 0},
    5: {"name": "Concussion", "effect": "-2 to ALL Actions.", "quick_fix": "First Aid / Paramedic DV13", "treatment": "Quick Fix removes permanently", "death_save_mod": 0},
    6: {"name": "Broken Jaw", "effect": "-4 to all Actions involving speech.", "quick_fix": "Paramedic DV13", "treatment": "Paramedic / Surgery DV13", "death_save_mod": 0},
    7: {"name": "Foreign Object (Head)", "effect": "At end of every Turn moving >4m on foot, re-suffer 5 Bonus Damage direct to HP.", "quick_fix": "First Aid / Paramedic DV13", "treatment": "Quick Fix removes permanently", "death_save_mod": 0},
    8: {"name": "Whiplash", "effect": "+1 Base Death Save Penalty.", "quick_fix": "Paramedic DV13", "treatment": "Paramedic / Surgery DV13", "death_save_mod": 1},
    9: {"name": "Cracked Skull", "effect": "Aimed Head shots multiply penetrating damage by ×3 instead of ×2. +1 Base Death Save Penalty.", "quick_fix": "Paramedic DV15", "treatment": "Paramedic / Surgery DV15", "death_save_mod": 1},
    10: {"name": "Damaged Ear", "effect": "Moving >4m on foot loses next Turn's Move Action. -2 Hearing Perception.", "quick_fix": "Paramedic DV13", "treatment": "Surgery DV13", "death_save_mod": 0},
    11: {"name": "Crushed Windpipe", "effect": "Cannot speak. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV15", "death_save_mod": 1},
    12: {"name": "Lost Ear", "effect": "Ear is gone. Moving >4m loses next Move Action. -4 Hearing Perception. +1 Base Death Save Penalty.", "quick_fix": "N/A", "treatment": "Surgery DV17", "death_save_mod": 1},
}

COVER_HP_TABLE: List[Dict[str, Any]] = [
    {"material": "Steel (Container / Armored Door)", "thick": 50, "thin": 25},
    {"material": "Stone / Masonry", "thick": 40, "thin": 20},
    {"material": "Bulletproof Glass", "thick": 30, "thin": 15},
    {"material": "Concrete (DataTerm / Pillar / Jersey Barrier)", "thick": 25, "thin": 10},
    {"material": "Wood (Heavy Table / Door)", "thick": 20, "thin": 5},
    {"material": "Plaster / Foam / Plastic", "thick": 15, "thin": 0},
    {"material": "Bulletproof Shield", "thick": 10, "thin": 10},
]

VEHICLES_CATALOG: List[Dict[str, Any]] = [
    {"name": "Roadbike", "sdp": 35, "seats": 2, "move": 20, "mph": "100 MPH"},
    {"name": "Superbike", "sdp": 35, "seats": 2, "move": 60, "mph": "300 MPH"},
    {"name": "Compact Groundcar", "sdp": 50, "seats": 4, "move": 20, "mph": "100 MPH"},
    {"name": "High Performance Groundcar", "sdp": 50, "seats": 4, "move": 40, "mph": "200 MPH"},
    {"name": "Armored Van / Nomad Rig", "sdp": 70, "seats": 6, "move": 20, "mph": "100 MPH"},
    {"name": "Speedboat / Nomad Skiff", "sdp": 50, "seats": 4, "move": 20, "mph": "60 MPH"},
    {"name": "AV-4 Urban Assault / Trauma", "sdp": 100, "seats": 6, "move": 40, "mph": "200 MPH"},
]

ROLE_HUSTLES: Dict[str, List[Dict[str, Any]]] = {
    "Rockerboy": [
        {"text": "Played a small local gig.", "eb": [200, 300, 600]},
        {"text": "No gigs or jobs to be had this week.", "eb": [0, 100, 300]},
        {"text": "Played a big gig for a rich Corporate or Local Personality.", "eb": [300, 500, 800]},
        {"text": "Got royalties from your most recent Data Pool download.", "eb": [300, 500, 800]},
        {"text": "Opening act for a Big-Name group.", "eb": [300, 500, 800]},
        {"text": "Personal appearance netted a large fee.", "eb": [200, 300, 600]},
    ],
    "Solo": [
        {"text": "Bodyguard work, low-end client.", "eb": [100, 200, 500]},
        {"text": "Bodyguard work, high-end client.", "eb": [200, 300, 600]},
        {"text": "Difficult hit or extraction.", "eb": [200, 300, 600]},
        {"text": "Hired out as muscle to a Fixer, Corp, or Gang.", "eb": [100, 200, 500]},
        {"text": "Attracted undue attention, had to lay low.", "eb": [0, 100, 300]},
        {"text": "Basic enforcer or hitman work for a local Corp.", "eb": [100, 200, 500]},
    ],
    "Netrunner": [
        {"text": "Cracked a small system and sold the data.", "eb": [100, 200, 500]},
        {"text": "Cracked a major Corporate system and sold the data.", "eb": [200, 300, 600]},
        {"text": "Got sidetracked and didn't hack anything this week.", "eb": [0, 100, 300]},
        {"text": "Found a valuable data cache in an abandoned system.", "eb": [200, 300, 600]},
        {"text": "Brought down a major system with ransomware and got paid off.", "eb": [200, 300, 600]},
        {"text": "Sabotaged a major system for a faceless client.", "eb": [200, 300, 600]},
    ],
    "Tech": [
        {"text": "No jobs this week.", "eb": [0, 100, 300]},
        {"text": "Rebuilt tech scavenged in the Combat Zone.", "eb": [100, 200, 500]},
        {"text": "Helped a client break in or installed security systems.", "eb": [200, 300, 600]},
        {"text": "Modified or repaired cybertech.", "eb": [100, 200, 500]},
        {"text": "Modified or repaired weapons.", "eb": [100, 200, 500]},
        {"text": "Sabotaged something for a client.", "eb": [100, 200, 500]},
    ],
    "Medtech": [
        {"text": "Patched up someone after a firefight.", "eb": [100, 200, 500]},
        {"text": "Sold cyberware from a 'failed' medical case.", "eb": [200, 300, 600]},
        {"text": "Helped Trauma Team on overloaded backup work.", "eb": [100, 200, 500]},
        {"text": "Minor free clinic work for locals (goodwill, no cash).", "eb": [0, 100, 300]},
        {"text": "Major medical procedure for a well-heeled client.", "eb": [200, 300, 600]},
        {"text": "Designed and delivered medicines or street drugs.", "eb": [100, 200, 500]},
    ],
    "Media": [
        {"text": "Wrote an exposé on a major topic, made a big sale.", "eb": [300, 500, 800]},
        {"text": "Wrote a popular puff piece for notice and cash.", "eb": [200, 300, 600]},
        {"text": "Boring ad copywriting to pay the bills.", "eb": [100, 200, 500]},
        {"text": "Exposed a big story—made cash and a few enemies.", "eb": [200, 300, 600]},
        {"text": "No good stories or leads this week.", "eb": [0, 100, 300]},
        {"text": "Blew the lid off a major citywide conspiracy.", "eb": [300, 500, 800]},
    ],
    "Lawman": [
        {"text": "Made a few minor busts, business as usual.", "eb": [100, 200, 500]},
        {"text": "Got a reward from a grateful citizen (or was it a bribe?).", "eb": [200, 300, 600]},
        {"text": "Bust went bad; damages came out of your salary.", "eb": [0, 100, 300]},
        {"text": "Quiet week; collected a regular paycheck.", "eb": [100, 200, 500]},
        {"text": "Major drug or smuggling bust—bonus from the boss.", "eb": [200, 300, 600]},
        {"text": "Took down a big gang—civil seizure bonus.", "eb": [200, 300, 600]},
    ],
    "Exec": [
        {"text": "Landed a moderate success on a project; reward bonus.", "eb": [300, 500, 800]},
        {"text": "Corporate was unimpressed; lost a bonus.", "eb": [0, 100, 300]},
        {"text": "Collected a standard corporate paycheck.", "eb": [200, 300, 600]},
        {"text": "Got dirt on a rival and leveraged a bonus.", "eb": [300, 500, 800]},
        {"text": "Major project triumph—bonus from Head Office.", "eb": [300, 500, 800]},
        {"text": "Eliminated a rival project threat and claimed their funding.", "eb": [200, 300, 600]},
    ],
    "Fixer": [
        {"text": "Sold a Media hot info for a good bribe.", "eb": [200, 300, 600]},
        {"text": "Booked a Rockerboy gig for your 12% cut.", "eb": [200, 300, 600]},
        {"text": "Located a scarce item for a client and took a cut.", "eb": [200, 300, 600]},
        {"text": "Deal went south; lay low until it blows over.", "eb": [0, 100, 300]},
        {"text": "Brokered a profitable job for a Solo or Netrunner.", "eb": [200, 300, 600]},
        {"text": "Smuggled in a rare, illegal, or hard-to-get item.", "eb": [300, 500, 800]},
    ],
    "Nomad": [
        {"text": "Made a legit cargo shipment.", "eb": [100, 200, 500]},
        {"text": "Protected a convoy shipment.", "eb": [100, 200, 500]},
        {"text": "Smuggled small contraband.", "eb": [100, 200, 500]},
        {"text": "Smuggled a huge high-risk shipment.", "eb": [200, 300, 600]},
        {"text": "Delivered a VIP client safely across the Badlands.", "eb": [100, 200, 500]},
        {"text": "Couldn't find work on the road this week.", "eb": [0, 100, 300]},
    ],
}

# ---------------------------------------------------------------------------
# Adventure & Beat Chart Templates (All Adventure Types!)
# ---------------------------------------------------------------------------

ADVENTURE_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "oneshot_caper": {
        "name": "Classic Night City Heist / Caper (One-Shot)",
        "format": "oneshot_screamsheet",
        "duration": "4 Hours (7 Beats)",
        "desc": "High-stakes theft or sabotage following Corebook Beat Chart rhythm with Screamsheet hook.",
        "beats": [
            ("hook", "Fixer Contract / Screamsheet", "The Meet & The Score", 100, 220),
            ("development", "Legwork & Recon", "Casing the Joint", 390, 220),
            ("cliffhanger", "Ambush", "Rival Crew Interferes", 680, 120),
            ("development", "Clue", "The Inside Angle", 970, 220),
            ("cliffhanger", "Obstacles", "Breach & Security Sweep", 1260, 220),
            ("climax", "Final Act", "Crack the Vault & Extract", 1550, 220),
            ("resolution", "Happy Ending", "Payout & Corporate Heat", 1840, 220),
        ],
        "edges": [
            (0, 1, "Take the Gig", "main"),
            (1, 2, "Blown Cover / Rival Tip", "fail_forward"),
            (1, 3, "Clean Recon", "branch"),
            (2, 3, "Interrogate / Loot Rival", "main"),
            (3, 4, "Infiltrate Target", "main"),
            (4, 5, "Reach Objective", "main"),
            (5, 6, "Escape Night City Patrols", "main"),
        ],
    },
    "investigation_noir": {
        "name": "Tech-Noir Murder / Conspiracy Investigation",
        "format": "multi_session_gig",
        "duration": "4–6 Hours (Branching)",
        "desc": "Layered clues, red herrings, a Lie Revealed twist, and Final Revelation or Battle.",
        "beats": [
            ("hook", "Murder", "Body in the Rain", 100, 240),
            ("development", "Clue", "Forensics & Witnesses", 390, 140),
            ("development", "Secret Meeting", "Data Pool & Fixer Rumors", 390, 350),
            ("cliffhanger", "Skirmish!", "Cleaners Hit the Witness", 690, 240),
            ("development", "Lie Revealed", "The Client Lied", 990, 240),
            ("cliffhanger", "Pursuit", "Midnight Chase Through the Zone", 1290, 240),
            ("climax", "Final Revelation", "Unmask the Conspiracy", 1590, 240),
            ("resolution", "Greater Threat", "Truth Has a Price", 1890, 240),
        ],
        "edges": [
            (0, 1, "Physical Trail", "main"),
            (0, 2, "Street / NET Trail", "branch"),
            (1, 3, "Lead to Safe House", "main"),
            (2, 3, "Trace Comms", "branch"),
            (3, 4, "Decrypt Evidence", "main"),
            (4, 5, "Hunters Close In", "main"),
            (5, 6, "Corner the Mastermind", "main"),
            (6, 7, "Broadcast or Bury It", "main"),
        ],
    },
    "extraction_rescue": {
        "name": "High-Risk Extraction / Rescue Op",
        "format": "oneshot_screamsheet",
        "duration": "3.5–4 Hours",
        "desc": "Extract a defector or hostage from hostile territory before rival killers arrive.",
        "beats": [
            ("hook", "Kidnapped", "Distress Signal", 100, 220),
            ("development", "Alliance", "Buying a Way In", 390, 220),
            ("cliffhanger", "Monster", "Automated Perimeter Breach", 680, 220),
            ("development", "Personal Stake", "Target Won't Leave Empty-Handed", 970, 220),
            ("cliffhanger", "Dogfight", "Hot Extraction Under Fire", 1260, 220),
            ("climax", "Final Battle", "Hold the LZ for the AV", 1550, 220),
            ("resolution", "Pyrrhic Victory", "Safe Delivery & Fallout", 1840, 220),
        ],
        "edges": [
            (0, 1, "Trace Location", "main"),
            (1, 2, "Enter Hostile Zone", "main"),
            (2, 3, "Locate Target", "main"),
            (3, 4, "Alarms Triggered", "main"),
            (4, 5, "Reach Extraction Point", "main"),
            (5, 6, "Wheels Up", "main"),
        ],
    },
    "mini_campaign_hub": {
        "name": "Neighborhood Hub Mini-Campaign (Hope Reborn Style)",
        "format": "mini_campaign",
        "duration": "3–6 Interconnected Episodes",
        "desc": "Community hub anchor, escalating Faction Clocks, persistent NPCs, and multi-episode Campaign Arc.",
        "beats": [
            ("hook", "Looming Threat", "Pressure on the Block", 100, 220),
            ("development", "Secret Meeting", "Council at the Hub Bar", 390, 220),
            ("cliffhanger", "Confrontation", "Gang Shakedown at Sunset", 680, 220),
            ("development", "Revealed Weakness", "Tracing the Corp Backer", 970, 220),
            ("climax", "Final Battle", "Defend the Neighborhood", 1260, 220),
            ("resolution", "Ending Cliffhanger", "Peace Bought in Blood", 1550, 220),
        ],
        "edges": [
            (0, 1, "Rally Locals", "main"),
            (1, 2, "Gang Escalates", "main"),
            (2, 3, "Follow the Money", "main"),
            (3, 4, "All-Out Assault", "main"),
            (4, 5, "Count the Cost", "main"),
        ],
    },
    "sandbox_district": {
        "name": "Living Night City District Sandbox Campaign",
        "format": "sandbox_district",
        "duration": "Open-Ended Campaign",
        "desc": "Multiple parallel Fixer hooks, Faction Web, ticking clocks, and modular drop-in Gigs.",
        "beats": [
            ("hook", "Fixer Contract / Screamsheet", "Three Leads on the Data Pool", 100, 240),
            ("development", "Legwork & Recon", "Fixer Job A: Corp Salvage", 420, 90),
            ("development", "Secret Meeting", "Fixer Job B: Gang Truce", 420, 250),
            ("side_quest", "Lifepath Detour", "Personal Debt Comes Due", 420, 410),
            ("cliffhanger", "Race", "Rivals Move While You Choose", 760, 240),
            ("downtime", "Faction Clock Interlude", "Hustles, Healing & Clock Ticks", 1080, 240),
            ("climax", "Final Battle", "District Power Shift", 1400, 240),
            ("resolution", "Greater Threat", "New King of the Block", 1720, 240),
        ],
        "edges": [
            (0, 1, "Choose Heist", "branch"),
            (0, 2, "Choose Diplomacy", "branch"),
            (0, 3, "Chase Lifepath", "secret"),
            (1, 4, "Rival Faction Reacts", "main"),
            (2, 4, "Saboteur Strikes", "main"),
            (3, 4, "Ties Back to Main Plot", "secret"),
            (4, 5, "Between Sessions", "main"),
            (5, 6, "Faction Clock Fills", "main"),
            (6, 7, "Reshape the Sandbox", "main"),
        ],
    },
    "badlands_convoy": {
        "name": "Open Road / Nomad Convoy Run (Black Dog Style)",
        "format": "multi_session_gig",
        "duration": "4–6 Hours",
        "desc": "Smuggle mysterious cargo across the Badlands through road gangers, dust storms, and Corp drones.",
        "beats": [
            ("hook", "Discovery", "The Sealed Cargo Crate", 100, 220),
            ("development", "Hazardous Quest", "Rolling Out on Route 828", 390, 220),
            ("cliffhanger", "Dogfight", "Road Ganger Ambush at the Overpass", 680, 220),
            ("development", "Not What It Seems", "What's Really Inside the Crate", 970, 220),
            ("cliffhanger", "Pursuit", "Corporate AV-4 Sweeps the Highway", 1260, 220),
            ("climax", "Final Battle", "Stand at the Reclaimer Outpost", 1550, 220),
            ("resolution", "Antagonist Escapes", "Dust Settles on the High Road", 1840, 220),
        ],
        "edges": [
            (0, 1, "Load the Rig", "main"),
            (1, 2, "Scouts Spotted", "main"),
            (2, 3, "Repairs at Waystation", "main"),
            (3, 4, "Beacon Activates", "fail_forward"),
            (4, 5, "Reach Drop Zone", "main"),
            (5, 6, "Deliver or Keep Cargo", "main"),
        ],
    },
}

# ---------------------------------------------------------------------------
# Random Inspiration Generators (GM Screen Drawer)
# ---------------------------------------------------------------------------

_RAND_CLIENTS = [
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
]

_RAND_OBJECTIVES = [
    "steal an airgapped pre-War memory core before a Corporate audit",
    "extract a biosculpted defector hiding in a Hot Zone squat",
    "sabotage an automated Zhirafa drone depot starving a local block",
    "recover a stolen cybernetic prototype before Maelstrom installs it",
    "expose a Night City Council bribe live on the Data Pool",
    "escort an unmarked cryo-container past three rival gang checkpoints",
    "hunt down a stealthy cyberpsycho stalking Midnight Market vendors",
    "infiltrate a flooded NCART tunnel to pull salvage from a 2023 vault",
]

_RAND_TWISTS = [
    "The client is actually the target's estranged sibling trying to erase their own debt.",
    "The 'data chip' contains a dormant pre-Krash rogue subroutine actively rewriting nearby Agents.",
    "A rival Edgerunner crew was hired by the SAME Fixer as expendable bait.",
    "The target doesn't want to be rescued—they staged their kidnapping to disappear.",
    "Mid-run, Trauma Team drops in because a guard accidentally triggered a stolen Executive card.",
    "An Inquisitor sleeper cell is already inside the facility planting C4.",
    "One of the Crew's Lifepath Enemies is leading the opposing security detail.",
    "The payout is real, but the Eurobucks are tracked with chemical tracers by the Weng Fang Tong.",
]

_RAND_STREET_ENCOUNTERS = {
    "Daytime": [
        "Local Law: NCPD patrol stops visible weapons/armor and demands ID papers (Security Operatives).",
        "Reclaimers hot-wiring an abandoned building blow a transformer—entire block goes dark!",
        "Media camera team staking out a mark gets spotted; firefight spills right into the Crew.",
        "Red Chrome Legion gangers cornering two neighborhood kids outside a bodega.",
        "Steel Vaqueros Nomad truck broken down while Piranhas circle like sharks.",
        "Trauma Team AV-4 drops into the street; on 6-10 their guards treat the Crew as hostiles.",
    ],
    "Evening": [
        "Philharmonic Vampyres hack street DataTerms to flash fake missile strike alerts—mass panic!",
        "Two Roaming Netrunners breaking into a Corp office turn the building's turrets on the Crew.",
        "Chromer concert fans hopped up on Smash invite the Crew—or pick a bloody brawl.",
        "Solo assassination squad in smartlinked gear spots the Crew as unwanted witnesses.",
        "All-out turf war between Maelstrom and Red Chrome Legion blocks the main intersection.",
        "Scagattalia Syndicate unloading contraband from an armored truck under the overpass.",
    ],
    "Midnight": [
        "NCPD Midnight Sweep: armed with Smartgun Assault Rifles—shoot first, skip paperwork.",
        "Inquisitors in full force with Acid Paintball Air Pistols hunt anyone showing visible chrome.",
        "Black Lace addicts (ignore Seriously Wounded!) rush out of a dark alley with knives.",
        "Rival Edgerunner trio staking out a Corp office offers the Crew a 30% cut to distract guards.",
        "Arsonists led by a Pyro with a Flamethrower torching a tenement block.",
        "Cyberpsycho Rage: gleaming full-borg tearing up the street; MAX-TAC arrives in 1d6+1 rounds!",
    ],
}


def generate_random_gig_seed() -> Dict[str, str]:
    zone = random.choice(NIGHT_CITY_ZONES)
    district = random.choice(zone["districts"])
    gang = random.choice(NIGHT_CITY_GANGS)
    tod = random.choice(["Daytime", "Evening", "Midnight"])
    return {
        "client": random.choice(_RAND_CLIENTS),
        "objective": random.choice(_RAND_OBJECTIVES),
        "twist": random.choice(_RAND_TWISTS),
        "zone": zone["zone"],
        "district": district,
        "threat_rating": zone["threat"],
        "faction_involved": f"{gang['name']} ({gang['type']})",
        "street_encounter": f"[{tod}] {random.choice(_RAND_STREET_ENCOUNTERS[tod])}",
    }


def get_full_reference_bundle() -> Dict[str, Any]:
    return {
        "beat_types": BEAT_TYPES_META,
        "npc_presets": NPC_PRESETS,
        "black_ice": BLACK_ICE_CATALOG,
        "demons": DEMONS_CATALOG,
        "defenses": DEFENSES_CATALOG,
        "net_difficulty": NET_DIFFICULTY_META,
        "night_city_zones": NIGHT_CITY_ZONES,
        "night_city_gangs": NIGHT_CITY_GANGS,
        "roles": CYBERPUNK_ROLES,
        "team_archetypes": TEAM_ARCHETYPES,
        "skill_dvs": SKILL_DV_TABLE,
        "range_dvs": RANGE_DV_TABLE,
        "job_payouts": JOB_PAYOUTS,
        "price_categories": PRICE_CATEGORIES,
        "playstyle_ip": PLAYSTYLE_IP_TABLE,
        "adventure_templates": ADVENTURE_TEMPLATES,
        "street_encounters": _RAND_STREET_ENCOUNTERS,
        "critical_injuries_body": CRITICAL_INJURIES_BODY,
        "critical_injuries_head": CRITICAL_INJURIES_HEAD,
        "cover_hp_table": COVER_HP_TABLE,
        "vehicles_catalog": VEHICLES_CATALOG,
        "role_hustles": ROLE_HUSTLES,
    }
