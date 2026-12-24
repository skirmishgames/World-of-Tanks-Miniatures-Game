// Original artwork drawn for this site. Generic side views by tank type, not specific vehicles,
// and nothing traced or copied from the game's cards or books.
(function () {
  const wheel = (x, r) => `<circle cx="${x}" cy="40" r="${r}" fill="currentColor"/><circle cx="${x}" cy="40" r="${r * 0.38}" fill="var(--art-bg, #fff)"/>`;
  // Track loop with tread links, then the road wheels.
  const track = (x1, x2, xs, r) => `<rect x="${x1}" y="33" width="${x2 - x1}" height="15" rx="7.5" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="${x1}" y="33" width="${x2 - x1}" height="15" rx="7.5" fill="none" stroke="var(--art-bg, #fff)" stroke-width="1" stroke-dasharray="1 3.2"/>${xs.map((x) => wheel(x, r)).join('')}`;
  const seam = (d) => `<path d="${d}" fill="none" stroke="var(--art-bg, #fff)" stroke-width=".9" opacity=".75"/>`;
  const P = (d) => `<path d="${d}" fill="currentColor"/>`;
  const T = {
    light: track(25, 93, [33.5, 48, 70, 84.5], 4.8) + wheel(59, 4.8) + P('M25 33l4-7h55l10 7z') + P('M44 26l3-9h22l6 9z') + P('M50 17v-3h10v3z') + P('M70 19.500h32v2.200H70z') + seam('M30 29.500h60M55 18v7'),
    medium: track(19, 101, [28, 41, 55, 69, 83, 93], 4.6) + P('M17 33l4-8h66l18 8z') + P('M40 25c0-9 6-12 18-12h8c9 0 13 5 14 12z') + P('M46 14v-4h12v4z') + P('M78 17.500h36v3H78z') + seam('M23 29h74M60 14v10'),
    heavy: track(14, 106, [23, 35, 47, 59, 71, 83, 97], 5.2) + P('M13 34V22h66l4 4h19l6 8z') + P('M34 22V10h40l6 4v8z') + P('M40 10V6h13v4z') + P('M80 13.500h32v4.400H80z') + P('M108 11.800h8v7.800h-8z') + seam('M16 27h62M38 11v10M58 11v10M111 12.500v6.500'),
    td: track(18, 102, [27, 40, 54, 68, 82, 93], 4.7) + P('M16 33l5-9 14-9h36l31 18z') + P('M38 15v-3h11v3z') + P('M80 20.500h36v3.600H80z') + P('M76 19l9 1v5l-6 1z') + seam('M23 29h72M36 17l-6 12'),
    spg: track(20, 100, [29, 43, 58, 73, 88], 4.9) + P('M18 33l3-7h72l12 7z') + P('M22 26V13h4l2 2h26l6 11z') + P('M45 21l4-6 50-13 1.500 4-49 17z') + seam('M25 29h66M30 16v9M42 16v9'),
  };
  const tank = (type, cls) => `<svg class="art-tank ${cls || ''}" viewBox="8 0 112 52" aria-hidden="true" focusable="false">${T[type] || T.medium}</svg>`;
  // A paint-coloured side view standing on a ground line, used on tank cards.
  const plate = (t) => `<div class="plate paint-${t.nation}">${tank(t.type)}</div>`;
  const parade = () => `<div class="parade" aria-hidden="true"><span class="paint-germany">${tank('heavy')}</span><span class="paint-usa">${tank('medium')}</span><span class="paint-uk">${tank('light')}</span></div>`;
  window.Art = { tank, plate, parade };
})();
