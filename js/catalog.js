// Turns WOT_DATA into lookups and works out legal options, effective stats and warnings for a Platoon.
(function () {
  const D = window.WOT_DATA;
  const byId = {};
  D.tanks.forEach((t) => (byId[t.id] = t));
  const cards = {};
  [...D.crew, ...D.modules, ...D.upgrades].forEach((c) => (cards[c.kind + ':' + c.id] = c));

  const NATIONS = { germany: 'Germany', ussr: 'U.S.S.R.', usa: 'U.S.A.', uk: 'U.K.', universal: 'Universal' };
  const TYPES = { light: 'Light tank', medium: 'Medium tank', heavy: 'Heavy tank', td: 'Tank destroyer', spg: 'SPG' };
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const MOD_SUBS = ['gun', 'turret', 'engine', 'suspension', 'radio'];
  const UP_SUBS = ['equipment', 'ammo', 'consumable'];

  const card = (key) => cards[key] || null;
  const nationOk = (c, tank) => {
    const n = c.nation;
    if (Array.isArray(n)) return n.includes(tank.nation);
    return n === 'universal' || n === tank.nation;
  };
  const slotPositions = (slot) => slot.split('/').map((s) => s.trim());

  function crewOptions(tank, slot) {
    const pos = slotPositions(slot);
    return D.crew.filter((c) => nationOk(c, tank) && (c.position === 'Any' || pos.includes(c.position)));
  }
  function moduleOptions(tank, sub) {
    return D.modules.filter((m) => m.sub === sub && nationOk(m, tank) && (!m.tanks.length || m.tanks.includes(tank.id)));
  }
  function upgradeOptions(tank, sub) {
    return D.upgrades.filter((u) => u.sub === sub && nationOk(u, tank) && (!u.types || u.types.includes(tank.type)));
  }

  // Conditional bonuses that depend only on tank type are applied; anything depending on play is left to the player.
  const TYPE_WORDS = [['tank destroyer', 'td'], ['spg', 'spg'], ['light', 'light'], ['medium', 'medium'], ['heavy', 'heavy']];
  const PLAY_WORDS = /stationary|close range|discard|defending|other platoon|suffer|attacking|movement 1/i;
  function typeCond(cond, tank) {
    const when = (cond.when || '').toLowerCase();
    if (PLAY_WORDS.test(when)) return false;
    const types = TYPE_WORDS.filter(([w]) => when.includes(w)).map(([, t]) => t);
    return types.includes(tank.type);
  }

  function entryCards(e) {
    const list = [];
    Object.values(e.crew || {}).forEach((id) => id && list.push(card('crew:' + id)));
    MOD_SUBS.forEach((s) => e.modules && e.modules[s] && list.push(card('module:' + e.modules[s])));
    UP_SUBS.forEach((s) => (e[s] || []).forEach((id) => id && list.push(card('upgrade:' + id))));
    return list.filter(Boolean);
  }

  function entryCost(e) {
    const t = byId[e.tankId];
    return (t ? t.cost : 0) + entryCards(e).reduce((a, c) => a + c.cost, 0);
  }

  function effective(e) {
    const t = byId[e.tankId];
    const s = { fp: t.fp, sv: t.sv, mob: t.mob, init: t.init, initMove: 0, initShoot: 0, hp: t.hp };
    const hpBar = t.hpBar.slice();
    const rules = new Set(t.rules);
    const add = (m) => { if (!m) return; Object.keys(m).forEach((k) => { if (k in s) s[k] += m[k]; }); if (m.hp) { for (let i = 0; i < m.hp; i++) { if (m.hpColour === 'red') hpBar.unshift('red'); else hpBar.push(m.hpColour || 'green'); } } };
    const cs = entryCards(e);
    // Modules
    cs.filter((c) => c.kind === 'module').forEach((m) => { add(m.mods); m.gains.forEach((g) => rules.add(g)); m.loses.forEach((g) => rules.delete(g)); });
    // Crew skills: the same effect counts once
    const skills = new Set();
    cs.filter((c) => c.kind === 'crew').forEach((c) => c.skills.forEach((k) => skills.add(k)));
    skills.forEach((k) => { const sk = D.skills[k]; if (sk && sk.mods) add(sk.mods); });
    // Upgrades: the same card counts once; one-use cards apply only when played
    const seen = new Set();
    cs.filter((c) => c.kind === 'upgrade').forEach((u) => {
      if (seen.has(u.id)) return; seen.add(u.id);
      if (!u.discard) add(u.mods);
      (u.cond || []).forEach((c) => { if (typeCond(c, t)) add(c.mods); });
    });
    s.hp = hpBar.length;
    return { stats: s, hpBar, rules: [...rules], skills: [...skills] };
  }

  function warnings(p) {
    const w = [];
    const total = p.tanks.reduce((a, e) => a + entryCost(e), 0);
    if (p.limit && total > p.limit) w.push(`Over the Cost limit by ${total - p.limit}.`);
    if (p.singleNation) {
      const ns = new Set(p.tanks.map((e) => byId[e.tankId] && byId[e.tankId].nation));
      if (ns.size > 1) w.push('Single-nation Platoon has Tanks from more than one Nation.');
    }
    const uniq = {};
    p.tanks.forEach((e, i) => {
      const t = byId[e.tankId]; if (!t) return;
      const label = `${t.name} (${i + 1})`;
      Object.values(e.crew || {}).forEach((id) => {
        const c = card('crew:' + id); if (!c) return;
        if (c.unique) uniq[c.id] = (uniq[c.id] || 0) + 1;
        if (c.skills.includes('Snap Shot') && t.rules.includes('Assault Gun')) w.push(`${label}: Snap Shot can't go on a Tank with Assault Gun.`);
      });
      const has = (sub, id) => e.modules && e.modules[sub] === id;
      const g = e.modules && e.modules.gun;
      if (g === 'oqf-20-pdr-gun-type-a-barrel' && !has('turret', 'centurion-mk-iii')) w.push(`${label}: the 20-pdr gun needs the Centurion Mk. III turret.`);
      if (g === 'oqf-32-pdr-at-gun-mk-ii' && !has('turret', 'avenger')) w.push(`${label}: the 32-pdr gun needs the Avenger turret.`);
      if (has('turret', 'improved-turret') && t.rules.includes('Assault Gun')) w.push(`${label}: Improved Turret can't go on a Tank with Assault Gun.`);
      if (has('radio', 'requesting-fire') && t.type !== 'spg') w.push(`${label}: Requesting Fire is for SPGs only.`);
      const rules = effective(e).rules;
      (e.ammo || []).forEach((id) => {
        const u = card('upgrade:' + id); if (!u || !u.check) return;
        if (u.check.minFp && t.fp < u.check.minFp) w.push(`${label}: ${u.name} needs Firepower ${u.check.minFp} or more.`);
        if (u.check.maxFp && t.fp > u.check.maxFp) w.push(`${label}: ${u.name} needs Firepower ${u.check.maxFp} or less.`);
        if (u.check.needs && !rules.includes(u.check.needs)) w.push(`${label}: ${u.name} needs ${u.check.needs}.`);
      });
    });
    Object.entries(uniq).forEach(([id, n]) => { if (n > 1) w.push(`${card('crew:' + id).name} is Unique and is used ${n} times.`); });
    return w;
  }

  function ammoSlots(e) { return (e.equipment || []).includes('wet-ammo-rack') ? 4 : 3; }

  window.Cat = { D, byId, card, NATIONS, TYPES, ROMAN, MOD_SUBS, UP_SUBS, crewOptions, moduleOptions, upgradeOptions, entryCards, entryCost, effective, warnings, ammoSlots, nationOk };
})();
