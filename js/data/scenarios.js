// Scenarios. Official Battle Modes are summarised with rulebook page references.
// Fan-made scenarios are condensed from the community documents and credited to their authors.
// Map keys: a = Attacker deployment edge, d = Defender deployment edge, o = objective (x, y in a 0-100 square).
window.WOT_SCENARIOS = [
  {
    id: "first-game", name: "Your first game", source: "official", ref: "Rulebook p. 20-21",
    size: "T-34 vs Pz.Kpfw. IV Ausf. H, then 50 and 100 Cost",
    map: { a: true, d: true, o: [], b: [[28, 32], [70, 30], [32, 68], [74, 66]], w: [[18, 50], [82, 48]] },
    summary: "A one-on-one tutorial. Four Buildings and two Woods, one Tank each, no cards. Play a turn of each Phase, then replay with Crew and Upgrades at 50 Cost, then add a Cromwell and an M4A1 Sherman for 100 Cost a side.",
    win: "Destroy the enemy Tank. Both destroyed is a draw.",
  },
  {
    id: "assault", name: "Assault", source: "official", ref: "Rulebook p. 22",
    size: "Any Cost limit",
    map: { a: true, d: true, o: [[25, 82], [75, 82]] },
    summary: "The Attacker places two Objective tokens within a Measuring Arrow of the Defender's table edge after terrain is set.",
    win: "In the Command Phase the Attacker scores a Victory Point if they have a Tank within a Measuring Arrow of an Objective's centre and the Defender doesn't. Two Victory Points before the end of turn 8 wins for the Attacker; otherwise the Defender wins.",
  },
  {
    id: "encounter", name: "Encounter", source: "official", ref: "Rulebook p. 22",
    size: "Any Cost limit",
    map: { a: true, d: true, o: [[50, 50]] },
    summary: "One Objective in the centre of the table.",
    win: "Score a Victory Point in each Command Phase (not turn 1) when you have a Tank within a Measuring Arrow of the Objective's centre and your opponent doesn't. Three wins, as does wiping out the enemy. On time: most Victory Points, then most Cost of enemy Tanks destroyed, cards included.",
  },
  {
    id: "capture-base", name: "Capture the base", source: "official", ref: "Rulebook p. 23",
    size: "Any Cost limit",
    map: { a: true, d: true, o: [[30, 82], [70, 18]] },
    summary: "Each player, Attacker first, places an Objective within a Measuring Arrow of the opponent's table edge. You score only at the Objective you placed.",
    win: "Score in the Command Phase (not turn 1) when you hold your Objective alone. At least two Victory Points and more than your opponent wins. On time: most Victory Points, then most Cost destroyed.",
  },
  {
    id: "free-for-all", name: "Free-for-all", source: "official", ref: "Rulebook p. 23",
    size: "Any Cost limit",
    map: { a: true, d: true, o: [] },
    summary: "The basic game. Optionally play to a set time such as 30 or 60 minutes.",
    win: "Last player with a working Tank wins. On time, most Cost of enemy Tanks destroyed wins, counting their Crew, Module and Upgrade cards.",
  },
  {
    id: "multiplayer", name: "Multiplayer teams", source: "official", ref: "Rulebook p. 23",
    size: "Teams of players",
    map: null,
    summary: "Use any Battle Mode with teams. 'This Platoon' means your own Tanks, 'Friendly' means a team-mate's Tanks, and 'Enemy' means the other team's.",
    win: "As the chosen Battle Mode.",
  },
  {
    id: "train-assault", name: "Train assault", source: "fan", author: "Community, author not credited",
    size: "Defender 200, Attacker 250",
    map: null,
    summary: "An armoured train tries to escape. The train enters in turn 2 on a side the Defender picks in secret: locomotive in turn 2, armoured wagon pushes it in turn 3, supply wagon in turn 4. From turn 5 it moves one move per turn along the tracks. A Tank in its path takes Critical damage (one Critical for Heavy Tanks, two for others) and is shoved aside.",
    stats: [
      ["Locomotive", "Init 1, Mob 1 on track, Surv 2, FP 0, HP 6"],
      ["Armoured wagon", "Init 1, Mob 0, Surv 2, FP 4, HP 6"],
      ["Supply wagon", "Mob 0, Surv 1, FP 0, HP 4"],
    ],
    win: "Attacker wins by destroying the armoured wagon and the supply wagon. Defender wins if both survive and the whole train leaves the table, or if every attacking Tank is destroyed. A stopped locomotive can be repaired normally; a destroyed one halts the train.",
  },
  {
    id: "element-of-supplies", name: "Element of supplies", source: "fan", author: "Mark S. (v1.0)",
    size: "Agreed Cost, Tanks and Crew only",
    map: { a: true, d: true, o: [[25, 33], [75, 33], [35, 50], [65, 50], [25, 67], [75, 67]] },
    summary: "Six supply tokens are placed after terrain on three lines across the table, alternating from the player without Advantage, at least an arrow width apart. Platoons start with Tanks and Crew only. Shuffle the non-Crew upgrade cards into a supply deck.",
    win: "After movement, a Tank within a Measuring Arrow of an uncontested token claims it: roll a die. Critical Hit: spoiled. Blank: draw three upgrades. Hit: draw five. Fit them to your Tanks within range, following normal limits. Win by destroying the enemy; on time, most tokens, then most Cost destroyed.",
  },
  {
    id: "hedgerow-hell", name: "Hedgerow hell (Saint-Lo, July 1944)", source: "fan", author: "Community, Homebrewery scenario",
    size: "150, 250 or 500 Cost formats",
    map: { a: true, d: true, o: [[50, 80]] },
    summary: "US Attacker against a German Defender in the bocage, played as Assault with one Objective in the German zone and dense hedgerows. Three table sizes: 2' x 2' (150), 3' x 3' (250) and 8' x 4' (500). Optional rules: a free ace crew card per side, and a maximum shooting range to simulate thick hedges.",
    win: "Drive a Tank within 6\" of the Objective with no enemy nearby at the end of a Command Phase. If no base is taken by the end of round 6, most Cost destroyed wins.",
  },
  {
    id: "coop-1", name: "Co-op mission 1: Outflank", source: "fan", author: "Co-op campaign, author not credited",
    size: "One Tank per player, Rank 1",
    map: null,
    summary: "Stop German Tanks flanking your position. Enemy: four Pz.Kpfw. IV Ausf. H and two Pz.Kpfw. III Ausf. J, no upgrades. Players deploy along one edge; each enemy pair rolls a die for left, centre or right.",
    win: "Destroy all enemy Tanks. Uses the co-op campaign AI rules on the Fan-made page.",
  },
  {
    id: "coop-2", name: "Co-op mission 2: Attack the camp", source: "fan", author: "Co-op campaign, author not credited",
    size: "One Tank per player, Rank 2+",
    map: null,
    summary: "Four Pz.Kpfw. IV Ausf. H, a StuG III Ausf. G dug in Hull Down behind the hill (with 10.5cm gun, Concealment and Camouflage Net), and a Panther arriving at the start of turn 4. Objective in the top left corner.",
    win: "Score three Victory Points at the camp Objective, or destroy every enemy Tank.",
  },
  {
    id: "coop-3", name: "Co-op mission 3: Destroy the convoy", source: "fan", author: "Co-op campaign, author not credited",
    size: "One Tank per player, Rank 2+",
    map: null,
    summary: "Two supply trucks (FP 0, Mob 3, Surv 1, HP 3, Criticals count as Hits) drive along a road escorted by four Pz.Kpfw. III Ausf. J with the 5cm gun. An elite Tiger I and elite Pz.Kpfw. III Ausf. J arrive in turn 4. Players start hidden in Cover.",
    win: "Destroy both trucks, then retreat off your own edge. Trucks give experience as if they were Tanks.",
  },
];

