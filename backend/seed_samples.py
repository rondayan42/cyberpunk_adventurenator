"""
Creates two complete, publication-ready Cyberpunk RED sample projects on first run:
1. REDLINE EXTRACTION — Complete 4-Hour Screamsheet One-Shot (Caper / Extraction)
2. ASHES OF THE GLEN — 3-Episode District Sandbox / Mini-Campaign (Hope Reborn style)
"""

from __future__ import annotations

from backend.models import (
    AdventureProject,
    BeatChart,
    BeatEdge,
    BeatNode,
    ChatMessage,
    CountdownClock,
    CrewMember,
    Encounter,
    EncounterUnit,
    Episode,
    Faction,
    FactionRelation,
    Handout,
    LiveSessionState,
    Location,
    LocationZone,
    LootItem,
    NPC,
    NPCStats,
    NPCWeapon,
    NetArchitecture,
    NetFloor,
    PdfOptions,
    RandomEncounterEntry,
    RewardsAndAftermath,
    RoleSpotlight,
    ScreamsheetArticle,
    SkillCheck,
)
from backend.storage import list_projects, save_project


def build_redline_extraction() -> AdventureProject:
    # Locations
    loc_noodle = Location(
        id="loc_noodle",
        name="Kuroi's 24/7 Synth-Udon (The Meet)",
        zone_type="Rebuilding Urban Center",
        district="Watson Development (Kabuki)",
        threat_rating="Moderate",
        location_role="Mission Briefing / Meet",
        read_aloud=(
            "Steam curls off rain-slick plexiglass as red neon kanji flickers over the awning of Kuroi's. "
            "Inside, synth-broth smells like soy, ozone, and wet Kevlar. In the back corner booth—under a dead camera "
            "with a strip of duct tape over its lens—Fixer 'Chrome' Vance slides a scuffed Agent across the sticky table."
        ),
        description="A cramped Kabuki noodle stall wedged under an unfinished megabuilding skybridge. Neutral street turf where local Fixers broker deniable contracts.",
        security_details="Old Kuroi keeps a sawed-off shotgun under the counter. No local NET Architecture—analog cameras only.",
        response_time="1d10+3 rounds (Precinct #3 patrol if automatic gunfire erupts)",
        entry_exit_points="Front rolling shutter, back kitchen alley leading to crowded Kabuki night stalls, fire escape ladder up to the skybridge.",
        areas=[
            LocationZone(id="area_1", name="Counter & Street Window", description="6 stools, boiling vats, heavy plexiglass front (15 HP Thin Steel).", tactical_notes="Good light cover; boiling broth vat can be kicked over (DV13 Athletics, 2d6 burn)."),
            LocationZone(id="area_2", name="Back Booth & Kitchen Alley", description="Acoustic privacy curtain, grease-stained alley exit.", tactical_notes="Back door is unlocked; leads straight into narrow pedestrian market for shaking tails."),
        ],
        gm_secrets="A Maelstrom scout across the street is photographing everyone who enters Vance's booth—Perception DV15 spots the red cyber-optic glint.",
    )

    loc_clinic = Location(
        id="loc_clinic",
        name="BioDyne Sub-Clinic #14",
        zone_type="Rebuilding Urban Center",
        district="Watson Development (Kabuki)",
        threat_rating="Corporate",
        location_role="Primary Mission Site",
        read_aloud=(
            "Behind an unmarked steel facade stamped with a faded municipal medical emblem, BioDyne Sub-Clinic #14 hums like a refrigerator full of secrets. "
            "Sodium arc-lamps bleach the rain-drenched loading bay white. Two armored security operatives smoke under the awning while a dome camera sweeps the gate every six seconds."
        ),
        description="Officially a private cyberware rehab outpatient center; secretly a Biotechnica black-project holding bay storing Dr. Maya Chen and her stolen bio-neural scaffold prototype.",
        security_details="4 Corp Security Operatives on patrol, 1 Security Officer (Sgt. Rourke) in Control Room, 1 branching 6-floor NET Architecture running an Imp Demon slaved to cameras, magnetic locks, and a ceiling Automated Turret.",
        response_time="1d10 rounds after silent alarm triggers (Corporate Fast-Response Van)",
        entry_exit_points="Main Reception (RFID card or DV15 Electronics/Security Tech), Rear Loading Bay (2 guards, camera blind spot), Flooded Utility Culvert from Basement B1 (DV15 Pick Lock + wading through runoff), Rooftop HVAC Access.",
        areas=[
            LocationZone(id="area_c1", name="Reception & Lobby", description="Sterile white tile, reinforced reception desk (25 HP Thick Concrete equivalent), Observation Camera.", tactical_notes="Access Point #1 behind reception terminal. Wait-room benches offer zero real cover."),
            LocationZone(id="area_c2", name="Security Hub & Server Closet", description="Monitors covering all corridors, Server Rack housing the NET Architecture, Sgt. Rourke's desk.", tactical_notes="Physical password sticky-note hidden inside Rourke's locker (DV15 Conceal/Reveal Object)."),
            LocationZone(id="area_c3", name="Cryo-Isolation Ward (Floor 2)", description="Glass-walled sterile bay where Dr. Maya Chen is sedated under guard. Ceiling Automated Turret (Heavy SMG) covers the hallway.", tactical_notes="Turret ignores anyone wearing BioDyne RFID badges. Shattering isolation glass sets off audible klaxon."),
            LocationZone(id="area_c4", name="Rooftop Helipad / Extraction Deck", description="Windswept gravel roof bordered by concrete AC chillers (25 HP cover) and blinking crimson aviation strobes.", tactical_notes="Open sightlines; rain imposes -2 to Vision checks past 25m unless using Low-Light/IR cybereyes."),
        ],
        linked_net_ids=["net_biodyne"],
        gm_secrets="BioDyne installed a proximity bio-tracker in Dr. Chen's wrist (DV15 Cybertech or Medtech to detect and disable before leaving, otherwise a Corp AV-4 tracks the Crew to the LZ!).",
    )

    loc_helipad = Location(
        id="loc_helipad",
        name="Pier 9 Abandoned Cargo Crane (Extraction LZ)",
        zone_type="Combat Zones",
        district="Little China",
        threat_rating="Combat",
        location_role="Climax / Extraction Point",
        read_aloud=(
            "Rusting container stacks tower like iron canyons over the oily surf of Del Coronado Bay. "
            "At the end of Pier 9, Vance's battered Nomad gyro-skiff hovers just offshore—its amber landing lights cutting through sheets of red-tinted rain. "
            "Then twin headlights flare behind the containers, and the whine of cyber-limbs echoes across the concrete."
        ),
        description="A derelict shipping pier bordering Little China and the Bay. Rusted ISO containers form a lethal tactical maze.",
        security_details="Zero NCPD presence. No NET Architecture. Pure Combat Zone rules.",
        response_time="None — nobody comes to save you on Pier 9.",
        entry_exit_points="Single concrete causeway from the dock road (chokepoint), water edge (3m drop to bay), rusted gantry crane overlooking the whole pier.",
        areas=[
            LocationZone(id="area_h1", name="Container Maze", description="Stacked steel shipping containers (30 HP Thick Steel cover), puddles reflecting strobes.", tactical_notes="Great flanking lanes; catwalk gives +2 high-ground tactical sightline across pier."),
            LocationZone(id="area_h2", name="Pier Apron & Extraction Beacon", description="Open 20m concrete apron where the extraction boat/AV touches down.", tactical_notes="Exposed! Crew must hold the apron for 3 combat rounds while Dr. Chen boards."),
        ],
        gm_secrets="A crane electromagnet switch in the control cab (DV13 Electronics/Security Tech) can drop a 2-ton scrap container onto pursuing vehicles or Maelstrom reinforcements!",
    )

    # Factions
    fac_biodyne = Faction(
        id="fac_biodyne",
        name="BioDyne / Biotechnica Black Ops",
        faction_type="Megacorp",
        turf="Watson Development / University District",
        leader="Director Marcus Vance-Keller",
        resources="Private security teams, AV-4 extraction unit, automated NET subnets, Corporate legal scrubbers.",
        goals="Keep Dr. Chen's neuro-regenerative scaffold classified and erase every witness.",
        crew_attitude="Hostile",
        notes="Prefer clean silent wetwork over headline-making firefights—until assets leave the building.",
        relations=[
            FactionRelation(target_faction="Maelstrom Iron-Jacks", stance="Cold War", notes="Secretly paid Maelstrom scraps to dispose of 'failed test hardware' last month."),
        ],
    )

    fac_maelstrom = Faction(
        id="fac_maelstrom",
        name="Maelstrom 'Iron-Jacks' Cell",
        faction_type="Boostergang",
        turf="North Watson / Little China Docks",
        leader="Razor-Jaw (Mini-Boss Solo)",
        resources="Heavy chrome, stolen Militech SMGs, boosted street bikes, zero empathy.",
        goals="Hijack Dr. Chen's prototype cyberware rig to auction at a Midnight Market for 50,000eb.",
        crew_attitude="Hostile",
        notes="Got tipped off by a corrupt clerk inside BioDyne. They don't care if Chen survives—only the implant in her spine.",
        relations=[
            FactionRelation(target_faction="Fixer 'Chrome' Vance", stance="Rival", notes="Vance burned them on an ammo shipment six months ago."),
        ],
    )

    fac_vance = Faction(
        id="fac_vance",
        name="Fixer 'Chrome' Vance's Network",
        faction_type="Fixer Network",
        turf="Kabuki / Upper Marina",
        leader="'Chrome' Vance",
        resources="Night Market supply lines, Nomad boat smugglers, clean safehouses, burner Agents.",
        goals="Deliver Dr. Chen alive to a rival European buyer and collect a massive broker fee.",
        crew_attitude="Friendly",
        notes="Plays straight with Crews who deliver—actually pays bonuses if zero civilians die.",
        relations=[
            FactionRelation(target_faction="BioDyne / Biotechnica Black Ops", stance="Cold War", notes="Keeps plausible deniability using freelance Edgerunners."),
        ],
    )

    # Clocks
    clk_lockdown = CountdownClock(
        id="clk_lockdown",
        name="BioDyne Facility Lockdown",
        segments=6,
        filled=0,
        clock_type="Mission Timer",
        faction_id="fac_biodyne",
        advance_trigger="Tick +1 for failed Stealth check, loud gunfire, tripped Demon alert, or blowing a Password DV.",
        completion_outcome="Blast shutters seal Loading Bay & Lobby; Corporate Fast-Response Van arrives in 1d6 rounds with Sgt. Rourke's reinforcements.",
    )

    clk_maelstrom = CountdownClock(
        id="clk_maelstrom",
        name="Maelstrom 'Iron-Jacks' Intercept",
        segments=4,
        filled=1,
        clock_type="Threat",
        faction_id="fac_maelstrom",
        advance_trigger="Tick +1 if Crew lingers during Recon, fails to spot the Kabuki tail, or fails to disable Chen's wrist tracker.",
        completion_outcome="Razor-Jaw and his cybered bikers hit the Crew hard—either mid-extraction or right on Pier 9!",
    )

    # NPCs
    npc_vance = NPC(
        id="npc_vance",
        name="Victor 'Chrome' Vance",
        handle="Chrome Vance",
        tier="Fixer / Client",
        role="Fixer",
        role_rank=6,
        faction_id="fac_vance",
        faction_name="Vance Network",
        statblock_mode="full",
        combat_number=10,
        stats=NPCStats(INT=7, REF=5, DEX=5, TECH=4, COOL=8, WILL=6, LUCK=0, MOVE=5, BODY=4, EMP=7),
        hp=35, seriously_wounded=18, death_save=4,
        armor_name="Kevlar Trenchcoat", head_sp=0, body_sp=7,
        weapons=[NPCWeapon(name="Excellent Heavy Pistol", damage="3d6", rof=2, ammo="8", quality="Excellent", notes="+1 Attack, concealed holster")],
        skill_bases="Operator 6, Bribery 15, Business 14, Conversation 15, Human Perception 15, Local Expert (Watson) 15, Perception 13, Persuasion 16, Streetwise 16, Trading 16, Handgun 10",
        cyberware_gear="Superchrome Cyberarm, Internal Agent, Voice Stress Analyzer, Encrypted Credit Chips",
        appearance="Silver-plated left arm drumming nervous rhythms on tables, mirrored aviator shades, immaculate charcoal synth-silk jacket.",
        personality="Fast-talking pragmatist who respects professionals and despises sloppy collateral damage.",
        motivation="Cash in big on Dr. Chen's extraction without triggering a Biotechnica blood feud on Kabuki.",
        fears_weaknesses="BioDyne tracing the extraction directly back to his Night Market warehouses.",
        secrets="He knows Maelstrom has been sniffing around BioDyne, but assumes they're just scavenging—underestimating Razor-Jaw.",
        tactics="Never joins the firefight. Communicates via encrypted ZChat and pays promptly at the Pier 9 handoff.",
        quotes="\"Clean in, breathing out, chooms. You bring me Dr. Chen with her skull intact and I'll double the hazard bonus.\"",
        loot="Burner Agent with Night Market access codes.",
        portrait_image="./img/portrait_fixer.webp",
    )

    npc_chen = NPC(
        id="npc_chen",
        name="Dr. Maya Chen",
        handle="Asset 'Orchid'",
        tier="Contact / Ally",
        role="Medtech",
        role_rank=5,
        faction_id="fac_biodyne",
        faction_name="Former BioDyne R&D",
        statblock_mode="narrative",
        combat_number=6,
        stats=NPCStats(INT=8, REF=4, DEX=5, TECH=8, COOL=5, WILL=6, LUCK=0, MOVE=5, BODY=3, EMP=7),
        hp=30, seriously_wounded=15, death_save=3,
        armor_name="Lab Coat (None)", head_sp=0, body_sp=0,
        weapons=[],
        skill_bases="Medicine 5, Cybertech 15, Education 16, First Aid 14, Paramedic 15, Science (Biotechnology) 16, Human Perception 12",
        cyberware_gear="Prototype Neuro-Scaffold Spine Implant (Encrypted), Hidden Bio-Tracker in left wrist (subdermal)",
        appearance="Exhausted mid-30s surgeon with hospital scrubs, IV bruises on both forearms, and sharp intelligent eyes.",
        personality="Brilliant, guilt-ridden, fiercely stubborn about not letting BioDyne weaponize her medical breakthrough.",
        motivation="Escape Night City alive AND purge BioDyne's backup research server (Floor 6 File) so they can't recreate the combat-psychosis variant.",
        fears_weaknesses="Sedative grogginess (-2 MOVE first 10 minutes unless Medtech injects stimulant) and refusal to leave without purging Floor 6.",
        secrets="BioDyne didn't just steal her medical cure—they inverted it to induce controlled cyberpsychosis in test subjects.",
        tactics="Stays in cover, can patch up wounded PCs mid-escape (Paramedic 15!).",
        quotes="\"If we walk out without wiping Sub-Server 6, they'll turn fifty street kids into combat borgs by Friday!\"",
        loot="Her research credentials (worth 1,000eb to a Media or rival Corp if betrayed).",
        portrait_image="./img/portrait_corp.webp",
    )

    npc_guards = NPC(
        id="npc_guards",
        name="BioDyne Corp Security Operative",
        handle="Corp-Sec Grunt",
        tier="Mook",
        role="Security",
        role_rank=0,
        faction_id="fac_biodyne",
        faction_name="BioDyne Black Ops",
        statblock_mode="full",
        combat_number=10,
        stats=NPCStats(INT=3, REF=7, DEX=4, TECH=2, COOL=2, WILL=3, LUCK=0, MOVE=3, BODY=5, EMP=3),
        hp=30, seriously_wounded=15, death_save=5,
        armor_name="Kevlar", head_sp=7, body_sp=7,
        weapons=[
            NPCWeapon(name="Poor Quality Assault Rifle", damage="5d6", rof=1, ammo="25", quality="Poor", notes="Autofire (4)"),
            NPCWeapon(name="Very Heavy Pistol", damage="4d6", rof=1, ammo="8", quality="Standard", notes=""),
        ],
        skill_bases="Athletics 8, Autofire 10, Brawling 6, Concentration 7, Evasion 6, Handgun 10, Perception 6, Resist Torture/Drugs 5, Shoulder Arms 10, Stealth 6",
        cyberware_gear="BioDyne RFID Security Badge (prevents Turret lock-on!), Radio Communicator, Rifle Ammo x25",
        appearance="Crisp slate-gray armored fatigues, BioDyne helix patch, bored night-shift posture.",
        motivation="Survive the 12-hour shift and collect their corporate housing stipend.",
        fears_weaknesses="Will surrender or flee once Seriously Wounded or if Sgt. Rourke goes down.",
        tactics="Use doorways and desks as cover; immediately radio Control Room on Round 1 if not silenced.",
        loot="RFID Security Badge (bypasses clinic turrets and cameras!).",
    )

    npc_rourke = NPC(
        id="npc_rourke",
        name="Sgt. Elena Rourke",
        handle="Watch Commander",
        tier="Lieutenant",
        role="Solo / Security",
        role_rank=3,
        faction_id="fac_biodyne",
        faction_name="BioDyne Black Ops",
        statblock_mode="full",
        combat_number=12,
        stats=NPCStats(INT=5, REF=8, DEX=6, TECH=4, COOL=6, WILL=5, LUCK=0, MOVE=6, BODY=7, EMP=4),
        hp=40, seriously_wounded=20, death_save=7,
        armor_name="Medium Armorjack (-2 REF/DEX/MOVE)", head_sp=13, body_sp=13,
        weapons=[
            NPCWeapon(name="Assault Rifle", damage="5d6", rof=1, ammo="25", quality="Standard", notes="Autofire (4)"),
            NPCWeapon(name="Very Heavy Pistol", damage="4d6", rof=1, ammo="8", quality="Standard", notes=""),
        ],
        skill_bases="Athletics 10(8), Autofire 12(10), Brawling 10(8), Concentration 8, Evasion 10(8), Handgun 10(8), Interrogation 9, Perception 8, Resist Torture/Drugs 10, Shoulder Arms 10(8), Tactics 9",
        cyberware_gear="Bulletproof Shield (10 HP), Kerenzikov Speedware (+2 Init), Master RFID Keycard, Flashbang Grenade x1",
        appearance="Buzz-cut ex-Militech veteran with a scarred cheekbone and cold professional discipline.",
        motivation="Never lose a contracted asset on her watch.",
        fears_weaknesses="Knows the Password to Floor 2 of the NET Architecture—written in code inside her desk logbook.",
        tactics="Holds chokepoints behind her Bulletproof Shield, tosses Flashbang into hallways, coordinates with the Imp Demon.",
        quotes="\"Lock Sector Two. Shoot for center mass—keep the doctor breathing.\"",
        loot="Master RFID Keycard, Standard Assault Rifle (500eb), Bulletproof Shield.",
        portrait_image="./img/portrait_corp.webp",
    )

    npc_bikers = NPC(
        id="npc_bikers",
        name="Maelstrom 'Iron-Jack' Booster",
        handle="Chrome Punk",
        tier="Mook",
        role="Ganger",
        role_rank=0,
        faction_id="fac_maelstrom",
        faction_name="Maelstrom Iron-Jacks",
        statblock_mode="three_goon",
        combat_number=10,
        stats=NPCStats(INT=2, REF=6, DEX=5, TECH=2, COOL=4, WILL=2, LUCK=0, MOVE=5, BODY=4, EMP=2),
        hp=25, seriously_wounded=13, death_save=4,
        armor_name="Light Armorjack", head_sp=11, body_sp=11,
        weapons=[
            NPCWeapon(name="Poor Quality SMG", damage="2d6", rof=1, ammo="30", quality="Poor", notes="Autofire (3)"),
            NPCWeapon(name="Wolvers", damage="3d6", rof=2, ammo="-", quality="Standard", notes="Heavy Melee, halves SP"),
        ],
        skill_bases="3-Goon Fast Block: Combat Number +10 for all shooting, melee, brawling, and evasion. Perception 7.",
        cyberware_gear="Red multi-optic cybereye visor, Wolvers, Street Bike (near Pier 9), Synthcoke dose",
        appearance="Jagged faceplate chrome bolted straight over raw skin, spiked leather over Light Armorjack.",
        motivation="Tear open the Crew's ride and rip the prototype implant straight off the target.",
        tactics="Aggressive flanking rushes; love closing to melee range with Wolvers.",
        loot="SMG, Synthcoke vial, gang tags.",
    )

    npc_razorjaw = NPC(
        id="npc_razorjaw",
        name="Kovacs 'Razor-Jaw' Drek",
        handle="Razor-Jaw",
        tier="Mini-Boss",
        role="Solo",
        role_rank=4,
        faction_id="fac_maelstrom",
        faction_name="Maelstrom Iron-Jacks",
        statblock_mode="full",
        combat_number=14,
        stats=NPCStats(INT=5, REF=8, DEX=7, TECH=5, COOL=5, WILL=6, LUCK=0, MOVE=6, BODY=8, EMP=2),
        hp=45, seriously_wounded=23, death_save=8,
        armor_name="Light Armorjack", head_sp=11, body_sp=11,
        weapons=[
            NPCWeapon(name="Shotgun (Incendiary Shells)", damage="5d6", rof=1, ammo="4", quality="Standard", notes="Sets targets on fire!"),
            NPCWeapon(name="Heavy Melee Cyber-Cleaver", damage="3d6", rof=2, ammo="-", quality="Excellent", notes="+1 Attack, halves SP"),
            NPCWeapon(name="Heavy Pistol", damage="3d6", rof=2, ammo="8", quality="Standard", notes=""),
        ],
        skill_bases="Combat Awareness 4, Athletics 13, Brawling 14, Concentration 9, Drive Land Vehicle 13, Endurance 11, Evasion 13, Handgun 13, Interrogation 12, Melee Weapon 15, Perception 12, Resist Torture/Drugs 13, Shoulder Arms 14, Streetwise 10",
        cyberware_gear="Titanium Jaw (cosmetic/intimidating), Cyberarm w/ Popup Shield, Sandevistan (+3 Init), Low-Light/IR Cybereyes, Incendiary Shells x8",
        appearance="Towering chrome-jawed Maelstrom lieutenant dripping rain off a matte-black armored duster, shotgun slung over one shoulder.",
        motivation="Claim the 50,000eb Midnight Market score and ascend to warlord of the Kabuki docks.",
        fears_weaknesses="Exposed coolant hose behind his shoulder servo—Aimed Shot (-8) or EMP/Microwaver disables his Sandevistan!",
        tactics="Pops Sandevistan on Turn 1, flushes Crew out of container cover with Incendiary Shells, closes in with Cyber-Cleaver.",
        quotes="\"Hand over the doc's spine, meatbags, and I'll leave enough of you for Trauma Team to scrape up!\"",
        loot="Excellent Heavy Melee Cleaver (500eb), Shotgun, 600eb in loose credit chips.",
        portrait_image="./img/portrait_solo.webp",
    )

    # NET Architecture (Branching 6-floor Standard Architecture!)
    net_biodyne = NetArchitecture(
        id="net_biodyne",
        name="BioDyne Sub-Clinic #14 Subnet",
        location_id="loc_clinic",
        difficulty="Standard",
        access_points="Reception terminal (Lobby), Security Control Console (Floor 1), Wall Jack outside Cryo-Ward (Floor 2).",
        demon="Imp",
        demon_triggers="Alerts Sgt. Rourke when Cameras spot unbadged intruders; fires Ceiling Turret at anyone entering Cryo-Ward hallway without RFID badge.",
        meatspace_notes="Portable 6-floor high-value subnet. Wiping Floor 5 File fulfills Dr. Chen's moral bonus objective! Controlling Floor 4 Turret turns it against Corp Security.",
        floors=[
            NetFloor(id="flr_1", floor_number=1, branch="Main", node_type="File", label="File: Patient Roster & Shift Log", dv=6, details="Shows Dr. Chen is locked in Cryo-Ward Bay 2B and lists RFID badge serials."),
            NetFloor(id="flr_2", floor_number=2, branch="Main", node_type="Password", label="Password (Staff Gate)", dv=8, details="Backdoor DV8, or bypass immediately using code from Sgt. Rourke's locker."),
            NetFloor(id="flr_3", floor_number=3, branch="Main", node_type="Black ICE", label="Hellhound", black_ice=["Hellhound"], details="Stalks the main corridor in cyberspace—burns non-insulated decks!"),
            NetFloor(id="flr_4", floor_number=4, branch="Main", node_type="Control Node", label="Control Node (Automated Turret)", dv=8, defense_type="Automated Turret", details="Controls the Cryo-Ward Heavy SMG Ceiling Turret (CN 14, 25 HP). Disable or turn on guards!"),
            NetFloor(id="flr_5", floor_number=5, branch="Main", node_type="File", label="File: Project Orchid Weaponization Data", dv=8, details="Bottom of Main Branch! Copying = 1,000eb blackmail to Media; Virus/Wipe = Dr. Chen's bonus objective."),
            NetFloor(id="flr_b1", floor_number=3, branch="Branch A", branch_from_floor=2, node_type="Black ICE", label="Killer", black_ice=["Killer"], details="Guards the building utility branch."),
            NetFloor(id="flr_b2", floor_number=4, branch="Branch A", node_type="Control Node", label="Control Node (Cameras & Mag-Locks)", dv=8, defense_type="Observation Cameras", details="Loops clinic camera feeds and unlocks all magnetic doors including Loading Bay & Cryo-Ward."),
        ],
    )

    # Encounters
    enc_clinic = Encounter(
        id="enc_clinic",
        name="BioDyne Cryo-Ward Breach",
        location_id="loc_clinic",
        encounter_type="Battle",
        trigger="Triggered if Stealth fails in the clinic, Lockdown Clock hits 6/6, or guards spot the Crew freeing Dr. Chen.",
        environment_tactics="Narrow sterile corridors with medical carts (10 HP) and glass partition walls. Ceiling Automated Turret (Heavy SMG, CN 14) fires down the main hall unless disabled in the NET Architecture or avoided using stolen RFID badges.",
        reinforcements="If Lockdown Clock reaches 6/6, 2 extra Security Operatives arrive via the Loading Bay in 2 rounds.",
        retreat_morale="Security Operatives break and surrender if Sgt. Rourke falls or half their squad is Seriously Wounded.",
        non_combat_resolution="Crew in stolen uniforms/badges with DV15 Acting or Persuasion can bluff past reception as BioDyne Night-Shift Auditors.",
        units=[
            EncounterUnit(id="u_1", npc_id="npc_guards", name="BioDyne Security Operative", tier="Mook", quantity=2, role_in_fight="Corridor Overwatch"),
            EncounterUnit(id="u_2", npc_id="npc_rourke", name="Sgt. Elena Rourke", tier="Lieutenant", quantity=1, role_in_fight="Shield Tank / Commander"),
        ],
    )

    enc_pier = Encounter(
        id="enc_pier",
        name="Showdown at Pier 9",
        location_id="loc_helipad",
        encounter_type="Boss Fight",
        trigger="Climax at the extraction pier as Vance's Nomad boat approaches through the harbor fog.",
        environment_tactics="Shipping containers provide 30 HP Thick Steel cover. Overhead gantry crane electromagnet (DV13 Electronics/Security Tech) can drop scrap onto 2 enemies (6d6 crush!). Rain reduces visibility past 25m.",
        reinforcements="Vance's boat arrives on Turn 3—Crew must keep Dr. Chen alive and get aboard before Turn 5 when Corp AV-4 searchlights sweep the pier!",
        retreat_morale="If Razor-Jaw drops to Seriously Wounded or loses his Sandevistan, surviving Iron-Jacks scatter on their bikes.",
        non_combat_resolution="A daring Face/Fixer can trigger a Facedown (Cool + Reputation + 1d10) or hand over a fake encrypted shard (DV17 Acting + Forgery) to stall Razor-Jaw while the boat pulls up!",
        units=[
            EncounterUnit(id="u_3", npc_id="npc_razorjaw", name="Kovacs 'Razor-Jaw' Drek", tier="Mini-Boss", quantity=1, role_in_fight="Shock Assault Boss"),
            EncounterUnit(id="u_4", npc_id="npc_bikers", name="Maelstrom Iron-Jack", tier="Mook", quantity=3, role_in_fight="Flanking Melee Rush"),
        ],
    )

    random_encounters = [
        RandomEncounterEntry(id="re_1", roll_range="1-2", title="Precinct #3 Drone Sweep", time_of_day="Evening", threat_rating="Moderate", description="Two Zhirafa patrol drones scan open-carry weapons along Kabuki skybridge. Conceal gear (DV13) or detour through alleys.", stat_reference="Mini Air Drone (p. 213)"),
        RandomEncounterEntry(id="re_2", roll_range="3-4", title="Piranhas Smash-Party Spillover", time_of_day="Evening", threat_rating="Moderate", description="Rowdy party gangers block the street around a booming sound truck; great cover to shake a tail, or a sudden fistfight.", stat_reference="Boostergangers (p. 412)"),
        RandomEncounterEntry(id="re_3", roll_range="5-6", title="REO Meatwagon Scav Ambush", time_of_day="Midnight", threat_rating="Combat", description="A beaten ambulance idles in a Little China alley waiting to 'meat-jump' anyone bleeding out.", stat_reference="Bodyguards (p. 412)"),
    ]

    # Handouts (Screamsheet + Agent Chat + Corp Memo!)
    hnd_scream = Handout(
        id="hnd_scream",
        title="Night City Today — Biotech Breakthrough & Dock Disappearances",
        handout_type="screamsheet",
        player_facing=True,
        masthead="NIGHT CITY TODAY",
        timestamp="11:42 PM",
        active_tab="TECH",
        articles=[
            ScreamsheetArticle(
                id="art_1",
                headline="BIODYNE CELEBRATES 'ORCHID' NEURO-REHAB TRIALS",
                byline="by Jackie McGee",
                body=(
                    "Biotechnica subsidiary BioDyne unveiled preliminary findings today from its Watson outpatient clinic, claiming its experimental "
                    "neural-scaffold implant can cut cyberpsychosis therapy costs in half. Notably absent from the press briefing was lead researcher "
                    "Dr. Maya Chen, whom corporate spokespeople described as 'taking a well-earned private sabbatical at an undisclosed company retreat.' "
                    "Street sources near Kabuki report armed corporate vans making late-night deliveries to BioDyne Sub-Clinic #14 all week."
                ),
                links=["Biotechnica Stock Climbs 4%", "Cyberpsychosis Clinics Overwhelmed in Watson", "Where is Dr. Maya Chen?"],
            ),
            ScreamsheetArticle(
                id="art_2",
                headline="MAELSTROM 'IRON-JACKS' RAID CARGO BARGES ON PIER 9",
                byline="by Jericho Hunt",
                body=(
                    "Dockworkers along the Little China waterfront are demanding private security after a heavily chromed Maelstrom splinter cell "
                    "calling themselves the Iron-Jacks hijacked two Night Market containers last night. Eyewitnesses describe a towering Solo with a "
                    "chrome jaw leading the raid on boosted bikes. NCPD Precinct #1 declined comment, noting Pier 9 falls inside Combat Zone jurisdiction."
                ),
                links=["Pier 9 Shipping Halted", "Who Supplies Maelstrom's New Hardware?"],
            ),
        ],
        sidebar_ad_title="KUROI'S 24/7 SYNTH-UDON — KABUKI",
        sidebar_ad_body="REAL* SOY BROTH! (*94% Kibble-Derived) • NO QUESTIONS ASKED • NO CAMERAS IN BACK BOOTHS • 10eb A BOWL!",
        gm_note="Hand this Screamsheet to the Crew BEFORE the Meet so observant players notice both Dr. Chen's 'sabbatical' and the Iron-Jacks active near Pier 9!",
    )

    hnd_chat = Handout(
        id="hnd_chat",
        title="Encrypted ZChat — 'Chrome' Vance Briefing",
        handout_type="agent_chat",
        player_facing=True,
        chat_channel="ZCHAT // BURNER-449-KABUKI [E2E]",
        messages=[
            ChatMessage(sender="CHROME VANCE", time="22:51", text="Got a hot extraction in Watson. 1,000eb per head. Clean work, fast turnaround.", is_incoming=True),
            ChatMessage(sender="CREW", time="22:52", text="Corp target? Who's bleeding?", is_incoming=False),
            ChatMessage(sender="CHROME VANCE", time="22:53", text="BioDyne Sub-Clinic #14. Doc inside wants out before midnight transfer. Bring a Netrunner if you like staying un-perforated.", is_incoming=True),
            ChatMessage(sender="CHROME VANCE", time="22:54", text="Kuroi's Udon. Back booth. 30 minutes. Don't bring tails.", is_incoming=True),
        ],
        gm_note="Send to players as the immediate Hook ping on their Agents.",
    )

    hnd_memo = Handout(
        id="hnd_memo",
        title="Leaked File: PROJECT ORCHID // INTERNAL DIRECTIVE 9-B",
        handout_type="corp_memo",
        player_facing=True,
        doc_classification="BIODYNE BLACK-LEVEL // EYES ONLY",
        doc_from="Director M. Vance-Keller, Special Projects",
        doc_to="Sgt. E. Rourke, Sub-Clinic #14 Security",
        doc_date="2045-10-19",
        doc_subject="ASSET 'ORCHID' CONTAINMENT & SUB-SERVER PROTOCOL",
        doc_body=(
            "1. Subject M. CHEN remains under chemical restraint in Cryo-Ward 2B pending 0300 AV transfer to Executive Zone Lab.\n"
            "2. Subdermal GPS Beacon #44-C confirmed active in subject's left wrist. DO NOT notify clinical nurses.\n"
            "3. Weaponized stress-inversion firmware is archived exclusively on LOCAL SUBNET FLOOR 5. Maintain airgap.\n"
            "4. Lethal force authorized against all unauthorized entrants. Preserve subject's spinal column intact—rest of body expendable."
        ),
        gm_note="Players discover this document if they crack Floor 5 of the NET Architecture or search Sgt. Rourke's secure tablet!",
    )

    # Beat Chart (8 Beats with branching Stealth vs Ambush + Fail Forward!)
    b1 = BeatNode(
        id="beat_1", type="hook", subtype="Fixer Contract / Screamsheet",
        title="The Meet at Kuroi's Udon", duration_minutes=30, x=80, y=220,
        summary="Vance hires the Crew to extract Dr. Maya Chen from BioDyne Sub-Clinic #14 before 0300.",
        read_aloud="Steam fogs the storefront window as Vance taps a flickering holo-blueprint onto the booth table. 'Four hours until BioDyne ships Dr. Maya Chen up to the Executive Zone forever. Pull her out breathing, deliver her to Pier 9, and walk away with a thousand eddies each—plus five hundred bonus if nobody makes the morning Screamsheets.'",
        gm_notes="Hand out the **Night City Today Screamsheet** and **ZChat log**. Let the Fixer or Face negotiate (DV15 Trading bumps advance to 200eb/PC or secures 1 stolen BioDyne visitor pass). Establish the ticking midnight deadline.",
        fail_forward="If PCs refuse the pay, Vance reveals Dr. Chen previously saved one PC's contact/Lifepath friend—or raises payout to 1,250eb with a Night Market voucher.",
        clues=["Transfer happens at 03:00 via Corporate AV-4.", "Sub-Clinic #14 has a 6-floor local NET Architecture.", "Pier 9 is the extraction drop point."],
        skill_checks=[
            SkillCheck(skill="Perception", dv=15, context="Scanning the wet street outside Kuroi's", success_text="Spot a Maelstrom chrome-eyed scout photographing the Crew from an alley!", failure_text="Maelstrom tags the Crew's car; tick Maelstrom Intercept Clock +1."),
            SkillCheck(skill="Human Perception", dv=13, context="Reading Vance's poker face", success_text="He's being honest about the money, but he's nervous about rival bidders.", failure_text="Vance seems cool and unreadable."),
            SkillCheck(skill="Trading", dv=15, context="Negotiating hazard pay or gear", success_text="Vance throws in 200eb upfront per PC OR a fake BioDyne contractor badge.", failure_text="Standard 1,000eb payout stands."),
        ],
        linked_npc_ids=["npc_vance"],
        linked_location_ids=["loc_noodle"],
        linked_handout_ids=["hnd_scream", "hnd_chat"],
        linked_clock_ids=["clk_maelstrom"],
    )

    b2 = BeatNode(
        id="beat_2", type="development", subtype="Legwork & Recon",
        title="Casing BioDyne Sub-Clinic #14", duration_minutes=30, x=380, y=220,
        summary="The Crew scouts Sub-Clinic #14, discovers entry routes, patrol shifts, and weak points.",
        read_aloud="Sodium floodlights buzz in the drizzle above BioDyne's cinderblock shell. Through rain-streaked optics, you spot two bored Corp-Sec guards trading smokes by the loading dock while a dome camera pivots with mechanical precision.",
        gm_notes="Reward creative prep! Give the Crew three clear infiltration paths: (A) Social Bluff through Reception using forged/stolen credentials, (B) Stealth infiltration via the Flooded Utility Culvert or Rooftop HVAC, or (C) Fast aggressive breach. Remind the Netrunner they can jack in at the reception desk or outside the Cryo-Ward.",
        fail_forward="If the Crew trips a street camera during recon, don't shut the clinic down—tick Lockdown Clock +1 and trigger Beat 3 (Street Ambush) as Maelstrom decides to hit them before they go inside!",
        clues=["Guard shift swaps every 20 minutes; 40-second camera blind spot at the loading bay.", "Flooded drainage culvert leads directly to Basement B1 (DV15 Pick Lock).", "A clinic nurse takes smoke breaks in the alley—easily bribed or pickpocketed for an RFID badge."],
        skill_checks=[
            SkillCheck(skill="Stealth", dv=13, context="Scouting the perimeter unseen", success_text="Map patrol routes & spot the nurse's RFID lanyard.", failure_text="Loading dock guard notices movement; Lockdown Clock +1."),
            SkillCheck(skill="Electronics/Security Tech", dv=15, context="Inspecting exterior lock & camera sweep", success_text="Identify the 6-second camera blind spot and loopable junction box.", failure_text="Static noise—can't bypass remotely without a Netrun."),
            SkillCheck(skill="Streetwise", dv=13, context="Asking Kabuki locals about BioDyne", success_text="Learn Maelstrom Iron-Jacks have been watching this clinic since yesterday.", failure_text="Locals keep their heads down and mutter about Corp thugs."),
        ],
        linked_npc_ids=["npc_guards"],
        linked_location_ids=["loc_clinic"],
        linked_clock_ids=["clk_lockdown", "clk_maelstrom"],
    )

    b3 = BeatNode(
        id="beat_3", type="cliffhanger", subtype="Ambush",
        title="Alley Tail: Iron-Jacks Strike", duration_minutes=30, x=680, y=90,
        summary="Maelstrom bikers box the Crew in a rain-slick Kabuki side alley before or during entry.",
        read_aloud="Engine revving echoes off wet concrete. Three matte-black street bikes cut across both ends of the alley, crimson cybereyes glowing through the mist. 'Vance's little errand runners!' one snarls, popping Wolvers. 'Give us the clinic blueprints and keep your lungs!'",
        gm_notes="Play this high-tempo skirmish if the Crew didn't spot the Kabuki scout or failed recon stealth! Keep it punchy: 3 Maelstrom Iron-Jacks (3-Goon CN +10). If PCs down two of them, the third pops smoke and retreats to warn Razor-Jaw at the docks.",
        fail_forward="Even if the Crew loses or flees, they escape into the clinic's drainage culvert—leaving Maelstrom aware of their exact target.",
        clues=["A downed ganger's Agent carries a voice clip from Razor-Jaw: 'Watch Pier 9 too—Vance always moves cargo by water.'"],
        skill_checks=[
            SkillCheck(skill="Perception", dv=15, context="Hearing the throttles before bikes enter alley", success_text="Crew avoids Ambush surprise round!", failure_text="Iron-Jacks get 1 free opening ambush attack."),
            SkillCheck(skill="Interrogation", dv=13, context="Questioning a captured ganger", success_text="Reveals Razor-Jaw plans to ambush the Crew at Pier 9!", failure_text="Ganger laughs bloodily through his chrome teeth."),
        ],
        linked_npc_ids=["npc_bikers"],
        linked_location_ids=["loc_clinic"],
        linked_clock_ids=["clk_maelstrom"],
    )

    b4 = BeatNode(
        id="beat_4", type="cliffhanger", subtype="NET Run Under Fire",
        title="Breaching Sub-Clinic #14", duration_minutes=45, x=680, y=340,
        summary="Dual-track infiltration: Netrunner dives the 6-floor subnet while Meatspace team bypasses Sgt. Rourke.",
        read_aloud="Cold fluorescent light hums overhead. Down the sterile white hall, a ceiling-mounted Heavy SMG turret swivels with an audible servo whine, its red targeting laser painting the doorway to Cryo-Ward 2B.",
        gm_notes="Peak Cyberpunk RED split-screen action! Switch between the Netrunner diving the **BioDyne Subnet** (Hellhound, Killer, Imp Demon, Turret Control Node) and the physical Crew dealing with Sgt. Rourke and 2 Security Operatives. If the Netrunner hijacks the Turret or Loops Cameras, let Meatspace immediately feel the payoff!",
        fail_forward="If combat gets brutal or Lockdown hits 6/6, Dr. Chen activates an emergency fire-suppression foam burst from inside Bay 2B—blinding guards for 1 round and opening a side hatch to the service stairs!",
        clues=["Sgt. Rourke's locker holds the Floor 2 Password and Internal Directive 9-B."],
        skill_checks=[
            SkillCheck(skill="Pick Lock", dv=15, context="Bypassing Cryo-Ward emergency bulkhead", success_text="Door hisses open silently without alerting the Imp Demon.", failure_text="Magnetic lock sparks; Lockdown Clock +1."),
            SkillCheck(skill="Acting", dv=15, context="Bluffing Corp-Sec in stolen badges", success_text="Guards wave the Crew straight toward Ward 2B.", failure_text="Sgt. Rourke demands today's verbal countersign—roll Initiative!"),
        ],
        linked_npc_ids=["npc_guards", "npc_rourke"],
        linked_location_ids=["loc_clinic"],
        linked_net_ids=["net_biodyne"],
        linked_encounter_ids=["enc_clinic"],
        linked_clock_ids=["clk_lockdown"],
    )

    b5 = BeatNode(
        id="beat_5", type="development", subtype="Personal Stake",
        title="The Orchid Dilemma", duration_minutes=30, x=990, y=220,
        summary="Dr. Chen reveals BioDyne weaponized her work—and refuses to leave without purging Floor 5 (plus her wrist tracker!).",
        read_aloud="Dr. Chen rips the IV drip from her arm, eyes wide and frantic. 'You don't understand—they inverted my neural stabilizer! The weaponized firmware is sitting on Floor 5 of the local server right now. Five more minutes to wipe it—or let them mass-produce cyberpsychosis!'",
        gm_notes="Classic Cyberpunk moral & tactical dilemma! Give the players **Internal Directive 9-B** if they cracked Floor 5 or looted Rourke. Also let a Medtech or Tech spot the **subdermal GPS tracker** in Chen's left wrist (DV15 Cybertech or First Aid/Paramedic). Purging Floor 5 takes 1 more tense minute (Lockdown +1) OR copying the data lets a greedy Crew sell it for 1,000eb extra!",
        fail_forward="If the Crew refuses to wait and drags Chen out, she reluctantly complies but withholds her secret shortcut out of the perimeter; if they miss the wrist tracker, a Corp AV-4 shows up during the Climax!",
        clues=["BioDyne's wrist GPS tracker pings every 90 seconds unless excised or jammed.", "Floor 5 holds the only airgapped copy of Project Orchid's weaponized firmware."],
        skill_checks=[
            SkillCheck(skill="Cybertech", dv=15, context="Scanning Dr. Chen for corp trackers", success_text="Find & safely cut out the subdermal GPS beacon in her wrist!", failure_text="Tracker stays active—BioDyne traces them toward Pier 9."),
            SkillCheck(skill="Persuasion", dv=15, context="Convincing Chen to move immediately", success_text="Chen agrees to trust the Crew's plan without causing a scene.", failure_text="Chen stalls for precious seconds trying to smash a terminal."),
        ],
        linked_npc_ids=["npc_chen"],
        linked_location_ids=["loc_clinic"],
        linked_net_ids=["net_biodyne"],
        linked_handout_ids=["hnd_memo"],
    )

    b6 = BeatNode(
        id="beat_6", type="cliffhanger", subtype="Chase",
        title="Midnight Sprint to Pier 9", duration_minutes=30, x=1290, y=220,
        summary="High-speed escape through flooded Watson streets toward Little China docks as sirens wail.",
        read_aloud="Rain hammers the windshield as red-and-blue strobes reflect off concrete overpasses behind you. Your Agent buzzes—Vance: 'Boat hits Pier 9 in four minutes. Don't bring company!'",
        gm_notes="Keep this fast and cinematic (3 quick rounds of Drive Land Vehicle / Nomad Moto / Streetwise shortcuts). Let the Nomad shine! If Chen's tracker wasn't disabled, a Corp Fast-Response van tries to ram them; otherwise they dodge an NCPD roadblock.",
        fail_forward="If their getaway vehicle gets totaled, they crash just two blocks from Pier 9 and must sprint the last 100 meters through container yards on foot—arriving out of breath with 1 round less prep time.",
        clues=["Short-range scanner picks up multiple bike engines idling ahead at Pier 9."],
        skill_checks=[
            SkillCheck(skill="Drive Land Vehicle", dv=15, context="Power-sliding through flooded Kabuki underpass", success_text="Shake the corporate pursuit van cleanly—arrive at Pier 9 with 1 round to set positions!", failure_text="Tire shredded or bumper clipped; Crew arrives hot right as Maelstrom closes in."),
        ],
        linked_location_ids=["loc_helipad"],
    )

    b7 = BeatNode(
        id="beat_7", type="climax", subtype="Final Battle",
        title="Showdown on Pier 9", duration_minutes=45, x=1590, y=220,
        summary="Razor-Jaw and his Iron-Jacks ambush the extraction pier; hold the dock until Vance's boat pulls away!",
        read_aloud="The Nomad skiff's diesel thrums out of the fog—thirty meters from the pier. Floodlights snap on from atop the rusted crane, blinding you in white glare. Razor-Jaw steps from behind a shipping container, chrome jaw gleaming, racking an incendiary shell into his shotgun. 'End of the line, choombas!'",
        gm_notes="Run **Showdown at Pier 9** encounter! Remind players the objective isn't necessarily killing everyone—it's getting Dr. Chen onto Vance's boat alive on Turn 3–4! Highlight the overhead **crane electromagnet** (DV13 Electronics/Security Tech to drop a scrap container onto Razor-Jaw or his cover) and let a Face attempt a tense **Facedown** if they want to bluff!",
        fail_forward="If the Crew is on the ropes by Turn 4, Vance's boat gunner opens up with a pintle-mounted heavy machine gun (suppressive fire), forcing Maelstrom into cover long enough for a desperate leap onto the deck!",
        clues=["Razor-Jaw's Sandevistan coolant line is visibly glowing red behind his right shoulder."],
        skill_checks=[
            SkillCheck(skill="Electronics/Security Tech", dv=13, context="Triggering the overhead crane electromagnet", success_text="2-ton steel crate slams down—6d6 crush damage in a 4m radius!", failure_text="Rusted breaker sparks—takes 1 extra action to re-prime."),
            SkillCheck(skill="Athletics", dv=13, context="Leaping onto the pulling-away Nomad skiff under fire", success_text="Clean heroic landing on the wet deck!", failure_text="Grab the gunwale—teammate must haul you up."),
        ],
        linked_npc_ids=["npc_razorjaw", "npc_bikers", "npc_chen"],
        linked_location_ids=["loc_helipad"],
        linked_encounter_ids=["enc_pier"],
    )

    b8 = BeatNode(
        id="beat_8", type="resolution", subtype="Greater Threat",
        title="Harbor Fog & Fallout", duration_minutes=30, x=1890, y=220,
        summary="Vance pays out eddies on the bay, Dr. Chen vanishes into Europe, and BioDyne's Director vows revenge.",
        read_aloud="Out past the breakwater, Night City glows like a bruised neon furnace beneath the crimson clouds. Vance transfers encrypted credit chips onto your Agents with a tight grin. 'Solid chrome work, chooms. Lay low a few days—Biotechnica's already scrubbing Sub-Clinic #14 off the Data Pool.'",
        gm_notes="Pay out Base Contract + Bonuses (stealth bonus, firmware wipe bonus, or data sale). Award **40–60 Improvement Points** using the Playstyle IP Table. Drop the **Greater Threat** sequel hook: Director Vance-Keller recovers security stills of one PC's face—or a Media contacts the Crew wanting to publish Project Orchid!",
        fail_forward="Even if Dr. Chen was killed or captured, Vance pays 300eb hazard stipend if they brought back the Floor 5 firmware—and Biotechnica still puts a discreet bounty on the Crew.",
        clues=["Next morning's Screamsheet reports a 'gas leak fire' at Sub-Clinic #14—a blatant Corp cover-up."],
        linked_npc_ids=["npc_vance", "npc_chen"],
    )

    edges = [
        BeatEdge(id="e_1", source="beat_1", target="beat_2", label="Accept Contract", style="main"),
        BeatEdge(id="e_2", source="beat_2", target="beat_3", label="Spotted / Maelstrom Clock", style="fail_forward"),
        BeatEdge(id="e_3", source="beat_2", target="beat_4", label="Clean Entry / Bluff", style="branch"),
        BeatEdge(id="e_4", source="beat_3", target="beat_4", label="Shake Gangers & Enter", style="main"),
        BeatEdge(id="e_5", source="beat_4", target="beat_5", label="Reach Cryo-Ward 2B", style="main"),
        BeatEdge(id="e_6", source="beat_5", target="beat_6", label="Evacuate Clinic", style="main"),
        BeatEdge(id="e_7", source="beat_6", target="beat_7", label="Arrive at Pier 9", style="main"),
        BeatEdge(id="e_8", source="beat_7", target="beat_8", label="Board Skiff & Escape", style="main"),
    ]

    ep1 = Episode(
        id="ep_redline",
        number=1,
        title="Redline Extraction",
        subtitle="Full 4-Hour Night City Screamsheet Gig",
        episode_type="gig",
        status="final",
        synopsis="Extract Biotechnica neuro-researcher Dr. Maya Chen from BioDyne Sub-Clinic #14 in Watson and deliver her to Pier 9 before corporate killers—or a cybered-up Maelstrom splinter cell—claim her spine.",
        gm_prep_notes="Print or share the Night City Today Screamsheet and ZChat briefing at session start. Keep the Lockdown and Maelstrom Clocks visible on the table to drive relentless pace!",
        opening_read_aloud="The Time of the Red never sleeps, and neither does Watson. Acid rain hisses against flickering neon kanji as your Agent chimes with an encrypted ZChat from Chrome Vance...",
        pay_tier="typical",
        custom_pay_eb=1000,
        beat_chart=BeatChart(nodes=[b1, b2, b3, b4, b5, b6, b7, b8], edges=edges, layout_direction="LR"),
    )

    rewards = RewardsAndAftermath(
        job_tier="Typical (1,000eb)",
        base_payout_per_pc=1000,
        advance_eb=200,
        bonus_payouts="+500eb/PC No-Alarm Stealth Bonus from Vance; +500eb/PC if Crew purges Floor 5 for Dr. Chen (or +1,000eb total if sold to a rival Media/Corp).",
        fixer_cut_notes="Vance already factored his 15% agency cut into the client fee—the 1,000eb per head is clean net pay.",
        loot_items=[
            LootItem(name="Sgt. Rourke's Standard Assault Rifle", category="Weapon", price_category="Expensive (500eb)", location_or_holder="Sub-Clinic #14 Security Hub", notes="25-round mag, reliable corp issue"),
            LootItem(name="Razor-Jaw's Excellent Cyber-Cleaver", category="Weapon", price_category="Expensive (500eb)", location_or_holder="Pier 9 (Razor-Jaw)", notes="Heavy Melee 3d6, +1 Attack"),
            LootItem(name="Project Orchid Weaponization Data Shard", category="Data / Intel", price_category="Very Expensive (1,000eb)", location_or_holder="NET Architecture Floor 5", notes="Valuable to Medias (Bes Isis / Fiona Hayes) or rival Corps"),
            LootItem(name="BioDyne Master RFID Keycard", category="Gear", price_category="Premium (100eb)", location_or_holder="Sgt. Rourke", notes="Deactivated 24h after raid, useful immediately"),
        ],
        recommended_ip_min=40,
        recommended_ip_max=60,
        ip_warrior_note="50-60 IP for exploiting the Pier 9 crane electromagnet or neutralizing Razor-Jaw's Sandevistan coolant line.",
        ip_socializer_note="40-50 IP for coordinating the split Meatspace/NET breach or bluffing BioDyne security.",
        ip_explorer_note="50-60 IP for uncovering Project Orchid's true purpose on Floor 5 and detecting Chen's subdermal wrist tracker.",
        ip_roleplayer_note="50-60 IP for honoring Dr. Chen's plea to wipe the data at personal risk rather than just grabbing the cash.",
        reputation_events="+1 Reputation in Watson/Kabuki if delivered cleanly; +2 Reputation if Razor-Jaw is defeated publicly on Pier 9.",
        consequences_success="Chrome Vance becomes a loyal Fixer contact (access to Expensive/Very Expensive Night Market gear). Biotechnica quietly opens a file on the Crew.",
        consequences_failure="Maelstrom Iron-Jacks flood Kabuki with military-grade cyberpsychosis tech; Vance's trust cools until the Crew makes it right.",
        sequel_hooks="Three weeks later, a surviving copy of Project Orchid surfaces in a Night City University lab—or Director Vance-Keller hires a Danger Girl PI to track down whoever hit Sub-Clinic #14!",
    )

    return AdventureProject(
        id="adv_redline_extraction",
        title="REDLINE EXTRACTION",
        subtitle="A High-Stakes Night City Extraction Gig for Cyberpunk RED",
        author="Night City Studio Sample",
        version="v1.0",
        adventure_format="oneshot_screamsheet",
        genre_tags=["Extraction", "Caper / Heist", "NET Run", "Corporate Espionage"],
        team_archetype="Mercenaries / Caper Crew",
        party_size=4,
        recommended_rank="Starting Edgerunners (Role Rank 4)",
        primary_zone="Rebuilding Urban Center",
        primary_district="Watson Development (Kabuki)",
        year_setting="Night City, 2045 (Time of the Red)",
        content_warnings="Cyberpunk gunplay, corporate human experimentation, cyberpsychosis themes.",
        cover_image="./img/cover_redline.webp",
        tagline="Four hours until BioDyne erases a whistleblower. One clinic, six floors of Black ICE, and a pack of Maelstrom sharks waiting on the pier.",
        player_pitch="Fixer 'Chrome' Vance needs a deniable crew tonight. A top cyber-neurologist wants out of a locked-down Biotechnica black-clinic in Watson before her 03:00 transfer. Get her out alive, get her to Pier 9, and collect 1,000eb each.",
        rest_of_the_story=(
            "Dr. Maya Chen invented a neural scaffold to cure cyberpsychosis, but BioDyne Director Marcus Vance-Keller secretly inverted her firmware into a weapon "
            "that triggers controllable cyberpsychosis. Chen leaked a distress call to Vance. Unknown to Vance, a Maelstrom splinter gang (the Iron-Jacks, led by Razor-Jaw) "
            "bribed a clinic orderly and plans to hijack Chen's prototype spine implant at the docks to auction it at a Midnight Market!"
        ),
        hub_and_campaign_frame="Designed as a punchy 4-hour standalone Screamsheet One-Shot, or as the explosive opening Gig of a Watson/Biotechnica conspiracy campaign.",
        lifepath_hooks=(
            "• ENEMY: Swap Razor-Jaw or Sgt. Rourke for a PC's rolled Lifepath Enemy!\n"
            "• FRIEND / MENTOR: Dr. Chen once performed pro-bono cyberware therapy for a PC's sibling or lover.\n"
            "• CORPORATE PAST: An Exec or Medtech PC previously interned at Biotechnica and recognizes Project Orchid's cipher."
        ),
        role_spotlights=[
            RoleSpotlight(role="Solo", hook_or_moment="Holds the Pier 9 chokepoint against Razor-Jaw's Sandevistan charge."),
            RoleSpotlight(role="Netrunner", hook_or_moment="Dives the 6-floor BioDyne Subnet to hijack the Cryo-Ward Turret & wipe Floor 5."),
            RoleSpotlight(role="Tech", hook_or_moment="Bypasses the culvert bulkhead, excises Chen's wrist tracker, or drops the Pier 9 crane magnet."),
            RoleSpotlight(role="Medtech", hook_or_moment="Counteracts Chen's sedatives, detects the subdermal tracker, patches Trauma mid-escape."),
            RoleSpotlight(role="Fixer", hook_or_moment="Negotiates upfront gear/hazard bonus with Chrome Vance and knows Iron-Jacks turf."),
            RoleSpotlight(role="Rockerboy", hook_or_moment="Stalls Razor-Jaw with a dramatic Pier 9 Facedown or rallies Kabuki street onlookers to block Corp-Sec."),
            RoleSpotlight(role="Media", hook_or_moment="Publishes Internal Directive 9-B on the Data Pool to shatter BioDyne's stock price."),
            RoleSpotlight(role="Exec", hook_or_moment="Bluffs straight past BioDyne Reception posing as a Biotechnica Compliance Auditor."),
            RoleSpotlight(role="Lawman", hook_or_moment="Runs plate checks on the unmarked vans or diverts Precinct #3 patrols during the chase."),
            RoleSpotlight(role="Nomad", hook_or_moment="Drives the midnight getaway through flooded Watson streets and coordinates the Nomad skiff."),
        ],
        atmosphere_mood="Relentless red-tinted drizzle, neon kanji reflecting in oil puddles, sterile buzzing clinic whites contrasting violently with rusted orange harbor iron. Soundtrack: dark industrial synthwave & distorted bass.",
        episodes=[ep1],
        locations=[loc_noodle, loc_clinic, loc_helipad],
        npcs=[npc_vance, npc_chen, npc_guards, npc_rourke, npc_bikers, npc_razorjaw],
        encounters=[enc_clinic, enc_pier],
        random_encounters=random_encounters,
        net_architectures=[net_biodyne],
        factions=[fac_biodyne, fac_maelstrom, fac_vance],
        clocks=[clk_lockdown, clk_maelstrom],
        handouts=[hnd_scream, hnd_chat, hnd_memo],
        rewards=rewards,
        pdf_options=PdfOptions(theme="official_red", cover_motif="skyline"),
        live_session=LiveSessionState(
            session_number=1,
            session_title="Session 1: Redline Extraction",
            in_game_time="2045-10-19 // 22:55 (Night)",
            weather="Red-Tinted Acid Drizzle",
            active_episode_id="ep_redline",
            active_beat_id="beat_1",
            active_location_id="loc_noodle",
            crew=[
                CrewMember(id="pc_1", handle="Kestrel", player_name="Player 1", role="Solo", role_rank=4, playstyle="Warrior", ref=8, body=7, will=6, move=6, emp=4, luck_max=5, luck_current=5, hp_max=45, hp_current=45, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=60, humanity_current=42, reputation=2, eurobucks=450, weapons_summary="Assault Rifle (5d6), Very Heavy Pistol (4d6), Wolvers (3d6)", lifepath_note="Former Militech contractor; Sgt. Rourke recognizes their callsign.", portrait_image="./img/portrait_solo.webp"),
                CrewMember(id="pc_2", handle="Zero-Day", player_name="Player 2", role="Netrunner", role_rank=4, playstyle="Explorer", ref=6, body=4, will=7, move=6, emp=6, luck_max=6, luck_current=6, hp_max=40, hp_current=40, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=60, humanity_current=48, reputation=1, eurobucks=320, weapons_summary="Heavy Pistol (3d6, ROF 2), Cyberdeck (Sword, Armor, Banhammer, Speedy Gonzalvez)", lifepath_note="Tracked BioDyne subnet chatter before Vance even called.", portrait_image="./img/portrait_netrunner.webp"),
                CrewMember(id="pc_3", handle="Spanner", player_name="Player 3", role="Tech", role_rank=4, playstyle="Socializer", ref=6, body=6, will=6, move=5, emp=6, luck_max=6, luck_current=6, hp_max=40, hp_current=40, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=60, humanity_current=50, reputation=1, eurobucks=580, weapons_summary="Shotgun (5d6), Techtool, Grapple Gun, EMP Microwaver", lifepath_note="Dr. Maya Chen once patched their sister's neural link pro bono.", portrait_image="./img/portrait_corp.webp"),
                CrewMember(id="pc_4", handle="Silk", player_name="Player 4", role="Fixer", role_rank=4, playstyle="Roleplayer", ref=6, body=5, will=6, move=6, emp=8, luck_max=7, luck_current=7, hp_max=40, hp_current=40, head_sp_max=7, head_sp=7, body_sp_max=11, body_sp=11, humanity_max=80, humanity_current=72, reputation=3, eurobucks=900, weapons_summary="Excellent Heavy Pistol (3d6, +1 Atk), Concealed Blade (2d6)", lifepath_note="Owes Chrome Vance a quiet favor from a Watson Night Market deal.", portrait_image="./img/portrait_fixer.webp"),
            ],
        ),
    )


