// Site-drawn icons. Simple generic shapes, not the game's official iconography.
// Use: Icons.svg('fp') returns an <svg> that inherits text colour.
(function () {
  const S = {
    // Stats
    fp: '<path d="M10 21h4v-9c0-3.5-.7-6.5-2-9-1.3 2.5-2 5.5-2 9z" fill="currentColor"/><path d="M9 14h6" stroke="var(--ic-bg, #fff)" stroke-width="1.4"/><path d="M8.5 21.5h7" stroke="currentColor" stroke-width="1.6"/>',
    sv: '<path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="currentColor"/><path d="M12 6v12" stroke="var(--ic-bg, #fff)" stroke-width="1.3" opacity=".55"/>',
    mob: '<path d="M4 5l7 7-7 7M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
    init: '<circle cx="7" cy="15" r="4.5" fill="currentColor"/><circle cx="17" cy="15" r="4.5" fill="currentColor"/><rect x="4" y="5" width="5" height="9" rx="1.5" fill="currentColor"/><rect x="15" y="5" width="5" height="9" rx="1.5" fill="currentColor"/><rect x="9" y="9" width="6" height="4" fill="currentColor"/><circle cx="7" cy="15" r="2" fill="var(--ic-bg, #fff)" opacity=".5"/><circle cx="17" cy="15" r="2" fill="var(--ic-bg, #fff)" opacity=".5"/>',
    hp: '<rect x="2" y="9" width="4.2" height="6" rx="1" fill="#b3342c"/><rect x="7.3" y="9" width="4.2" height="6" rx="1" fill="#d9772b"/><rect x="12.6" y="9" width="4.2" height="6" rx="1" fill="#d8b832"/><rect x="17.9" y="9" width="4.2" height="6" rx="1" fill="#6d9a3a"/>',
    cost: '<ellipse cx="12" cy="7" rx="7" ry="2.6" fill="currentColor"/><path d="M5 7v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V7" fill="currentColor" opacity=".75"/><path d="M5 12v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4" fill="currentColor" opacity=".55"/>',
    // Dice faces
    blank: '<rect x="3" y="3" width="18" height="18" rx="4" fill="var(--ic-die, #fff)" stroke="currentColor" stroke-width="1.6"/>',
    hit: '<rect x="3" y="3" width="18" height="18" rx="4" fill="var(--ic-die, #fff)" stroke="currentColor" stroke-width="1.6"/><path d="M12 5.5l1.4 4 4.1-1.5-2.4 3.6 3.4 2.6-4.2.2.3 4.2L12 15.8l-2.6 2.8.3-4.2-4.2-.2 3.4-2.6-2.4-3.6 4.1 1.5z" fill="#b3342c"/>',
    crit: '<rect x="3" y="3" width="18" height="18" rx="4" fill="#2c3437" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#e3b95a" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="#e3b95a"/><path d="M12 3.8v3.4M12 16.8v3.4M3.8 12h3.4M16.8 12h3.4" stroke="#e3b95a" stroke-width="1.6"/>',
    // Phases
    move: '<path d="M3 16h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 10l7 6-7 6z" fill="currentColor"/><rect x="3" y="4" width="9" height="6" rx="1.5" fill="currentColor"/><path d="M12 7h5" stroke="currentColor" stroke-width="1.8"/>',
    shoot: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke="currentColor" stroke-width="2"/>',
    command: '<path d="M6 21V3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 4h12l-3 4 3 4H7z" fill="currentColor"/>',
    // Terrain
    woods: '<path d="M8 3l5 8H10l4 6H2l4-6H3z" fill="currentColor"/><path d="M17 6l4 7h-2.5l3 5H12.5l3-5H13z" fill="currentColor" opacity=".7"/><path d="M8 17v4M17 18v3" stroke="currentColor" stroke-width="1.8"/>',
    hill: '<path d="M1.5 19c3-7 6.5-11 10.5-11s7.5 4 10.5 11z" fill="currentColor"/><path d="M6 15.5c2-3 4-4.8 6-4.8s4 1.8 6 4.8" fill="none" stroke="var(--ic-bg, #fff)" stroke-width="1" opacity=".6"/>',
    building: '<path d="M3 11l9-7 9 7v10H3z" fill="currentColor"/><rect x="10" y="14" width="4" height="7" fill="var(--ic-bg, #fff)" opacity=".6"/><rect x="5.5" y="12.5" width="3" height="3" fill="var(--ic-bg, #fff)" opacity=".6"/><rect x="15.5" y="12.5" width="3" height="3" fill="var(--ic-bg, #fff)" opacity=".6"/>',
    wall: '<rect x="2" y="9" width="20" height="10" fill="currentColor"/><path d="M2 14h20M8 9v5M16 9v5M5 14v5M12 14v5M19 14v5" stroke="var(--ic-bg, #fff)" stroke-width="1.1" opacity=".7"/>',
    wreck: '<rect x="3" y="12" width="18" height="6" rx="3" fill="currentColor"/><rect x="7" y="8" width="8" height="4" rx="1" fill="currentColor"/><path d="M15 10l6-2" stroke="currentColor" stroke-width="1.8"/><path d="M5 3l14 18M19 3L5 21" stroke="#b3342c" stroke-width="2.4" stroke-linecap="round"/>',
    // Tank type silhouettes (side view)
    light: '<rect x="4" y="13" width="15" height="5" rx="2.5" fill="currentColor"/><path d="M6 13l1.5-2.5h8L17 13z" fill="currentColor"/><rect x="9" y="8.5" width="5" height="2.5" rx=".8" fill="currentColor"/><path d="M14 9.6h6" stroke="currentColor" stroke-width="1.3"/>',
    medium: '<rect x="2.5" y="13" width="18" height="5.5" rx="2.7" fill="currentColor"/><path d="M4.5 13l2-3h11l2 3z" fill="currentColor"/><rect x="8" y="6.5" width="7" height="3.5" rx="1" fill="currentColor"/><path d="M15 8h7.5" stroke="currentColor" stroke-width="1.6"/>',
    heavy: '<rect x="1.5" y="12.5" width="20" height="7" rx="3.5" fill="currentColor"/><path d="M3 12.5l2-3.5h13l2 3.5z" fill="currentColor"/><rect x="6.5" y="4.5" width="9.5" height="5" rx="1.2" fill="currentColor"/><path d="M16 6.8h7" stroke="currentColor" stroke-width="2.2"/>',
    td: '<rect x="2" y="13" width="19" height="6" rx="3" fill="currentColor"/><path d="M3.5 13l2.5-5h9l4 5z" fill="currentColor"/><path d="M17 9.5l6-1.2" stroke="currentColor" stroke-width="2"/>',
    spg: '<rect x="2" y="13" width="18" height="6" rx="3" fill="currentColor"/><path d="M4 13V9h10v4z" fill="currentColor"/><path d="M12 9.5l9-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    // Misc
    arrow: '<path d="M2 12h15" stroke="currentColor" stroke-width="3"/><path d="M15 6l7 6-7 6z" fill="currentColor"/>',
    reroll: '<path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M19.5 3.5v5h-5z" fill="currentColor"/>',
    repair: '<path d="M14.5 3.5a5 5 0 0 0-4.6 6.9L3.5 16.8l3.7 3.7 6.4-6.4a5 5 0 0 0 6.9-4.6l-3 3-3.2-.6-.6-3.2z" fill="currentColor"/>',
    print: '<rect x="6" y="3" width="12" height="5" fill="currentColor"/><rect x="3" y="8" width="18" height="9" rx="2" fill="currentColor"/><rect x="7" y="13" width="10" height="8" fill="var(--ic-bg, #fff)" stroke="currentColor" stroke-width="1.6"/>',
  };
  function svg(name, cls) {
    return `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${S[name] || ''}</svg>`;
  }
  window.Icons = { svg, names: Object.keys(S) };
})();