// Fan-made rule supplements, condensed.
window.WOT_FAN = [
  {
    id: "coop-campaign", name: "Co-operative campaign", author: "Community, author not credited",
    intro: "Each player runs one Allied Tank with a named Commander against an AI-driven German force, gaining experience between missions. Start with an M4A1 Sherman, Cromwell or T-34 (optionally a captured Pz.Kpfw. IV Ausf. H) and 50 points for Tank and upgrades.",
    sections: [
      { h: "Ranks", table: [["Rank", "XP to reach", "Max tier", "Max cost", "Extra crew", "Modules", "Equipment", "Consumables"],
        ["1", "-", "IV", "50", "1", "1", "1", "2"], ["2", "4", "V", "60", "2", "2", "2", "2"], ["3", "9", "VI", "70", "3", "3", "2", "3"],
        ["4", "16", "VII", "80", "4", "4", "3", "3"], ["5", "25", "VIII", "90", "5", "5", "3", "3"], ["6", "36", "IX", "100", "5", "5", "4", "4"]] },
      { h: "Commander", list: [
        "Buys generic Crew abilities with XP; they stay unless lost on a Tank Destroyed roll.",
        "1 ability at Rank 1, 2 at Rank 3, 3 at Rank 6. Each ability after the first counts 1 point less against the Tank's cost limit.",
        "From Rank 4, a 10 XP Mastery for one tank type: Light (+1 Survivability with a Movement token), Medium or Heavy (extra re-roll, aggressive or defensive), Tank Destroyer (Bombardment or Dig In), SPG (spotter within two arrows ignores Line of Sight and Cover).",
      ]},
      { h: "Switching Tanks", list: ["Pay the cost difference in XP; tier limit is Rank plus 3.", "Moving to a cheaper Tank refunds half the difference as Upgrade Points."] },
      { h: "Experience", table: [["Action", "XP"], ["Damage an enemy Tank (once per round)", "1"], ["Each Critical dealt", "1"], ["Destroy or rout an enemy Tank", "2 (+2 if elite)"], ["Secure an Objective", "1"], ["Help an ally with an ability (once per round per ability)", "1"], ["Suffer a Critical Card", "1"]],
        note: "Pool XP at the end and split it evenly. Upgrade Points cost 1 XP each and are never spent, only lost on a Tank Destroyed roll." },
      { h: "Tank Destroyed roll (two dice)", table: [["Result", "Effect"], ["Crit + Crit", "Commander killed: new Commander at Rank 1"], ["Crit + Hit", "Lose the most expensive Commander ability"], ["Crit + Blank", "Lose a random non-Commander crew's cost in Upgrade Points"], ["Hit + Hit", "Roll 6 dice: lose 1 point per Hit, 2 per Crit"], ["Hit + Blank", "Roll 6 dice: lose 1 point per Hit or Crit"], ["Blank + Blank", "Lose half this mission's XP"]] },
      { h: "Enemy AI", list: [
        "Each enemy Tank rolls a die on the Tactics table each turn, modified by health colour: green +2, yellow 0, orange -1, red -3.",
        "0 or less Retreat; 1-2 Seek cover; 3-4 Hold ground; 5-6 Advance; 7+ Charge. Tank Destroyers use a shorter table that never charges.",
        "Shooting styles: Defensive (closest target), Suppressive (furthest weak target), Combined (focus a Tank already shot this Phase).",
        "Target priority: fewest Defence dice, then not Hull Down, then fewest Hit Points.",
        "Enemies deploy in pairs: roll a die for left, centre or right.",
      ]},
    ],
  },
  {
    id: "advanced-rules", name: "Advanced movement and armour rules", author: "Community, author not credited",
    intro: "Optional rules for a more simulation-style game.",
    sections: [
      { h: "Changes", list: [
        "Moves go straight ahead from the front of the hull, and a Tank can't be placed facing back against its direction of travel.",
        "Touching terrain ends the move; crossing it takes a new move. Or agree to halve movement in terrain.",
        "Assault Guns may only shoot targets with some part directly ahead.",
        "Turrets turn up to 90 degrees once per turn in the Movement Phase; Line of Sight is a 180 degree arc where the barrel points.",
        "Side Shots are replaced by armour zones: hits on the side remove one Defence die, hits on the rear remove two, judged from the centre of the shooter's turret.",
      ]},
    ],
  },
  {
    id: "card-reference", name: "Card reference (rev. 16)", author: "Uncle Mark",
    intro: "A text list of every card with costs and short effects, used on this site as a cross-check against the card scans. Where it disagreed with a printed card (Pz.Kpfw. IV tier, 155mm AT Gun T7 Initiative, T-70 crew) the card was used.",
    sections: [],
  },
  {
    id: "dividers", name: "Upgrade card dividers", author: "Community",
    intro: "Printable tab dividers for storing Crew, Module and Upgrade cards by type. Ask in the community groups for the file.",
    sections: [],
  },
];