def build_ashes_of_the_glen() -> AdventureProject:
    """Multi-Episode Sandbox / Mini-Campaign demonstrating full campaign tools."""
    loc_kettle = Location(
        id="loc_kettle",
        name="The Copper Kettle (Campaign Hub Bar)",
        zone_type="Rebuilding Urban Center",
        district="The Glen",
        threat_rating="Moderate",
        location_role="Campaign Hub & Safehouse",
        read_aloud="Wedged between a gleaming new Glen courthouse and the razor-wire fence of the Old Combat Zone, The Copper Kettle glows warm amber against the smog. Inside, retired solos, local techs, and off-duty paramedics trade rumors over synth-bourbon while owner Mama Rosa polishes a chrome tap.",
        description="A beloved neighborhood anchor bar and basement community clinic serving the border block between The Glen and the Combat Zone.",
        security_details="Reinforced shutters, Mama Rosa's shotgun, regular patrons who pack heat. Neutral ground respected by locals.",
        response_time="1d10 rounds (Precinct #1 patrols the Glen side, ignores the Zone side)",
        entry_exit_points="Front blast door, basement clinic tunnel linking to an old NCART maintenance shaft.",
        gm_secrets="Continental Brands' shell real-estate company 'Apex Civic Renewal' wants to condemn the whole block and clear it for luxury megabuilding towers.",
    )

    loc_substation = Location(
        id="loc_substation",
        name="NC-44 Municipal Power Substation",
        zone_type="Combat Zones",
        district="Old Combat Zone",
        threat_rating="Combat",
        location_role="Episode 2 Mission Site",
        read_aloud="Arcing blue sparks dance across corroded copper busbars inside the chain-link perimeter of Substation 44. Someone spray-painted Red Chrome Legion stencils across the transformer housings—right over fresh Continental Brands contractor seals.",
        description="The aging grid node feeding power to The Copper Kettle's entire residential block.",
        security_details="Red Chrome Legion thugs on perimeter; 4-floor Basic NET Architecture controlling breaker relays.",
        response_time="None (Combat Zone border)",
        entry_exit_points="Cut fence gap on south side, utility tunnel from The Glen.",
    )

    fac_apex = Faction(
        id="fac_apex", name="Apex Civic Renewal (Continental Brands Front)", faction_type="Megacorp",
        turf="The Glen / Little Europe", leader="Exec Julian Mercer",
        resources="City Council zoning bribes, private security contractors, deniable gang payrolls.",
        goals="Drive property values to zero via engineered blackouts and gang terror, then buy the block for pennies.",
        crew_attitude="Suspicious",
        relations=[FactionRelation(target_faction="Red Chrome Legion (South Cell)", stance="Trade Partner", notes="Secretly pays Legion enforcers in military rifles to terrorize tenants.")],
    )
    fac_rcl = Faction(
        id="fac_rcl", name="Red Chrome Legion (South Cell)", faction_type="Boostergang",
        turf="Old Combat Zone Fringe", leader="Commander Vex",
        resources="Heavy Armorjack, Assault Rifles, armored van, extremist zealots.",
        goals="Expand territory into The Glen border and crush neighborhood resistance.",
        crew_attitude="Hostile",
    )
    fac_block = Faction(
        id="fac_block", name="4th Street Block Council", faction_type="Community / Reclaimers",
        turf="The Copper Kettle & 4th Street Tenements", leader="Mama Rosa & Doc Patel",
        resources="Local eyes on every rooftop, cheap repairs, safe beds to heal Critical Injuries, fierce loyalty.",
        goals="Keep the lights on, keep the block independent, survive gentrification.",
        crew_attitude="Allied",
    )

    clk_condemn = CountdownClock(
        id="clk_condemn", name="City Council Condemnation Vote", segments=8, filled=2,
        clock_type="Faction Scheme", faction_id="fac_apex",
        advance_trigger="Tick +1 after every Episode where Apex's public smear campaign or power outages go unchecked.",
        completion_outcome="Council declares 4th Street blighted; Corp bulldozers and Lazarus Security arrive with eviction warrants!",
    )
    clk_morale = CountdownClock(
        id="clk_morale", name="Neighborhood Solidarity & Defense", segments=6, filled=1,
        clock_type="Neighborhood", faction_id="fac_block",
        advance_trigger="Tick +1 each time the Crew protects locals, restores power, or wins an ally (e.g., 6th Street or Media scoop).",
        completion_outcome="The entire block turns out armed and organized for Episode 3—giving the Crew massive allies in the Finale!",
    )

    npc_rosa = NPC(
        id="npc_rosa", name="Mama Rosa Delgado", handle="Mama Rosa", tier="Contact / Ally", role="Fixer", role_rank=4,
        faction_id="fac_block", faction_name="4th Street Block Council", statblock_mode="narrative",
        hp=30, seriously_wounded=15, death_save=4, armor_name="Kevlar Apron", head_sp=0, body_sp=7,
        weapons=[NPCWeapon(name="Shotgun", damage="5d6", rof=1, ammo="4", quality="Standard")],
        skill_bases="Operator 4, Conversation 14, Human Perception 14, Local Expert (The Glen) 15, Persuasion 14, Streetwise 14, Shoulder Arms 10",
        appearance="Silver-braided matriarch with mechanical knuckles from her shipyard years and a smile that hides steel.",
        motivation="Protect her late husband's bar and the 300 working families living above 4th Street.",
        quotes="\"They bombed this city once and we stayed. Think a suit in a shiny tower scares me?\"",
        portrait_image="./img/portrait_fixer.webp",
    )

    npc_mercer = NPC(
        id="npc_mercer", name="Julian Mercer", handle="VP Renewal", tier="Boss", role="Exec", role_rank=6,
        faction_id="fac_apex", faction_name="Apex Civic Renewal", statblock_mode="full",
        stats=NPCStats(INT=8, REF=5, DEX=5, TECH=5, COOL=8, WILL=7, LUCK=0, MOVE=5, BODY=4, EMP=6),
        hp=40, seriously_wounded=20, death_save=4, armor_name="Light Armorjack Executive Suit", head_sp=0, body_sp=11,
        weapons=[NPCWeapon(name="Excellent Very Heavy Pistol", damage="4d6", rof=1, ammo="8", quality="Excellent")],
        skill_bases="Teamwork 6, Accounting 15, Bribery 16, Bureaucracy 16, Business 16, Persuasion 15, Human Perception 13, Handgun 10",
        cyberware_gear="Trauma Team Executive Card, Internal Agent, Encrypted Ledger Chip, 2 Corporate Bodyguards always nearby",
        motivation="Deliver the 4th Street land parcel ahead of Q4 to claim a Continental Brands board seat.",
        fears_weaknesses="Public proof linking Apex Civic Renewal's funds to Red Chrome Legion weapons destroys his career instantly.",
        portrait_image="./img/portrait_corp.webp",
    )

    npc_vex = NPC(
        id="npc_vex", name="Commander Vex", handle="Iron Vex", tier="Mini-Boss", role="Solo", role_rank=4,
        faction_id="fac_rcl", faction_name="Red Chrome Legion", statblock_mode="full",
        stats=NPCStats(INT=5, REF=8, DEX=6, TECH=4, COOL=6, WILL=6, LUCK=0, MOVE=6, BODY=8, EMP=3),
        hp=45, seriously_wounded=23, death_save=8, armor_name="Medium Armorjack (-2)", head_sp=13, body_sp=13,
        weapons=[
            NPCWeapon(name="Assault Rifle", damage="5d6", rof=1, ammo="25", quality="Standard"),
            NPCWeapon(name="Heavy Melee Mace", damage="3d6", rof=2, ammo="-", quality="Standard"),
        ],
        skill_bases="Combat Awareness 4, Autofire 13, Brawling 13, Evasion 12, Intimidation 14, Melee Weapon 14, Shoulder Arms 14, Tactics 11",
        cyberware_gear="Cyberarm, Kerenzikov Speedware, Military Radio, Encrypted Burner Phone from Julian Mercer",
        motivation="Rule the Glen border and crush anyone calling him a corporate lapdog.",
        portrait_image="./img/portrait_solo.webp",
    )

    # Episode 1 Beat Chart
    e1_nodes = [
        BeatNode(id="ag_e1_1", type="hook", subtype="Looming Threat", title="Shakedown at the Kettle", duration_minutes=30, x=80, y=200,
                 read_aloud="Glass shatters across the Copper Kettle's floorboards as a flare rolls under the jukebox. Outside, six Red Chrome Legion enforcers hammer the shutters with rifle butts.",
                 gm_notes="Opens right in the Hub! Crew defends Mama Rosa's patrons and learns the Legion suddenly has brand-new Militech-grade gear."),
        BeatNode(id="ag_e1_2", type="development", subtype="Clue", title="Serial Numbers Don't Lie", duration_minutes=30, x=380, y=200,
                 gm_notes="Inspecting dropped gear (Weaponstech DV13) or questioning a local Fixer reveals the rifles came off a bonded Corporate security pallet."),
        BeatNode(id="ag_e1_3", type="cliffhanger", subtype="Chase", title="Tail the Supply Van", duration_minutes=30, x=680, y=200,
                 gm_notes="Crew tracks a Legion resupply van through evening Glen traffic into an industrial lockup."),
        BeatNode(id="ag_e1_4", type="climax", subtype="Final Battle", title="Burn the Arms Cache", duration_minutes=45, x=980, y=200,
                 gm_notes="Raid the Legion warehouse; recover a shipping invoice signed by 'Apex Civic Renewal'."),
        BeatNode(id="ag_e1_5", type="resolution", subtype="Ending Cliffhanger", title="Lights Out on 4th", duration_minutes=30, x=1280, y=200,
                 gm_notes="As the Crew returns victorious to the Kettle, every streetlight on 4th Street dies simultaneously—setting up Episode 2!"),
    ]
    ep1 = Episode(
        id="ep_ag_1", number=1, title="Episode 1: Blood on the Shutters", subtitle="Defend The Copper Kettle & trace the Legion's guns",
        episode_type="gig", status="playtested",
        synopsis="Red Chrome Legion thugs armed with suspiciously clean corporate hardware try to burn out the Crew's home bar.",
        beat_chart=BeatChart(nodes=e1_nodes, edges=[
            BeatEdge(source="ag_e1_1", target="ag_e1_2", label="Drive Them Off", style="main"),
            BeatEdge(source="ag_e1_2", target="ag_e1_3", label="Spot Drop Truck", style="main"),
            BeatEdge(source="ag_e1_3", target="ag_e1_4", label="Locate Depot", style="main"),
            BeatEdge(source="ag_e1_4", target="ag_e1_5", label="Return to Block", style="main"),
        ]),
    )

    # Episode 2 Beat Chart
    e2_nodes = [
        BeatNode(id="ag_e2_1", type="hook", subtype="Crisis", title="Total Grid Blackout", duration_minutes=30, x=80, y=200,
                 gm_notes="Doc Patel's basement clinic backup batteries have 6 hours left; Substation 44 has been seized!"),
        BeatNode(id="ag_e2_2", type="development", subtype="Alliance", title="Bargain with Precinct #1 or 6th Street", duration_minutes=30, x=380, y=200,
                 gm_notes="Sandbox choice: Crew can recruit neighborhood allies, bribe a grid Tech, or go solo."),
        BeatNode(id="ag_e2_3", type="cliffhanger", subtype="NET Run Under Fire", title="Retake Substation 44", duration_minutes=45, x=680, y=200,
                 gm_notes="Hold off Commander Vex's scouts while the Netrunner/Tech resets the substation breakers and pulls Apex's remote sabotage logs!"),
        BeatNode(id="ag_e2_4", type="climax", subtype="Final Revelation", title="Mercer's Paper Trail", duration_minutes=30, x=980, y=200,
                 gm_notes="Decrypting the substation logs proves VP Julian Mercer personally authorized both the blackout and the Legion payoffs."),
        BeatNode(id="ag_e2_5", type="resolution", subtype="Greater Threat", title="Condemnation Hearing Set", duration_minutes=30, x=1280, y=200,
                 gm_notes="Power returns to 4th Street (+2 Solidarity Clock), but Mercer accelerates the City Council demolition vote to 48 hours!"),
    ]
    ep2 = Episode(
        id="ep_ag_2", number=2, title="Episode 2: Blackout on 4th", subtitle="Restore Substation 44 & expose Apex Civic Renewal",
        episode_type="gig", status="in_progress",
        synopsis="When an engineered blackout threatens the block's basement clinic, the Crew must storm Substation 44 and uncover Julian Mercer's conspiracy.",
        beat_chart=BeatChart(nodes=e2_nodes, edges=[
            BeatEdge(source="ag_e2_1", target="ag_e2_2", label="Assess Crisis", style="main"),
            BeatEdge(source="ag_e2_2", target="ag_e2_3", label="Move on Substation", style="main"),
            BeatEdge(source="ag_e2_3", target="ag_e2_4", label="Crack Relay Server", style="main"),
            BeatEdge(source="ag_e2_4", target="ag_e2_5", label="Restore Grid", style="main"),
        ]),
    )

    # Episode 3 Beat Chart
    e3_nodes = [
        BeatNode(id="ag_e3_1", type="hook", subtype="Play a Development", title="48 Hours to Demolition", duration_minutes=30, x=80, y=220,
                 gm_notes="Two paths to victory: crash Mercer's City Hall gala with live Media evidence, OR defend 4th Street directly against Commander Vex's final assault—or split the Crew and do BOTH!"),
        BeatNode(id="ag_e3_2", type="development", subtype="Secret Meeting", title="High-Society Heist at Apex Tower", duration_minutes=45, x=410, y=100,
                 gm_notes="Infiltrate Mercer's penthouse gala to steal his encrypted ledger chip and broadcast it live on Net54."),
        BeatNode(id="ag_e3_3", type="cliffhanger", subtype="Battle", title="Barricades at The Copper Kettle", duration_minutes=45, x=410, y=340,
                 gm_notes="Commander Vex rolls down 4th Street with an armored van—if Solidarity Clock is >= 4, locals rally to fight beside the Crew!"),
        BeatNode(id="ag_e3_4", type="climax", subtype="Final Battle", title="Fall of Apex & Iron Vex", duration_minutes=60, x=760, y=220,
                 gm_notes="Dual climax: Vex learns Mercer sold him out as a patsy; Mercer flees toward his AV-4 while the block erupts in roaring chaos!"),
        BeatNode(id="ag_e3_5", type="resolution", subtype="Happy Ending", title="Drinks on Mama Rosa", duration_minutes=30, x=1100, y=220,
                 gm_notes="4th Street stands free! City Council freezes the buyout, Crew gains legendary neighborhood Reputation, and a Continental Brands VP marks their file for Season 2."),
    ]
    ep3 = Episode(
        id="ep_ag_3", number=3, title="Episode 3: Burning Down the Block", subtitle="Campaign Finale — Gala Heist & Neighborhood Siege",
        episode_type="gig", status="draft",
        synopsis="With demolition bulldozers and Red Chrome Legion assault teams converging on 4th Street, the Crew executes a daring dual-front finale.",
        beat_chart=BeatChart(nodes=e3_nodes, edges=[
            BeatEdge(source="ag_e3_1", target="ag_e3_2", label="Social / Media Track", style="branch"),
            BeatEdge(source="ag_e3_1", target="ag_e3_3", label="Street Defense Track", style="main"),
            BeatEdge(source="ag_e3_2", target="ag_e3_4", label="Leak Exposes Mercer", style="branch"),
            BeatEdge(source="ag_e3_3", target="ag_e3_4", label="Hold the Line", style="main"),
            BeatEdge(source="ag_e3_4", target="ag_e3_5", label="Dawn Over The Glen", style="main"),
        ]),
    )

    # Master Campaign Arc Chart linking all 3 Episodes + Downtime!
    camp_nodes = [
        BeatNode(id="cmp_1", type="hook", subtype="Looming Threat", title="Ep 1: Blood on the Shutters", duration_minutes=210, x=80, y=210, linked_episode_id="ep_ag_1", summary="Defend The Copper Kettle & trace Legion weapons to Apex Civic Renewal."),
        BeatNode(id="cmp_2", type="downtime", subtype="Faction Clock Interlude", title="Downtime: Rent, Healing & Clocks", duration_minutes=30, x=390, y=210, summary="7 days downtime: Role Hustles, patch Critical Injuries, tick Condemnation & Solidarity Clocks."),
        BeatNode(id="cmp_3", type="cliffhanger", subtype="Crisis", title="Ep 2: Blackout on 4th", duration_minutes=210, x=700, y=210, linked_episode_id="ep_ag_2", summary="Retake Substation 44 and expose VP Julian Mercer's paper trail."),
        BeatNode(id="cmp_4", type="side_quest", subtype="Lifepath Detour", title="Optional: Ally Recruitment", duration_minutes=60, x=700, y=400, summary="Win over 6th Street, Bes Isis, or Precinct #1 before the final vote."),
        BeatNode(id="cmp_5", type="climax", subtype="Final Battle", title="Ep 3: Burning Down the Block", duration_minutes=240, x=1030, y=210, linked_episode_id="ep_ag_3", summary="Dual-front finale: Gala Exposure & Siege of 4th Street."),
        BeatNode(id="cmp_6", type="resolution", subtype="Greater Threat", title="Season 1 Epilogue & New Turf", duration_minutes=30, x=1350, y=210, summary="4th Street survives; Continental Brands HQ notices the Crew."),
    ]
    camp_chart = BeatChart(nodes=camp_nodes, edges=[
        BeatEdge(source="cmp_1", target="cmp_2", label="Arms Cache Hit", style="main"),
        BeatEdge(source="cmp_2", target="cmp_3", label="Grid Goes Dark", style="main"),
        BeatEdge(source="cmp_2", target="cmp_4", label="Crew Builds Support", style="secret"),
        BeatEdge(source="cmp_4", target="cmp_5", label="+Allies in Finale", style="secret"),
        BeatEdge(source="cmp_3", target="cmp_5", label="Vote Accelerated", style="main"),
        BeatEdge(source="cmp_5", target="cmp_6", label="Resolve Faction Clocks", style="main"),
    ])

    hnd_glen = Handout(
        id="hnd_glen_news",
        title="Night City Today — Glen Renewal or Corporate Land Grab?",
        handout_type="screamsheet",
        player_facing=True,
        masthead="NIGHT CITY TODAY",
        timestamp="08:15 AM",
        active_tab="LOCAL",
        articles=[
            ScreamsheetArticle(
                id="art_g1",
                headline="APEX CIVIC RENEWAL UNVEILS 'NEW GLEN TOWERS' PROPOSAL",
                byline="by Fiona Hayes",
                body="Shell developer Apex Civic Renewal lobbied the Night City Council this morning to declare four residential blocks along 4th Street 'unrecoverable blight,' citing rising Red Chrome Legion arson attacks. Longtime residents—including Copper Kettle proprietor Rosa Delgado—accuse the firm of manufacturing the crisis to seize prime border real estate.",
                links=["Who Really Owns Apex Civic Renewal?", "Substation 44 Maintenance Cuts Spark Outrage"],
            ),
        ],
        sidebar_ad_title="THE COPPER KETTLE — 4TH & GLEN",
        sidebar_ad_body="COLD SMASH • WARM KIBBLE STEW • ZERO CORPO COVER CHARGE • DOC PATEL'S CLINIC DOWNSTAIRS!",
    )

    net_sub = NetArchitecture(
        id="net_substation",
        name="Substation 44 Relay Subnet",
        location_id="loc_substation",
        difficulty="Basic",
        access_points="Control shed breaker console (DV13 Pick Lock).",
        demon="None",
        meatspace_notes="Old municipal grid server hijacked by Apex's hired contractor.",
        floors=[
            NetFloor(id="ns_1", floor_number=1, branch="Main", node_type="Password", label="Municipal Grid Password", dv=6, details="Basic city utility login."),
            NetFloor(id="ns_2", floor_number=2, branch="Main", node_type="Black ICE", label="Wisp", black_ice=["Wisp"], details="Planted by Apex's mercenary Netrunner."),
            NetFloor(id="ns_3", floor_number=3, branch="Main", node_type="Control Node", label="Control Node (4th Street Power Breakers)", dv=6, defense_type="Electrical Flooring", details="Restores power to the entire neighborhood—or electrifies the substation floor!"),
            NetFloor(id="ns_4", floor_number=4, branch="Main", node_type="File", label="File: Apex Remote Shutdown Logs", dv=8, details="Irrefutable proof Julian Mercer triggered the blackout."),
        ],
    )

    return AdventureProject(
        id="adv_ashes_of_the_glen",
        title="ASHES OF THE GLEN",
        subtitle="A 3-Episode Street-Level Mini-Campaign & District Sandbox",
        author="Night City Studio Sample",
        version="v1.0",
        adventure_format="mini_campaign",
        genre_tags=["Neighborhood Defense", "Sandbox", "Corporate Conspiracy", "Street War"],
        team_archetype="Neighborhood Reclaimers / Hope Reborn",
        party_size=4,
        recommended_rank="Starting to Experienced Edgerunners (Rank 4–6)",
        primary_zone="Rebuilding Urban Center",
        primary_district="The Glen",
        year_setting="Night City, 2045 (Time of the Red)",
        cover_image="./img/cover_glen.webp",
        tagline="Corporations don't just nuke neighborhoods anymore—they starve the grid, pay the boostergangs, and buy the ashes.",
        player_pitch="The Copper Kettle on 4th Street is the last safe haven between The Glen's shiny courts and the Combat Zone. Now Red Chrome Legion goons are hitting the block with suspiciously fresh military gear, and a slick developer wants the whole neighborhood condemned.",
        rest_of_the_story="Continental Brands VP Julian Mercer created a shell firm (Apex Civic Renewal) to engineer a gang war and power crisis on 4th Street so the City Council condemns the land at rock-bottom prices. Every Episode advances both Mercer's Condemnation Clock and the Crew's Neighborhood Solidarity Clock.",
        hub_and_campaign_frame="Anchored at The Copper Kettle bar. Between Episodes, run 7-day Downtime turns (Hustles, Healing, Night Markets) and update the two Campaign Clocks openly so players feel the living neighborhood react to every choice!",
        lifepath_hooks="Every PC lives on or owes a favor to someone on 4th Street: Mama Rosa's bar, Doc Patel's clinic, or a cousin running a bodega down the block.",
        role_spotlights=[
            RoleSpotlight(role="Media", hook_or_moment="Exposing Apex Civic Renewal on Net54 is a primary win condition in Episode 3!"),
            RoleSpotlight(role="Fixer", hook_or_moment="Brokers neighborhood alliances with 6th Street, Nomad supply trucks, and Night Market gear."),
            RoleSpotlight(role="Solo", hook_or_moment="Holds the barricades outside The Copper Kettle against Commander Vex."),
            RoleSpotlight(role="Netrunner", hook_or_moment="Cracks Substation 44 and hijacks Mercer's City Hall presentation holo-feed."),
            RoleSpotlight(role="Medtech", hook_or_moment="Keeps Doc Patel's blackout clinic alive and treats wounded neighbors."),
        ],
        atmosphere_mood="Gritty working-class warmth inside The Copper Kettle vs cold glass-and-concrete corporate skyscrapers looming two blocks north.",
        campaign_beat_chart=camp_chart,
        episodes=[ep1, ep2, ep3],
        locations=[loc_kettle, loc_substation],
        npcs=[npc_rosa, npc_mercer, npc_vex],
        encounters=[
            Encounter(
                id="enc_kettle_shakedown",
                name="Shakedown at The Copper Kettle",
                location_id="loc_kettle",
                encounter_type="Ambush",
                trigger="Red Chrome Legion thugs kick in the Copper Kettle shutters during Episode 1.",
                environment_tactics="Overturned wooden booths (15 HP Thin Wood cover), reinforced bar counter (25 HP Thick Steel cover), Mama Rosa behind the taps with a Shotgun.",
                reinforcements="Commander Vex arrives only if the Crew chases the supply van.",
                non_combat_resolution="Intimidating Facedown or firing a warning burst above the flare forces the youngest thugs to bolt.",
                units=[
                    EncounterUnit(npc_id=None, name="Red Chrome Legion Thug", tier="Mook", quantity=4, role_in_fight="Breachers with Molotovs & Rifles"),
                    EncounterUnit(npc_id="npc_vex", name="Commander Vex", tier="Mini-Boss", quantity=1, role_in_fight="Optional Episode 3 Boss"),
                ],
            )
        ],
        net_architectures=[net_sub],
        factions=[fac_apex, fac_rcl, fac_block],
        clocks=[clk_condemn, clk_morale],
        handouts=[hnd_glen],
        rewards=RewardsAndAftermath(
            job_tier="Typical (1,000eb)",
            base_payout_per_pc=1000,
            bonus_payouts="Free Tough-Luck Apartment rent on 4th Street for 6 months + Mama Rosa's permanent Fixer favors + seized Legion weapons.",
            recommended_ip_min=50,
            recommended_ip_max=70,
            reputation_events="+2 Local Hero Reputation in The Glen; Continental Brands puts the Crew on their Corporate Watchlist.",
            sequel_hooks="Mercer's corporate boss decides to handle 4th Street 'personally'—or a grateful City Manager hires the Crew for a bigger district war.",
        ),
        pdf_options=PdfOptions(theme="official_red", cover_motif="circuit"),
        live_session=LiveSessionState(
            session_number=1,
            session_title="Session 1: Blood on the Shutters",
            in_game_time="2045-11-04 // 21:30 (Evening)",
            weather="Blood-Red Smog Overcast",
            active_episode_id="ep_ag_1",
            active_beat_id="ag_e1_1",
            active_location_id="loc_kettle",
            crew=[
                CrewMember(id="ag_pc1", handle="Brick", player_name="Player 1", role="Solo", role_rank=4, playstyle="Warrior", ref=8, body=8, will=6, move=6, emp=4, luck_max=5, luck_current=5, hp_max=45, hp_current=45, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=60, humanity_current=38, reputation=2, eurobucks=340, weapons_summary="Shotgun (5d6), Heavy Melee Pipe (3d6)", lifepath_note="Grew up above Mama Rosa's bar on 4th Street.", portrait_image="./img/portrait_solo.webp"),
                CrewMember(id="ag_pc2", handle="Pulse", player_name="Player 2", role="Netrunner", role_rank=4, playstyle="Explorer", ref=6, body=5, will=7, move=6, emp=6, luck_max=6, luck_current=6, hp_max=40, hp_current=40, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=60, humanity_current=50, reputation=1, eurobucks=410, weapons_summary="Heavy Pistol (3d6), Cyberdeck", lifepath_note="Runs bootleg Data Pool nodes for the neighborhood.", portrait_image="./img/portrait_netrunner.webp"),
                CrewMember(id="ag_pc3", handle="Vesper", player_name="Player 3", role="Media", role_rank=4, playstyle="Roleplayer", ref=6, body=5, will=6, move=6, emp=7, luck_max=6, luck_current=6, hp_max=40, hp_current=40, head_sp_max=7, head_sp=7, body_sp_max=11, body_sp=11, humanity_max=70, humanity_current=64, reputation=3, eurobucks=620, weapons_summary="Very Heavy Pistol (4d6), Agent Cam Rig", lifepath_note="Investigating Apex Civic Renewal's zoning bribes.", portrait_image="./img/portrait_fixer.webp"),
                CrewMember(id="ag_pc4", handle="Suture", player_name="Player 4", role="Medtech", role_rank=4, playstyle="Socializer", ref=6, body=6, will=6, move=6, emp=7, luck_max=6, luck_current=6, hp_max=40, hp_current=40, head_sp_max=11, head_sp=11, body_sp_max=11, body_sp=11, humanity_max=70, humanity_current=62, reputation=2, eurobucks=490, weapons_summary="Heavy SMG (3d6), Cryopump, Airhypo", lifepath_note="Assists Doc Patel in the Kettle's basement clinic.", portrait_image="./img/portrait_corp.webp"),
            ],
        ),
    )


def ensure_seed_projects() -> None:
    if len(list_projects()) == 0:
        save_project(build_ashes_of_the_glen())
        save_project(build_redline_extraction())
