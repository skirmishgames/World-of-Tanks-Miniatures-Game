// Views and tabs.
(function () {
  const { D, byId, card, NATIONS, TYPES, ROMAN, MOD_SUBS, UP_SUBS } = Cat;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const nat = (n) => (Array.isArray(n) ? n.map((x) => `<span class="nation ${x}" title="${NATIONS[x]}"></span>`).join(' ') : `<span class="nation ${n}" title="${NATIONS[n]}"></span>`);
  const SUBNAME = { gun: 'Gun', turret: 'Turret', engine: 'Engine', suspension: 'Suspension', radio: 'Radio', equipment: 'Equipment', ammo: 'Ammo', consumable: 'Consumable' };

  // Icon for a Crew position, Module type or Upgrade type.
  const ROLE = { Commander: 'commander', Gunner: 'gunner', Driver: 'driver', 'Radio Operator': 'radio', Loader: 'loader' };
  const roleIcon = (c) => Icons.svg(c.kind === 'crew' ? ROLE[String(c.position).split('/')[0]] || 'commander' : c.sub, 'role');

  const state = {
    view: 'platoon',
    platoons: [],
    current: null,
    owned: [],
    ownedOnly: false,
    catFilter: { nation: 'germany', type: '', q: '' },
    typeOpen: new Set(),
    cardOpen: new Set(),
    cardFilter: { kind: 'tanks', nation: '', q: '' },
    rulesQ: '',
  };

  function toast(msg) {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    if (t.showPopover) { t.popover = 'manual'; t.showPopover(); }
    setTimeout(() => t.remove(), 2200);
  }

  // ---------- persistence ----------
  async function load() {
    state.platoons = await Store.get('platoons', []);
    state.owned = await Store.get('owned', []);
    state.ownedOnly = await Store.get('ownedOnly', false);
    state.catFilter.nation = await Store.get('catNation', 'germany');
    state.catFilter.type = await Store.get('catType', '');
    const curId = await Store.get('currentId', null);
    state.current = state.platoons.find((p) => p.id === curId) || state.platoons[0] || null;
    if (!state.current) newPlatoon(true);
  }
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (state.current) state.current.updated = Date.now();
      Store.set('platoons', state.platoons);
      Store.set('currentId', state.current ? state.current.id : null);
      Store.set('owned', state.owned);
      Store.set('ownedOnly', state.ownedOnly);
    }, 150);
  }
  function newPlatoon(silent) {
    const p = { id: uid(), name: 'New platoon', limit: 200, singleNation: false, tanks: [], updated: Date.now() };
    state.platoons.unshift(p); state.current = p; save();
    if (!silent) renderPlatoon();
  }
  const isOwned = (id) => state.owned.includes(id);
  function toggleOwned(id, on) {
    state.owned = state.owned.filter((x) => x !== id);
    if (on) state.owned.push(id);
    save();
  }
  // A module tied to specific Tanks counts as owned when you own one of them. Generic cards are always shown.
  const cardOwned = (c) => !state.ownedOnly || !c.tanks || !c.tanks.length || c.tanks.some(isOwned);

  // ---------- tabs ----------
  function show(view) {
    state.view = view;
    document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.view === view));
    document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== 'view-' + view));
    const tab = $(`.tab[data-view="${view}"]`);
    if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - (tab.parentElement.clientWidth - tab.offsetWidth) / 2;
    if (history.replaceState) history.replaceState(null, '', '#' + view);
    const r = { platoon: renderPlatoon, collection: renderCollection, cards: renderCards, rules: renderRules, reference: renderReference, scenarios: renderScenarios, fan: renderFan, about: renderAbout }[view];
    r && r();
    window.scrollTo(0, 0);
  }

  // ---------- shared bits ----------
  function hpBar(bar) { return `<div class="hp" aria-label="${bar.length} Hit Points">${bar.map((c) => `<span class="${c}"></span>`).join('')}</div>`; }
  function statCell(label, base, val, sub) {
    const cls = val > base ? 'up' : val < base ? 'down' : '';
    return `<div class="stat ${cls}"><b>${val}</b><span>${label}</span>${sub ? `<i>${sub}</i>` : ''}</div>`;
  }
  function tankMeta(t) { return `${NATIONS[t.nation]} ${TYPES[t.type].toLowerCase()}, tier ${ROMAN[t.tier]}${t.wave ? `, wave ${t.wave}` : ''}`; }

  // ---------- platoon builder ----------
  function gaugeSvg(total, limit) {
    const W = 600, H = 34, tail = 520, pct = limit ? Math.min(total / limit, 1) : 0;
    const body = `M2 9 H${tail} V2 L${W - 2} 17 L${tail} 32 V25 H2 Z`;
    const ticks = [0.25, 0.5, 0.75].map((f) => `<line class="tick" x1="${2 + f * (tail - 2)}" y1="9" x2="${2 + f * (tail - 2)}" y2="25"/>`).join('');
    const fillW = pct * (W - 4);
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${total} of ${limit} Cost used">
      <defs><clipPath id="arrowClip"><path d="${body}"/></clipPath></defs>
      <path class="arrow-body" d="${body}"/>
      <rect class="arrow-fill" x="2" y="0" width="${fillW}" height="${H}" clip-path="url(#arrowClip)"/>
      ${ticks}</svg>`;
  }

  function catalogueHtml() {
    const f = state.catFilter;
    const q = f.q.trim().toLowerCase();
    const avail = D.tanks.filter((t) => !state.ownedOnly || isOwned(t.id));
    // Searching looks across every nation; otherwise one nation at a time, grouped by tank type.
    const typeOk = (t) => !f.type || t.type === f.type;
    const list = (q ? avail.filter((t) => t.name.toLowerCase().includes(q)) : avail.filter((t) => t.nation === f.nation)).filter(typeOk);
    const row = (t) => `<div class="cat-item">${q ? nat(t.nation) : ''}<button class="name link-block" data-preview="tank:${t.id}" title="Preview card"><b>${esc(t.name)}</b><span>Tier ${ROMAN[t.tier]} <span class="fp-mini">FP ${t.fp} S ${t.sv} M ${t.mob} I ${t.init} HP ${t.hp}</span></span></button><span class="pts">${t.cost}</span><button class="btn small" data-add="${t.id}" aria-label="Add ${esc(t.name)}">Add</button></div>`;
    const sorted = (arr) => arr.slice().sort((a, b) => a.tier - b.tier || a.cost - b.cost);
    const items = q ? sorted(list).map(row).join('') : Object.keys(TYPES).map((ty) => {
      const ts = sorted(list.filter((t) => t.type === ty));
      if (!ts.length) return '';
      const open = f.type || state.typeOpen.has(ty);
      return `<details class="cat-type" data-type-sec="${ty}" ${open ? 'open' : ''}><summary><h4>${TYPES[ty]}</h4><span class="hint">${ts.length} tank${ts.length === 1 ? '' : 's'}, ${ts.reduce((a, t) => a + (isOwned(t.id) ? 1 : 0), 0)} owned</span></summary>${ts.map(row).join('')}</details>`;
    }).join('');
    const empty = state.ownedOnly && !state.owned.length ? '<p class="empty">Your collection is empty. Tick the tanks you own on the Collection tab, or turn off "Owned only".</p>' : `<p class="hint">${q ? 'No tanks match.' : 'No tanks of this type' + (state.ownedOnly ? ' in your collection' : '') + ' for this nation.'}</p>`;
    const open = state.current.tanks.length === 0 || state.catOpen || matchMedia('(min-width: 900px)').matches;
    const tabs = ['germany', 'ussr', 'usa', 'uk'].map((n) => {
      const c = avail.filter((t) => t.nation === n && typeOk(t)).length;
      return `<button role="tab" data-nation="${n}" aria-selected="${!q && f.nation === n}">${nat(n)}<span>${NATIONS[n]}</span><small>${c}</small></button>`;
    }).join('');
    return `<details class="panel catalogue" id="catPanel" ${open ? 'open' : ''}>
      <summary><h3>Add a tank</h3><span class="hint">${q ? list.length + ' found' : NATIONS[f.nation]}</span></summary>
      <div class="nation-tabs" role="tablist" aria-label="Nation">${tabs}</div>
      <div class="type-chips" role="group" aria-label="Tank type">${[['', 'All'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy'], ['td', 'TD'], ['spg', 'SPG']].map(([k, l]) => `<button data-type="${k}" aria-pressed="${f.type === k}" title="${k ? TYPES[k] : 'All types'}">${l}</button>`).join('')}</div>
      <div class="filters">
        <input type="search" id="fQ" placeholder="Search all nations" value="${esc(f.q)}" aria-label="Search tanks" style="flex:1 1 120px">
        <label class="check"><input type="checkbox" id="fOwned" ${state.ownedOnly ? 'checked' : ''}> Owned only</label>
      </div>
      <div class="list">${items || empty}</div>
    </details>`;
  }


  function descOf(c) {
    if (!c) return '';
    if (c.kind === 'crew') return c.skills.map((k) => `<b>${esc(k)}:</b> ${esc((D.skills[k] || {}).summary || '')}`).join(' ');
    return esc(c.summary || '');
  }


  // ---------- fitted cards and the card picker ----------
  const CATS = [
    { id: 'crew', label: 'Crew' },
    { id: 'modules', label: 'Modules' },
    { id: 'equipment', label: 'Equipment' },
    { id: 'ammo', label: 'Ammo' },
    { id: 'consumable', label: 'Consumables' },
  ];
  function slotCounts(e, t) {
    const crew = Object.keys(e.crew || {}).length;
    const mods = Object.keys(e.modules || {}).length;
    return {
      crew: `${crew}/${t.crew.length}`,
      modules: `${mods}/${MOD_SUBS.filter((sub) => Cat.moduleOptions(t, sub).length).length}`,
      equipment: `${(e.equipment || []).length}/3`,
      ammo: `${(e.ammo || []).length}/${Cat.ammoSlots(e)}`,
      consumable: `${(e.consumable || []).length}/3`,
    };
  }
  function fitRow(label, c, rm) {
    return `<div class="fit-row"><span class="fit-label">${esc(label)}</span><button class="link" data-preview="${c.kind}:${c.id}">${esc(c.name)}${c.unique ? ' ★' : ''}</button><span class="pts">${c.cost}</span><button class="icon-btn" data-rm="${rm}" aria-label="Remove ${esc(c.name)}">&times;</button><div class="desc">${descOf(c)}</div></div>`;
  }
  function fittedHtml(e, i) {
    const t = byId[e.tankId];
    const counts = slotCounts(e, t);
    const groups = [];
    const crew = t.crew.map((slot, si) => { const c = card('crew:' + (e.crew || {})[si]); return c ? fitRow(slot, c, `${i}|crew|${si}`) : ''; }).join('');
    if (crew) groups.push(`<div class="fit-group"><h4>Crew <span>${counts.crew}</span></h4>${crew}</div>`);
    const mods = MOD_SUBS.map((sub) => { const c = card('module:' + (e.modules || {})[sub]); return c ? fitRow(SUBNAME[sub], c, `${i}|mod|${sub}`) : ''; }).join('');
    if (mods) groups.push(`<div class="fit-group"><h4>Modules <span>${counts.modules}</span></h4>${mods}</div>`);
    UP_SUBS.forEach((sub) => {
      const rows = (e[sub] || []).map((id, k) => { const c = card('upgrade:' + id); return c ? fitRow('', c, `${i}|${sub}|${k}`) : ''; }).join('');
      if (rows) groups.push(`<div class="fit-group"><h4>${CATS.find((x) => x.id === sub).label} <span>${counts[sub]}</span></h4>${rows}</div>`);
    });
    return groups.length ? groups.join('') : '<p class="hint" style="margin:8px 0 0">No cards fitted yet.</p>';
  }

  function usedUniqueSet(except) {
    const u = new Map();
    state.current.tanks.forEach((e, i) => Object.values(e.crew || {}).forEach((id) => { const c = card('crew:' + id); if (c && c.unique) u.set(id, i); }));
    return u;
  }
  function tileHtml(c, action) {
    const sub = c.kind === 'crew' ? (c.unique ? 'Unique crew' : 'Crew') + ', ' + c.position : SUBNAME[c.sub] + (c.kind === 'module' ? ' module' : '');
    const body = c.kind === 'crew' ? c.skills.map((k) => `<p><b>${esc(k)}.</b> ${esc((D.skills[k] || {}).summary || '')}</p>`).join('') : `<p>${esc(c.summary)}</p>`;
    const fits = c.tanks && c.tanks.length ? `<p class="hint">Fits ${c.tanks.map((id) => esc(byId[id].name)).join(', ')}</p>` : '';
    const restr = c.restriction ? `<p class="hint">Only: ${esc(c.restriction)}</p>` : '';
    return `<article class="tile ${action.state}"><div class="tile-head">${roleIcon(c)}${nat(c.nation)}<h4>${esc(c.name)}${c.unique ? ' ★' : ''}<small>${sub}</small></h4><span class="cost">${c.cost}</span></div>
      <div class="tile-body">${fits}${restr}${body}</div>
      <div class="tile-foot">${action.html}</div></article>`;
  }

  const picker = { i: 0, cat: 'crew', q: '', open: new Set() };
  function openPicker(i, cat) {
    picker.i = i; picker.cat = cat || picker.cat || 'crew'; picker.q = ''; picker.open = new Set();
    renderPicker();
    const d = $('#picker');
    if (!d.open) d.showModal();
  }
  function renderPicker() {
    const d = $('#picker');
    const e = state.current.tanks[picker.i];
    if (!e) { d.close(); return; }
    const t = byId[e.tankId];
    const counts = slotCounts(e, t);
    const used = usedUniqueSet();
    const q = picker.q.trim().toLowerCase();
    const match = (c) => !q || (c.name + ' ' + (c.summary || '') + ' ' + (c.skills || []).join(' ')).toLowerCase().includes(q);
    const sortC = (a, b) => (a.unique === b.unique ? 0 : a.unique ? 1 : -1) || a.cost - b.cost || a.name.localeCompare(b.name);
    let sections = [];
    if (picker.cat === 'crew') {
      sections = t.crew.map((slot, si) => {
        const cur = (e.crew || {})[si];
        const tiles = Cat.crewOptions(t, slot).filter(match).sort(sortC).map((c) => {
          let a;
          if (c.id === cur) a = { state: 'is-fitted', html: `<span class="ok">Fitted</span><button class="btn small ghost" data-unfit="crew|${si}">Remove</button>` };
          else if (c.unique && used.has(c.id)) a = { state: 'is-off', html: `<span class="hint">On ${esc(byId[state.current.tanks[used.get(c.id)].tankId].name)}</span>` };
          else if (c.skills.includes('Snap Shot') && t.rules.includes('Assault Gun')) a = { state: 'is-off', html: '<span class="hint">Not for Assault Guns</span>' };
          else a = { state: '', html: `<button class="btn small" data-fitcard="crew|${si}|${c.id}">${cur ? 'Swap in' : 'Fit'}</button>` };
          return tileHtml(c, a);
        }).join('');
        const curC = cur && card('crew:' + cur);
        return { h: slot, note: curC ? `Fitted: ${curC.name}` : 'Empty', tiles };
      });
    } else if (picker.cat === 'modules') {
      sections = MOD_SUBS.map((sub) => {
        const cur = (e.modules || {})[sub];
        const opts = Cat.moduleOptions(t, sub).filter((c) => cardOwned(c) || c.id === cur).filter(match).sort(sortC);
        if (!opts.length) return null;
        const tiles = opts.map((c) => tileHtml(c, c.id === cur
          ? { state: 'is-fitted', html: `<span class="ok">Fitted</span><button class="btn small ghost" data-unfit="mod|${sub}">Remove</button>` }
          : { state: '', html: `<button class="btn small" data-fitcard="mod|${sub}|${c.id}">${cur ? 'Swap in' : 'Fit'}</button>` })).join('');
        const curC = cur && card('module:' + cur);
        return { h: SUBNAME[sub], note: curC ? `Fitted: ${curC.name}` : 'Empty', tiles };
      }).filter(Boolean);
    } else {
      const sub = picker.cat;
      const arr = e[sub] || [];
      const max = sub === 'ammo' ? Cat.ammoSlots(e) : 3;
      const full = arr.length >= max;
      const groupsBy = {};
      Cat.upgradeOptions(t, sub).filter(match).sort(sortC).forEach((c) => {
        const n = arr.filter((x) => x === c.id).length;
        let a;
        if (n && sub === 'equipment') a = { state: 'is-fitted', html: `<span class="ok">Fitted</span><button class="btn small ghost" data-unfit="${sub}|${arr.indexOf(c.id)}">Remove</button>` };
        else if (full) a = { state: n ? 'is-fitted' : 'is-off', html: n ? `<span class="ok">Fitted x${n}</span><button class="btn small ghost" data-unfit="${sub}|${arr.indexOf(c.id)}">Remove one</button>` : '<span class="hint">All slots used</span>' };
        else a = { state: n ? 'is-fitted' : '', html: (n ? `<span class="ok">Fitted x${n}</span><button class="btn small ghost" data-unfit="${sub}|${arr.indexOf(c.id)}">Remove one</button>` : '') + `<button class="btn small" data-fitcard="up|${sub}|${c.id}">${n ? 'Add another' : 'Fit'}</button>` };
        const g = c.discard ? 'One-use (discard to use)' : 'Stays on the tank';
        (groupsBy[g] = groupsBy[g] || []).push(tileHtml(c, a));
      });
      sections = Object.entries(groupsBy).map(([h, tiles]) => ({ h, note: '', tiles: tiles.join('') }));
      if (sub === 'ammo') sections.forEach((x) => (x.note = ''));
    }
    // Sections start collapsed; a search opens every section with a match.
    const body = sections.filter((x) => x.tiles).map((x) => {
      const key = picker.cat + ':' + x.h;
      const n = (x.tiles.match(/<article class="tile/g) || []).length;
      const open = q || picker.open.has(key);
      return `<details class="pick-sec" data-sec="${esc(key)}" ${open ? 'open' : ''}><summary><h4>${esc(x.h)}</h4><span class="pick-note ${/^Fitted/.test(x.note) ? 'has' : ''}">${esc(x.note)}</span><span class="hint">${n} card${n === 1 ? '' : 's'}</span></summary><div class="tiles">${x.tiles}</div></details>`;
    }).join('') || '<p class="hint">No cards match.</p>';
    const total = Cat.entryCost(e);
    d.innerHTML = `<div class="pick-head">
        <div class="pick-title">${nat(t.nation)}<h3>${esc(t.name)}<small>${TYPES[t.type]}, tier ${ROMAN[t.tier]}. Tank total ${total}</small></h3><button class="icon-btn" data-close aria-label="Close">&times;</button></div>
        <div class="pick-tabs" role="tablist">${CATS.map((c) => `<button role="tab" aria-selected="${picker.cat === c.id}" data-cat="${c.id}">${c.label} <span>${counts[c.id]}</span></button>`).join('')}</div>
        <input type="search" id="pickQ" placeholder="Search this category" value="${esc(picker.q)}" aria-label="Search cards">
      </div>
      <div class="pick-body">${body}</div>
      <div class="pick-foot"><span class="hint">Platoon ${state.current.tanks.reduce((a, x) => a + Cat.entryCost(x), 0)} / ${state.current.limit}</span><button class="btn" data-close>Done</button></div>`;
    d.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => d.close()));
    d.querySelectorAll('details.pick-sec').forEach((el) => el.addEventListener('toggle', () => { if (!picker.q) { if (el.open) picker.open.add(el.dataset.sec); else picker.open.delete(el.dataset.sec); } }));
    d.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { picker.cat = b.dataset.cat; picker.q = ''; renderPicker(); d.querySelector('.pick-body').scrollTop = 0; }));
    const qi = $('#pickQ');
    qi.oninput = () => { picker.q = qi.value; const pos = qi.selectionStart; const st = d.querySelector('.pick-body').scrollTop; renderPicker(); const n = $('#pickQ'); n.focus(); n.setSelectionRange(pos, pos); d.querySelector('.pick-body').scrollTop = st; };
    const keep = (fn) => () => { const st = d.querySelector('.pick-body').scrollTop; fn(); save(); renderPlatoon(); renderPicker(); d.querySelector('.pick-body').scrollTop = st; };
    d.querySelectorAll('[data-fitcard]').forEach((b) => (b.onclick = keep(() => {
      const [kind, slot, id] = b.dataset.fitcard.split('|');
      if (kind === 'crew') e.crew[slot] = id;
      else if (kind === 'mod') e.modules[slot] = id;
      else (e[slot] = e[slot] || []).push(id);
      toast(card((kind === 'crew' ? 'crew:' : kind === 'mod' ? 'module:' : 'upgrade:') + id).name + ' fitted');
    })));
    d.querySelectorAll('[data-unfit]').forEach((b) => (b.onclick = keep(() => {
      const [kind, slot] = b.dataset.unfit.split('|');
      if (kind === 'crew') delete e.crew[slot];
      else if (kind === 'mod') delete e.modules[slot];
      else e[kind].splice(+slot, 1);
      if (!(e.equipment || []).includes('wet-ammo-rack') && (e.ammo || []).length > 3) e.ammo = e.ammo.slice(0, 3);
    })));
  }

  // Card preview dialog: tanks from the list, fitted cards by name.
  function preview(key) {
    const d = $('#preview');
    let html = '', foot = '';
    if (key.startsWith('tank:')) {
      const t = byId[key.slice(5)];
      const fitsOnly = D.modules.filter((m) => m.tanks.includes(t.id));
      html = tankCard(t, true) + (fitsOnly.length ? `<h4 style="margin:12px 0 6px">Modules made for this tank</h4><ul class="mini-list">${fitsOnly.map((m) => `<li><b>${esc(m.name)}</b> <span class="pts">${m.cost}</span><br><span class="hint">${SUBNAME[m.sub]}. ${esc(m.summary)}</span></li>`).join('')}</ul>` : '');
      foot = `<button class="btn" data-add-preview="${t.id}">Add to platoon</button>`;
    } else {
      const c = card(key);
      html = otherCard(c);
    }
    d.innerHTML = `<div class="dlg-body">${html}</div><div class="dlg-foot">${foot}<button class="btn ghost" data-close>Close</button></div>`;
    d.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => d.close()));
    const add = d.querySelector('[data-add-preview]');
    if (add) add.onclick = () => { addTank(add.dataset.addPreview); d.close(); };
    d.showModal();
  }
  function addTank(id) {
    state.current.tanks.push({ uid: uid(), tankId: id, crew: {}, modules: {}, equipment: [], ammo: [], consumable: [] });
    save(); renderPlatoon(); toast(byId[id].name + ' added');
  }

  function entryHtml(e, i, usedUnique) {
    const t = byId[e.tankId];
    if (!t) return '';
    const eff = Cat.effective(e);
    const s = eff.stats;
    const cost = Cat.entryCost(e);
    const initSub = s.initMove || s.initShoot ? `Move ${s.init + s.initMove} / Shoot ${s.init + s.initShoot}` : '';
    const fitted = fittedHtml(e, i);
    return `<article class="tank-entry">
      <header>${nat(t.nation)}<h3>${esc(t.name)}<small>${tankMeta(t)}, base ${t.cost}</small></h3><span class="total">${cost}</span>
        <button class="icon-btn" data-dup="${i}" title="Copy this tank" aria-label="Copy ${esc(t.name)}">Copy</button>
        <button class="icon-btn" data-del="${i}" title="Remove" aria-label="Remove ${esc(t.name)}">&times;</button></header>
      ${Art.plate(t)}
      <div class="statline">${statCell('Firepower', t.fp, s.fp)}${statCell('Survivability', t.sv, s.sv)}${statCell('Mobility', t.mob, s.mob)}${statCell('Initiative', t.init, s.init, initSub)}${statCell('Hit Points', t.hp, s.hp)}</div>
      ${hpBar(eff.hpBar)}
      ${eff.rules.length ? `<div class="rules-line">${eff.rules.map((r) => `<span class="kw">${esc(r)}</span>`).join(' ')}</div>` : ''}
      <div class="slots">${fitted}<button class="btn fit-btn" data-picker="${i}">Fit cards</button></div>
    </article>`;
  }

  function renderPlatoon() {
    const el = $('#view-platoon');
    const p = state.current;
    const total = p.tanks.reduce((a, e) => a + Cat.entryCost(e), 0);
    const warn = Cat.warnings(p);
    const usedUnique = new Set();
    p.tanks.forEach((e) => Object.values(e.crew || {}).forEach((id) => { const c = card('crew:' + id); if (c && c.unique) usedUnique.add(id); }));
    const saved = state.platoons.map((q) => `<div class="row"><b>${esc(q.name)}</b><span class="hint">${q.tanks.length} tanks, ${q.tanks.reduce((a, e) => a + Cat.entryCost(e), 0)}/${q.limit}</span>${q === p ? '<span class="badge">Open</span>' : `<button class="btn small ghost" data-open="${q.id}">Open</button>`}<button class="icon-btn" data-remove-platoon="${q.id}" aria-label="Delete ${esc(q.name)}">&times;</button></div>`).join('');
    el.innerHTML = `<div class="builder">
      ${catalogueHtml()}
      <div>
        <div class="platoon-bar">
          <input type="text" id="pName" value="${esc(p.name)}" aria-label="Platoon name">
          <label class="limit">Limit <input type="number" id="pLimit" min="0" step="5" value="${p.limit}"></label>
          <label class="check limit"><input type="checkbox" id="pSingle" ${p.singleNation ? 'checked' : ''}> One nation</label>
        </div>
        <div class="gauge ${p.limit && total > p.limit ? 'over' : ''}">
          <div class="gauge-row"><span class="cost">${total} <small>/ ${p.limit} Cost</small></span><span class="left">${p.limit ? (p.limit - total >= 0 ? `${p.limit - total} left` : `${total - p.limit} over`) : ''}</span></div>
          ${gaugeSvg(total, p.limit)}
        </div>
        ${warn.length ? `<ul class="warnings">${warn.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
        ${p.tanks.length ? p.tanks.map((e, i) => entryHtml(e, i, usedUnique)).join('') : `<div class="empty">${Art.parade()}<p>No tanks yet. Add one from the list. 50 Cost suits a first game, 200 is the standard.</p></div>`}
        <div class="filters" style="margin-top:14px">
          <button class="btn" id="printBtn" ${p.tanks.length ? '' : 'disabled'}>Print platoon sheet</button>
          <button class="btn ghost" id="newBtn">New platoon</button>
          <button class="btn ghost" id="exportBtn">Export backup</button>
          <button class="btn ghost" id="importBtn">Import backup</button>
        </div>
        <div class="panel"><h3 style="margin-bottom:6px">Saved platoons</h3><div class="saved-list">${saved}</div><p class="hint" style="margin-top:8px">Saved in this browser only. Export a backup to move platoons to another device.</p></div>
      </div>
    </div>`;
    bindPlatoon();
  }

  const v0 = () => $('#view-platoon');
  function bindPlatoon() {
    const p = state.current;
    const rerender = () => { save(); renderPlatoon(); };
    $('#catPanel summary').onclick = () => { state.catOpen = !$('#catPanel').open; };
    v0().querySelectorAll('details.cat-type').forEach((d) => d.addEventListener('toggle', () => { if (state.catFilter.type) return; if (d.open) state.typeOpen.add(d.dataset.typeSec); else state.typeOpen.delete(d.dataset.typeSec); }));
    v0().querySelectorAll('[data-type]').forEach((b) => (b.onclick = () => { state.catFilter.type = b.dataset.type; Store.set('catType', b.dataset.type); renderPlatoon(); }));
    v0().querySelectorAll('[data-nation]').forEach((b) => (b.onclick = () => { state.catFilter.nation = b.dataset.nation; state.catFilter.q = ''; Store.set('catNation', b.dataset.nation); renderPlatoon(); const l = $('#catPanel .list'); if (l) l.scrollTop = 0; }));
    $('#fQ').oninput = (ev) => { state.catFilter.q = ev.target.value; const pos = ev.target.selectionStart; renderPlatoon(); const q = $('#fQ'); q.focus(); q.setSelectionRange(pos, pos); };
    $('#fOwned').onchange = (ev) => { state.ownedOnly = ev.target.checked; rerender(); };
    $('#pName').onchange = (ev) => { p.name = ev.target.value.trim() || 'Platoon'; rerender(); };
    $('#pLimit').onchange = (ev) => { p.limit = Math.max(0, parseInt(ev.target.value, 10) || 0); rerender(); };
    $('#pSingle').onchange = (ev) => { p.singleNation = ev.target.checked; rerender(); };
    const v = $('#view-platoon');
    v.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => addTank(b.dataset.add)));
    v.querySelectorAll('[data-preview]').forEach((b) => (b.onclick = () => preview(b.dataset.preview)));
    v.querySelectorAll('[data-picker]').forEach((b) => (b.onclick = () => openPicker(+b.dataset.picker, 'crew')));
    v.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { p.tanks.splice(+b.dataset.del, 1); rerender(); }));
    v.querySelectorAll('[data-dup]').forEach((b) => (b.onclick = () => {
      const src = p.tanks[+b.dataset.dup];
      const copy = JSON.parse(JSON.stringify(src)); copy.uid = uid();
      // Unique Crew can't be copied
      Object.keys(copy.crew).forEach((k) => { const c = card('crew:' + copy.crew[k]); if (c && c.unique) delete copy.crew[k]; });
      p.tanks.splice(+b.dataset.dup + 1, 0, copy); rerender();
    }));
    v.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => {
      const [i, kind, slot] = b.dataset.rm.split('|'); const e = p.tanks[+i];
      if (kind === 'crew') delete e.crew[slot];
      else if (kind === 'mod') delete e.modules[slot];
      else e[kind].splice(+slot, 1);
      if (!(e.equipment || []).includes('wet-ammo-rack') && (e.ammo || []).length > 3) e.ammo = e.ammo.slice(0, 3);
      rerender();
    }));
    v.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { state.current = state.platoons.find((q) => q.id === b.dataset.open); rerender(); }));
    v.querySelectorAll('[data-remove-platoon]').forEach((b) => (b.onclick = () => {
      const q = state.platoons.find((x) => x.id === b.dataset.removePlatoon);
      if (!confirm(`Delete "${q.name}"? This can't be undone.`)) return;
      state.platoons = state.platoons.filter((x) => x !== q);
      if (state.current === q) state.current = state.platoons[0] || null;
      if (!state.current) newPlatoon(true);
      rerender();
    }));
    $('#newBtn').onclick = () => newPlatoon();
    $('#printBtn').onclick = () => PrintSheet.platoon(state.current);
    $('#exportBtn').onclick = exportBackup;
    $('#importBtn').onclick = () => $('#importFile').click();
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ app: 'wot-tool', version: 1, platoons: state.platoons, owned: state.owned }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'wot-platoons-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('#importFile').onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!Array.isArray(j.platoons)) throw new Error('bad');
      const ids = new Set(state.platoons.map((p) => p.id));
      let n = 0;
      j.platoons.forEach((p) => { if (p && Array.isArray(p.tanks)) { if (ids.has(p.id)) p.id = uid(); p.tanks = p.tanks.filter((e) => byId[e.tankId]); state.platoons.push(p); n++; } });
      (j.owned || []).forEach((id) => { if (byId[id] && !isOwned(id)) state.owned.push(id); });
      save(); renderPlatoon(); toast(`Imported ${n} platoon${n === 1 ? '' : 's'}`);
    } catch (e) { toast('That file is not a platoon backup from this site.'); }
    ev.target.value = '';
  };


  // ---------- collection ----------
  function renderCollection() {
    const el = $('#view-collection');
    const n = state.owned.length;
    const sections = ['germany', 'ussr', 'usa', 'uk'].map((nation) => {
      const ts = D.tanks.filter((t) => t.nation === nation);
      const own = ts.filter((t) => isOwned(t.id)).length;
      const groups = Object.keys(TYPES).map((ty) => {
        const list = ts.filter((t) => t.type === ty).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
        if (!list.length) return '';
        return `<div class="coll-type"><h4>${TYPES[ty]}</h4>${list.map((t) => `<label class="coll-row"><input type="checkbox" data-own="${t.id}" ${isOwned(t.id) ? 'checked' : ''}><span class="coll-name">${esc(t.name)}</span><span class="hint">Tier ${ROMAN[t.tier]}${t.starter ? ', Starter Set' : t.wave ? ', wave ' + t.wave : ''}</span></label>`).join('')}</div>`;
      }).join('');
      return `<section class="panel coll-nation"><header>${nat(nation)}<h3>${NATIONS[nation]}</h3><span class="hint">${own} of ${ts.length}</span>
        <button class="btn small ghost" data-own-all="${nation}">${own === ts.length ? 'Clear all' : 'Tick all'}</button></header>${groups}</section>`;
    }).join('');
    el.innerHTML = `<div class="view-head"><h2>My collection</h2><p>Tick the tanks you own. "Owned only" in the builder and on the Cards tab then shows just these, plus the modules made for them.</p></div>
      <div class="filters">
        <span class="coll-count"><b>${n}</b> of ${D.tanks.length} tanks owned</span>
        <button class="btn small" data-starter>Tick the Starter Set</button>
        <button class="btn small ghost" id="collExport">Export collection</button>
        <button class="btn small ghost" id="collImport">Import collection</button>
        ${n ? '<button class="btn small danger" id="collClear">Clear collection</button>' : ''}
      </div>
      <div class="coll-grid">${sections}</div>
      <p class="hint" style="margin-top:12px">Saved in this browser. Export the collection to keep a copy or move it to another device; the platoon backup on the Platoon tab includes it too.</p>`;
    el.querySelectorAll('[data-own]').forEach((c) => (c.onchange = () => { toggleOwned(c.dataset.own, c.checked); renderCollection(); }));
    el.querySelectorAll('[data-own-all]').forEach((b) => (b.onclick = () => {
      const ts = D.tanks.filter((t) => t.nation === b.dataset.ownAll);
      const all = ts.every((t) => isOwned(t.id));
      ts.forEach((t) => toggleOwned(t.id, !all));
      renderCollection();
    }));
    el.querySelector('[data-starter]').onclick = () => { D.tanks.filter((t) => t.starter).forEach((t) => toggleOwned(t.id, true)); renderCollection(); toast('Starter Set tanks ticked'); };
    $('#collExport').onclick = () => {
      const blob = new Blob([JSON.stringify({ app: 'wot-tool', kind: 'collection', version: 1, owned: state.owned.slice().sort() }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'wot-collection.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#collImport').onclick = () => $('#importCollection').click();
    const clr = $('#collClear');
    if (clr) clr.onclick = () => { if (!confirm('Untick every tank in your collection?')) return; state.owned = []; save(); renderCollection(); };
  }
  $('#importCollection').onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!Array.isArray(j.owned)) throw new Error('bad');
      const ids = j.owned.filter((id) => byId[id]);
      if (state.owned.length && !confirm(`Replace your collection (${state.owned.length} tanks) with the ${ids.length} tanks in this file?`)) { ev.target.value = ''; return; }
      state.owned = ids; save(); renderCollection(); toast(`Collection imported: ${ids.length} tanks`);
    } catch (e) { toast('That file is not a collection or backup from this site.'); }
    ev.target.value = '';
  };

  // ---------- cards ----------
  function tankCard(t, inPreview) {
    return `<article class="gcard"><div class="gcard-head">${nat(t.nation)}<h3>${esc(t.name)}<small>${TYPES[t.type]}, tier ${ROMAN[t.tier]}</small></h3><div class="cost">${t.cost}<small>Cost</small></div></div>
      ${Art.plate(t)}
      <div class="gcard-body"><div class="statline">${statCell('Firepower', 0, t.fp).replace(' up', '')}${statCell('Surviv.', 0, t.sv).replace(' up', '')}${statCell('Mobility', 0, t.mob).replace(' up', '')}${statCell('Initiative', 0, t.init).replace(' up', '')}${statCell('HP', 0, t.hp).replace(' up', '')}</div>
      ${hpBar(t.hpBar)}
      ${t.rules.length ? `<div>${t.rules.map((r) => `<span class="kw">${esc(r)}</span>`).join('')}</div>` : ''}
      <div class="crew">Crew: ${t.crew.map(esc).join(', ')}</div></div>
      <div class="gcard-foot"><span>${[t.wave && 'Wave ' + t.wave, t.starter && 'Starter Set', t.code].filter(Boolean).join(', ')}</span>${inPreview ? '' : `<label><input type="checkbox" data-own="${t.id}" ${isOwned(t.id) ? 'checked' : ''}> Owned</label>`}</div></article>`;
  }
  function otherCard(c) {
    const sub = c.kind === 'crew' ? (c.unique ? 'Unique crew' : 'Crew') + ', ' + c.position : SUBNAME[c.sub] + (c.kind === 'module' ? ' module' : ' upgrade');
    const fits = c.tanks && c.tanks.length ? `<p class="hint">Fits: ${c.tanks.map((id) => esc(byId[id].name)).join(', ')}</p>` : '';
    const restr = c.restriction ? `<p class="hint">Only: ${esc(c.restriction)}</p>` : '';
    const body = c.kind === 'crew' ? c.skills.map((k) => `<p><b>${esc(k)}.</b> ${esc((D.skills[k] || {}).summary || '')}</p>`).join('') : `<p>${esc(c.summary)}</p>`;
    return `<article class="gcard"><div class="gcard-head">${roleIcon(c)}${nat(c.nation)}<h3>${esc(c.name)}${c.unique ? ' ★' : ''}<small>${sub}</small></h3><div class="cost">${c.cost}<small>Cost</small></div></div>
      <div class="gcard-body">${fits}${restr}${body}</div><div class="gcard-foot"><span>${c.wave ? 'Wave ' + c.wave : ''}</span><span>${c.code || ''}</span></div></article>`;
  }
  function renderCards() {
    const el = $('#view-cards');
    const f = state.cardFilter;
    const q = f.q.trim().toLowerCase();
    const natOk = (c) => !f.nation || (Array.isArray(c.nation) ? c.nation.includes(f.nation) : c.nation === f.nation);
    const textOk = (c) => !q || (c.name + ' ' + (c.summary || '') + ' ' + (c.skills || []).join(' ')).toLowerCase().includes(q);
    // Cards sit in closed sections: tanks by nation, the rest by position or type. A search opens what matches.
    const section = (key, icon, title, cards, unit, force) => !cards.length ? '' : `<details class="card-group" data-group="${key}" ${q || force || state.cardOpen.has(key) ? 'open' : ''}><summary>${icon}<h3>${title}</h3><span class="hint">${cards.length} ${unit}${cards.length === 1 ? '' : 's'}</span></summary><div class="card-grid">${cards.join('')}</div></details>`;
    let html = '';
    if (f.kind === 'tanks') {
      const list = D.tanks.filter((t) => natOk(t) && textOk(t) && (!state.ownedOnly || isOwned(t.id)));
      html = ['germany', 'ussr', 'usa', 'uk'].map((n) => section('tanks:' + n, nat(n), NATIONS[n], list.filter((t) => t.nation === n).map((t) => tankCard(t)), 'tank', f.nation === n)).join('');
    } else {
      const src = { crew: D.crew, modules: D.modules, upgrades: D.upgrades }[f.kind];
      const list = src.filter((c) => natOk(c) && textOk(c) && cardOwned(c)).sort((a, b) => a.name.localeCompare(b.name));
      const groups = {
        crew: [['Commander', 'commander'], ['Gunner', 'gunner'], ['Driver', 'driver'], ['Radio Operator', 'radio'], ['Loader', 'loader'], ['Any', 'commander', 'Any position']],
        modules: MOD_SUBS.map((k) => [k, k, SUBNAME[k]]),
        upgrades: UP_SUBS.map((k) => [k, k, SUBNAME[k]]),
      }[f.kind];
      html = groups.map(([key, icon, title]) => section(f.kind + ':' + key, Icons.svg(icon, 'role'), title || key, list.filter((c) => (f.kind === 'crew' ? c.position : c.sub) === key).map(otherCard), 'card', false)).join('');
    }
    const kinds = [['tanks', 'Tanks'], ['crew', 'Crew'], ['modules', 'Modules'], ['upgrades', 'Upgrades']];
    el.innerHTML = `<div class="view-head"><h2>Cards</h2><p>Stats and costs from the printed cards, effects in short form. Mark the tanks you own on the Collection tab.</p></div>
      <div class="filters">
        <div class="seg" role="group" aria-label="Card type">${kinds.map(([k, l]) => `<button data-kind="${k}" aria-pressed="${f.kind === k}">${l}</button>`).join('')}</div>
        <select id="cNation" aria-label="Nation"><option value="">All nations</option>${Object.entries(NATIONS).map(([k, v]) => `<option value="${k}" ${f.nation === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input type="search" id="cQ" placeholder="Search names and effects" value="${esc(f.q)}" aria-label="Search cards" style="flex:1 1 160px">
        <label class="check"><input type="checkbox" id="cOwned" ${state.ownedOnly ? 'checked' : ''}> Owned only</label>
      </div>
      <div class="card-groups">${html || '<p class="hint">No cards match.</p>'}</div>`;
    el.querySelectorAll('details.card-group').forEach((d) => d.addEventListener('toggle', () => {
      if (f.q.trim() || d.dataset.group === 'tanks:' + f.nation) return; // forced open by the filter, so don't remember it
      if (d.open) state.cardOpen.add(d.dataset.group); else state.cardOpen.delete(d.dataset.group);
    }));
    el.querySelectorAll('[data-kind]').forEach((b) => (b.onclick = () => { f.kind = b.dataset.kind; renderCards(); }));
    $('#cNation').onchange = (ev) => { f.nation = ev.target.value; renderCards(); };
    $('#cQ').oninput = (ev) => { f.q = ev.target.value; const pos = ev.target.selectionStart; renderCards(); const i = $('#cQ'); i.focus(); i.setSelectionRange(pos, pos); };
    $('#cOwned').onchange = (ev) => { state.ownedOnly = ev.target.checked; save(); renderCards(); };
    el.querySelectorAll('[data-own]').forEach((c) => (c.onchange = () => toggleOwned(c.dataset.own, c.checked)));
  }

  // ---------- rules index ----------
  function renderRules() {
    const el = $('#view-rules');
    const q = state.rulesQ.trim().toLowerCase();
    const hi = (s) => { const e = esc(s); if (!q) return e; return e.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), (m) => `<mark>${m}</mark>`); };
    const groups = WOT_RULES.map((g, gi) => {
      const items = g.items.filter((r) => !q || (r.t + ' ' + r.b).toLowerCase().includes(q));
      if (!items.length) return '';
      return `<h3 id="rg${gi}">${esc(g.group)}</h3><div class="rule-index">${items.map((r) => `<div class="rule"><header><h4>${hi(r.t)}</h4><span class="ref">${esc(r.ref)}</span></header><p>${hi(r.b)}</p></div>`).join('')}</div>`;
    }).join('');
    el.innerHTML = `<div class="read rules-page"><div class="view-head"><h2>Rules index</h2><p>Short summaries with page references. The rulebook has the full wording.</p></div>
      <div class="filters"><input type="search" id="rQ" placeholder="Search rules, e.g. cover, wall, repair" value="${esc(state.rulesQ)}" aria-label="Search rules" style="flex:1"></div>
      ${q ? '' : `<nav class="toc">${WOT_RULES.map((g, gi) => `<a href="#rg${gi}" data-jump="rg${gi}">${esc(g.group)}</a>`).join('')}</nav>`}
      <div class="rules-body">${groups || '<p class="hint">Nothing found. Try a shorter word.</p>'}</div></div>`;
    $('#rQ').oninput = (ev) => { state.rulesQ = ev.target.value; const pos = ev.target.selectionStart; renderRules(); const i = $('#rQ'); i.focus(); i.setSelectionRange(pos, pos); };
    el.querySelectorAll('[data-jump]').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  }

  // ---------- quick reference ----------
  // Top-down tank for diagrams: hull, turret and barrel pointing along +x.
  function tankTop(x, y, rot, cls) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})" class="${cls}"><rect x="-13" y="-8" width="26" height="16" rx="2.5"/><circle r="5"/><rect x="3" y="-1.3" width="15" height="2.6" rx="1"/></g>`;
  }
  function diagrams() {
    const closeR = `<svg viewBox="0 0 220 110" class="diag" role="img" aria-label="Close Range: shooter within one Measuring Arrow of the target">
      ${tankTop(40, 55, 0, 'dg-a')}
      <g class="dg-arrow"><path d="M56 55 H150"/><path d="M146 45 L168 55 L146 65 Z"/></g>
      ${tankTop(184, 55, 180, 'dg-t')}
      <text x="110" y="32" text-anchor="middle" class="dg-txt">within one Measuring Arrow</text>
      <text x="110" y="92" text-anchor="middle" class="dg-txt dg-minus">-1 Defence die</text></svg>`;
    const side = `<svg viewBox="0 0 220 110" class="diag" role="img" aria-label="Side Shot: part of the shooter's hull is behind the target's front">
      <path d="M113 4 V96" class="dg-line"/>
      <text x="117" y="13" class="dg-txt">front of target</text>
      ${tankTop(100, 56, 0, 'dg-t')}
      ${tankTop(58, 22, 30, 'dg-a')}
      ${tankTop(176, 78, 200, 'dg-a dg-ok')}
      <text x="6" y="105" class="dg-txt dg-minus">behind the front: -1</text>
      <text x="214" y="105" text-anchor="end" class="dg-txt">in front: no change</text></svg>`;
    const cover = `<svg viewBox="0 0 220 110" class="diag" role="img" aria-label="In Cover: Line of Sight to three of the four corners is blocked">
      ${tankTop(26, 85, -20, 'dg-a')}
      <path d="M26 85 L171 22" class="dg-los dg-blocked"/><path d="M26 85 L197 22" class="dg-los dg-blocked"/>
      <path d="M26 85 L171 38" class="dg-los dg-blocked"/><path d="M26 85 L197 38" class="dg-los"/>
      <g class="dg-woods"><circle cx="150" cy="38" r="10"/><circle cx="142" cy="31" r="7"/><circle cx="158" cy="31" r="7"/></g>
      ${tankTop(184, 30, 180, 'dg-t')}
      <text x="214" y="105" text-anchor="end" class="dg-txt dg-plus">3 of 4 corners hidden: +1</text></svg>`;
    const arc = `<svg viewBox="0 0 220 120" class="diag" role="img" aria-label="Assault Gun: targets wholly in the front 180 degree arc, or partly directly ahead">
      <path d="M86 4 V116 H218 V4 Z" class="dg-arc"/>
      <path d="M86 4 V116" class="dg-line"/>
      <rect x="86" y="49" width="132" height="22" class="dg-ahead"/>
      ${tankTop(73, 60, 0, 'dg-a')}
      ${tankTop(160, 24, 0, 'dg-t')}
      ${tankTop(82, 98, 0, 'dg-t dg-ok')}
      ${tankTop(30, 20, 0, 'dg-t dg-ok')}
      <text x="214" y="114" text-anchor="end" class="dg-txt dg-plus">front arc</text>
      <text x="6" y="114" class="dg-txt dg-minus">behind: no shot</text></svg>`;
    return { closeR, side, cover, arc };
  }

  const MODE_LINE = {
    'assault': 'Attacker places two Objectives near the Defender\'s edge. Two Victory Points by turn 8 wins, else the Defender wins.',
    'encounter': 'One Objective in the centre. First to three Victory Points, from turn 2.',
    'capture-base': 'Each player places an Objective near the enemy edge. Two or more points and more than your opponent wins.',
    'free-for-all': 'Last Platoon with a working Tank wins. On time: most Cost destroyed.',
  };
  function renderReference() {
    const I = Icons.svg;
    const dg = diagrams();
    const types = [['light', 'Light', 'Friendly Tanks shooting a target within Close Range of it gain +1 Firepower. Does not stack.'], ['medium', 'Medium', 'Re-roll one blank Attack die.'], ['heavy', 'Heavy', 'Re-roll one blank Defence die.'], ['td', 'Tank destroyer', '+1 Survivability while In Cover, kept even if Cover is cancelled.'], ['spg', 'SPG', 'Other Tanks don\'t block its Line of Sight.']];
    $('#view-reference').innerHTML = `<div class="view-head qr-head"><h2>Quick reference</h2><p>Two pages: playing a turn, then the battlefield and platoon. Page numbers are for the rulebook.</p>
        <div class="print-btns"><button class="btn small" data-print="A4">${I('print')} Print A4</button><button class="btn small" data-print="letter">${I('print')} Print Letter</button></div></div>
      <div class="qr qr-page">
      <section class="panel qr-turn"><h3>Turn sequence <span class="ref">p. 6-18</span></h3>
        <div class="phases">
          <div class="phase"><div class="ph-ic">${I('move')}</div><h4>1. Movement</h4><p><b>Lowest</b> Initiative first. Up to ${I('mob', 'in')} Mobility moves along the arrow Tail, then a Movement token. No token: Stationary.</p></div>
          <div class="ph-arrow">${I('arrow')}</div>
          <div class="phase"><div class="ph-ic">${I('shoot')}</div><h4>2. Shooting</h4><p><b>Highest</b> Initiative first. Line of Sight, roll ${I('fp', 'in')} Attack dice, target rolls ${I('sv', 'in')} Defence dice.</p></div>
          <div class="ph-arrow">${I('arrow')}</div>
          <div class="phase"><div class="ph-ic">${I('command')}</div><h4>3. Command</h4><p>Victory check, one ${I('repair', 'in')} Repair roll per Tank, roll Advantage, clear tokens, shuffle Criticals.</p></div>
        </div>
        <p class="hint">Advantage wins Initiative ties. Roll three dice: most Critical Hits, then most Hits.</p></section>
      <section class="panel"><h3>Tank card stats</h3>
        <div class="stat-key">
          <div>${I('fp')}<b>Firepower</b><span>Attack dice rolled</span></div>
          <div>${I('sv')}<b>Survivability</b><span>Starting Defence dice</span></div>
          <div>${I('mob')}<b>Mobility</b><span>Moves per turn</span></div>
          <div>${I('init')}<b>Initiative</b><span>Order to move and shoot</span></div>
          <div>${I('hp')}<b>Hit Points</b><span>All red left: In-the-red</span></div>
          <div>${I('cost')}<b>Cost</b><span>200 is standard</span></div>
        </div></section>
      <section class="panel"><h3>Dice</h3>
        <div class="dice-row">${I('blank', 'die')}${I('blank', 'die')}${I('blank', 'die')}${I('hit', 'die')}${I('hit', 'die')}${I('crit', 'die')}</div>
        <div class="dice-key"><span>${I('blank', 'die-s')} 3 blank: miss</span><span>${I('hit', 'die-s')} 2 Hit</span><span>${I('crit', 'die-s')} 1 Critical Hit</span></div>
        <p class="hint">${I('reroll', 'in')} Re-roll before modifying. Each die is re-rolled once and modified once at most.</p></section>
      <section class="panel"><h3>${I('sv', 'h-ic')}Defence dice pool <span class="ref">p. 14-15</span></h3>
        <div class="pool2">
          <div class="pl base">${I('sv')}<b>S</b><span>Target's Survivability</span></div>
          <div class="pl plus">${I('mob')}<b>+1</b><span>per move by the shooter</span></div>
          <div class="pl plus">${I('mob')}<b>+1</b><span>per move by the target</span></div>
          <div class="pl plus">${I('woods')}<b>+1</b><span>target In Cover</span></div>
          <div class="pl plus">${I('td')}<b>+1</b><span>Tank destroyer In Cover</span></div>
          <div class="pl minus">${I('arrow')}<b>-1</b><span>Close Range</span></div>
          <div class="pl minus">${I('shoot')}<b>-1</b><span>Side Shot (Fortress 0, Light Flank -2)</span></div>
          <div class="pl cap">${I('blank')}<b>6</b><span>maximum dice</span></div>
        </div></section>
      <section class="panel"><h3>${I('shoot', 'h-ic')}Shooting <span class="ref">p. 10-17</span></h3>
        <ol class="steps"><li>Roll ${I('fp', 'in')} Firepower plus cards. Stationary: re-roll misses. Medium: re-roll one blank.</li>
        <li>Target rolls the Defence pool. Heavy: re-roll one blank.</li>
        <li>Each Defence ${I('crit', 'in')} cancels a result the defender picks; each ${I('hit', 'in')} cancels one the shooter picks.</li>
        <li>Hull Down (Cover on a Hill or behind a Wall): discard one Hit. The Wall is destroyed.</li>
        <li>Each ${I('hit', 'in')} removes one Hit Point. Each ${I('crit', 'in')} draws a Critical Card.</li></ol></section>
      <section class="panel qr-diagrams"><h3>Range, flank and cover <span class="ref">p. 11-15</span></h3>
        <div class="diag-row"><figure>${dg.closeR}<figcaption>Close Range</figcaption></figure><figure>${dg.side}<figcaption>Side Shot</figcaption></figure><figure>${dg.cover}<figcaption>In Cover</figcaption></figure></div></section>
      <section class="panel"><h3>Special rules <span class="ref">p. 18</span></h3>
        <table class="qt"><tr><td><b>Arrow Shot</b></td><td>Attacking: one ${I('crit', 'in')} must become ${I('hit', 'in')}</td></tr>
        <tr><td><b>Big Gun</b></td><td>Attacking: may turn one ${I('hit', 'in')} into ${I('crit', 'in')}</td></tr>
        <tr><td><b>High Explosive</b></td><td>Discard every plain ${I('hit', 'in')} before damage</td></tr>
        <tr><td><b>Assault Gun</b></td><td>Line of Sight from hull front; front arc or directly ahead only</td></tr>
        <tr><td><b>Fortress</b></td><td>Side Shots remove no Defence die</td></tr>
        <tr><td><b>Light Flank</b></td><td>Side Shots remove one extra Defence die</td></tr></table></section>
      <section class="panel"><h3>Tank types <span class="ref">p. 18</span></h3>
        <div class="type-list">${types.map(([k, n, d]) => `<div>${I(k, 'type-ic')}<b>${n}</b><span>${d}</span></div>`).join('')}</div></section>
      </div>
      <div class="qr qr-page qr-page-2">
      <h3 class="qr-page-title">Battlefield and platoon</h3>
      <section class="panel"><h3>${I('move', 'h-ic')}Movement <span class="ref">p. 8-9</span></h3>
        <ol class="steps"><li>Lowest Initiative moves first, working up.</li>
        <li>Lay the Measuring Arrow touching the Tank, pointing any way. Place the Tank anywhere along it, hull square against the Tail. That is one move.</li>
        <li>Repeat up to ${I('mob', 'in')} Mobility, then place a Movement token showing the number of moves.</li></ol>
        <div class="mini-grid"><div><b>Stationary</b><span>No token. Re-roll misses when Shooting.</span></div><div><b>Evasive</b><span>Take a token up to Mobility without moving.</span></div><div><b>Buildings</b><span>The move stops where the arrow meets one.</span></div><div><b>Walls</b><span>Drive over; the Wall is removed.</span></div></div></section>
      <section class="panel"><h3>${I('shoot', 'h-ic')}Line of Sight and cover <span class="ref">p. 10-13</span></h3>
        <div class="los-row"><figure>${dg.arc}<figcaption>Assault Gun field of fire</figcaption></figure>
        <ul class="tight"><li>Draw from the centre of the turret to any part of the target. No range limit.</li>
        <li>Blocked by other Tanks, ${I('building', 'in')} Buildings, ${I('hill', 'in')} Hills and ${I('wreck', 'in')} destroyed Tanks. SPGs ignore Tanks.</li>
        <li><b>Assault Gun:</b> from the hull front; targets wholly in the front arc, or partly dead ahead.</li>
        <li><b>In Cover:</b> three of four corners hidden behind Cover.</li>
        <li><b>Hull Down:</b> In Cover on a Hill or behind a Wall: discard one Hit. A Wall is then destroyed.</li></ul></div></section>
      <section class="panel"><h3>Terrain <span class="ref">p. 9-13</span></h3>
        <table class="qt icon-table"><tr><th></th><th>Terrain</th><th>${I('move', 'in')} Moving</th><th>${I('shoot', 'in')} Shooting</th></tr>
        <tr><td>${I('woods')}</td><td>Woods</td><td>No penalty</td><td>Concealing: gives Cover</td></tr>
        <tr><td>${I('hill')}</td><td>Hill</td><td>No penalty</td><td>Blocks behind. Cover and Hull Down more than an arrow from its edge</td></tr>
        <tr><td>${I('building')}</td><td>Building</td><td>Impassable</td><td>Blocks Line of Sight</td></tr>
        <tr><td>${I('wall')}</td><td>Wall</td><td>Cross, then removed</td><td>Cover and Hull Down; destroyed when shot through</td></tr>
        <tr><td>${I('wreck')}</td><td>Destroyed Tank</td><td>Impassable</td><td>Blocks Line of Sight</td></tr></table></section>
      <section class="panel"><h3>${I('command', 'h-ic')}Command Phase <span class="ref">p. 18</span></h3>
        <ol class="steps"><li><b>Victory:</b> check the Battle Mode. No enemy Tanks left: you win. None on either side: draw.</li>
        <li><b>Repair:</b> each Tank rolls for one Repairable Critical Card. ${I('hit', 'in')} or ${I('crit', 'in')} discards it; Damage stays.</li>
        <li><b>Advantage:</b> both roll three dice. Winner takes Initiative ties next turn.</li>
        <li><b>Reset:</b> remove Movement tokens, shuffle Critical discards back.</li></ol>
        <p class="hint">${I('repair', 'in')} Cancel cards (Large First Aid Kit) are played when the Critical is drawn and stop its Damage. Repair cards (Chocolate, Small Repair Kit) are used in step 2.</p></section>
      <section class="panel"><h3>Setup <span class="ref">p. 7</span></h3>
        <ol class="steps"><li>3' x 3' table. Roll Advantage; alternate terrain: two ${I('woods', 'in')} Woods or ${I('hill', 'in')} Hills, four ${I('building', 'in')} Buildings, then ${I('wall', 'in')} Walls. Keep them an arrow apart and from the edges.</li>
        <li>Roll Advantage: the winner picks Attacker (starts with Advantage) or Defender (picks the table edge).</li>
        <li>Deploy lowest Initiative first, against the arrow Tail from your edge.</li></ol></section>
      <section class="panel"><h3>Equipping a Tank <span class="ref">p. 19</span></h3>
        <div class="equip">
          <div><b>1</b><span>Crew per position</span></div><div><b>1</b><span>of each Module type</span></div>
          <div><b>3</b><span>Equipment</span></div><div><b>3</b><span>Ammo (4 with Wet Ammo Rack)</span></div><div><b>3</b><span>Consumables</span></div>
        </div>
        <p class="hint">Nation must match unless Universal. Same effects don't stack. One copy of each Unique Crew per Platoon.</p></section>
      <section class="panel qr-modes"><h3>Battle Modes <span class="ref">p. 22-23</span></h3>
        <div class="modes">${WOT_SCENARIOS.filter((x) => ['assault', 'encounter', 'capture-base', 'free-for-all'].includes(x.id)).map((x) => `<div class="mode">${mapSvg(x.map)}<b>${esc(x.name)}</b><span>${esc(MODE_LINE[x.id])}</span></div>`).join('')}</div></section>
      </div>
      <p class="print-only print-foot">wot.skirmishgames.app. Fan-made quick reference for the World of Tanks Miniatures Game (Gale Force Nine). Summaries only; the rulebook has the full rules.</p>`;
    document.querySelectorAll('[data-print]').forEach((b) => (b.onclick = () => printReference(b.dataset.print)));
  }
  function printReference(size) {
    let st = document.getElementById('pageSize');
    if (!st) { st = document.createElement('style'); st.id = 'pageSize'; document.head.appendChild(st); }
    st.textContent = `@page { size: ${size === 'A4' ? 'A4' : 'letter'} portrait; margin: 9mm; }`;
    const theme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = 'light';
    document.body.classList.add('printing-ref');
    document.body.classList.toggle('print-letter', size !== 'A4');
    const done = () => { document.body.classList.remove('printing-ref', 'print-letter'); document.documentElement.dataset.theme = theme; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    toast('Choose "Save as PDF" in the print dialog, scale 100%');
    setTimeout(() => window.print(), 50);
  }

  // ---------- scenarios ----------
  // A 3' x 3' table with one-foot grid lines. Terrain is drawn only where a scenario fixes the number.
  function mapSvg(m) {
    if (!m) return '';
    const grid = [33.3, 66.7].map((v) => `<path class="map-grid" d="M${v} 0V100M0 ${v}H100"/>`).join('');
    const house = ([x, y]) => `<g class="map-house" transform="translate(${x} ${y})"><rect x="-7" y="-5" width="14" height="10"/><path d="M-7 0H7"/></g>`;
    const wood = ([x, y]) => `<g class="map-wood" transform="translate(${x} ${y})"><circle cx="-5" cy="1" r="6"/><circle cx="4" cy="-3" r="7"/><circle cx="4" cy="5" r="5.5"/></g>`;
    const flag = ([x, y]) => `<g transform="translate(${x} ${y})"><circle class="map-obj" r="5.5"/><path class="map-flag" d="M-1.6 3V-3.4M-1.6 -3.4H3L1.4 -1.6L3 .2H-1.6"/></g>`;
    return `<div class="map"><svg viewBox="-2 -2 104 104" role="img" aria-label="Deployment map${m.o && m.o.length ? ` with ${m.o.length} Objective${m.o.length > 1 ? 's' : ''}` : ''}"><rect class="map-bg" x="0" y="0" width="100" height="100"/>${grid}
      ${m.a ? '<rect class="map-dz-a" x="0" y="0" width="100" height="12"/><text class="map-txt" x="50" y="8" text-anchor="middle">Attacker</text>' : ''}
      ${m.d ? '<rect class="map-dz-d" x="0" y="88" width="100" height="12"/><text class="map-txt" x="50" y="96" text-anchor="middle">Defender</text>' : ''}
      ${(m.w || []).map(wood).join('')}${(m.b || []).map(house).join('')}${(m.o || []).map(flag).join('')}</svg>${m.b ? '<small>Example terrain layout</small>' : ''}</div>`;
  }
  function scenHtml(s) {
    const stats = s.stats ? `<table class="qt">${s.stats.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table>` : '';
    return `<article class="scen"><header><h3>${esc(s.name)}</h3><span class="ref">${esc(s.source === 'official' ? s.ref : 'Fan-made')}</span></header>
      <p class="hint">${esc(s.size)}${s.author ? `. By ${esc(s.author)}` : ''}</p>${mapSvg(s.map)}<p>${esc(s.summary)}</p>${stats}<p><b>Victory.</b> ${esc(s.win)}</p></article>`;
  }
  function renderScenarios() {
    const off = WOT_SCENARIOS.filter((s) => s.source === 'official');
    const fan = WOT_SCENARIOS.filter((s) => s.source === 'fan');
    $('#view-scenarios').innerHTML = `<div class="view-head"><h2>Scenarios</h2><p>Official Battle Modes from the rulebook, then scenarios written by players.</p></div>
      <h3 style="margin:8px 0">Official Battle Modes</h3><div class="scen-list">${off.map(scenHtml).join('')}</div>
      <h3 style="margin:22px 0 8px">Fan-made</h3><p class="hint">Condensed from community documents. Credit goes to their authors; tell us if yours is listed without a name.</p><div class="scen-list">${fan.map(scenHtml).join('')}</div>`;
  }

  // ---------- fan-made supplements ----------
  function renderFan() {
    const sec = (s) => {
      let h = `<h4 style="margin:14px 0 6px">${esc(s.h)}</h4>`;
      if (s.table) h += `<div style="overflow-x:auto"><table class="qt"><tr>${s.table[0].map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${s.table.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
      if (s.list) h += `<ul>${s.list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
      if (s.note) h += `<p class="hint">${esc(s.note)}</p>`;
      return h;
    };
    $('#view-fan').innerHTML = `<div class="read"><div class="view-head"><h2>Fan-made rules and resources</h2><p>Optional house rules and tools from the community. Agree with your opponent before using them.</p></div>
      ${WOT_FAN.map((f) => `<div class="panel"><header class="view-head" style="margin-bottom:4px"><h3>${esc(f.name)}</h3><span class="ref">By ${esc(f.author)}</span></header><p>${esc(f.intro)}</p>${f.sections.map(sec).join('')}</div>`).join('')}
      <p class="hint" style="margin-top:12px">Fan scenarios are on the Scenarios tab.</p></div>`;
  }

  // ---------- about ----------
  function renderAbout() {
    const n = D.tanks.length, c = D.crew.length + D.modules.length + D.upgrades.length;
    $('#view-about').innerHTML = `<div class="read"><div class="view-head"><h2>About</h2></div>
      <p>A free fan project to make the World of Tanks Miniatures Game easier to play: build a platoon to a Cost limit, browse the cards, look up a rule mid-game and find a scenario.</p>
      <p>It covers ${n} tanks and ${c} Crew, Module and Upgrade cards from the Starter Set and expansions through wave 16. Stats, costs and keywords come from the printed cards; effects are summarised in short form, so check the card or rulebook when it matters. Wave numbers are worked out from the card numbers where a source confirms the block; blank means not confirmed yet.</p>
      <h3>Credits</h3>
      <ul class="about-list">
        <li>World of Tanks: Miniatures Game designed by Chris Townley, Casey Davies, Victor Pesch, Andrew Haught and Phil Yates, produced by Peter Simunovich and John-Paul Brisigotti, published by <a href="https://www.gf9games.com/worldoftanks/" target="_blank" rel="noopener">Gale Force Nine</a>. World of Tanks is a trademark of Wargaming.</li>
        <li>Card reference cross-check by Uncle Mark. Element of Supplies by Mark S. Other fan scenarios and rules by community members, credited where a name was given.</li>
        <li>This site is not endorsed by or affiliated with Gale Force Nine or Wargaming. No card art, logos or rulebook text are reproduced; the tank drawings and icons were made for this site.</li>
      </ul>
      <h3>Your data</h3>
      <p>Platoons and your owned tanks are saved in this browser only. Use Export backup on the Platoon tab to keep a copy or move to another device.</p>
      <h3>Contact</h3>
      <p>Made by <a href="https://boardgamegeek.com/profile/slyfoxbgg" target="_blank" rel="noopener">Ivan</a>. Spotted a wrong number or have a scenario to add? Email <a href="mailto:skirmishgames.app@gmail.com">skirmishgames.app@gmail.com</a>.</p>
      <h3>Support</h3>
      <p>This tool is free and always will be. If it saves you time at the table, you can <a href="https://buymeacoffee.com/skirmishgames" target="_blank" rel="noopener">buy me a coffee</a>.</p>
      <p><a href="https://skirmishgames.app/">More skirmish game tools</a></p></div>`;
  }

  // ---------- theme and start ----------
  function setThemeLabel() { $('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark'; }
  $('#themeBtn').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; setThemeLabel();
    try { localStorage.setItem('wot-theme', t); } catch (e) {}
  };
  document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => show(b.dataset.view)));

  load().then(() => {
    setThemeLabel();
    const h = location.hash.slice(1);
    show(['platoon', 'collection', 'cards', 'rules', 'reference', 'scenarios', 'fan', 'about'].includes(h) ? h : 'platoon');
  });
  window.WOTApp = { state };
})();
