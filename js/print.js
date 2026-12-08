// Platoon sheet PDF (US Letter, print at 100%). Tracks damage and Critical Cards in play,
// so the cards themselves never need marking.
(function () {
  let loading = null;
  function loadJsPdf() {
    if (window.jspdf) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return loading;
  }
  const COL = { red: [179, 52, 44], orange: [217, 119, 43], yellow: [216, 184, 50], green: [109, 154, 58] };
  const ascii = (s) => String(s || '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/★/g, '*').replace(/[ö]/g, 'o').replace(/[ü]/g, 'u');

  async function platoon(p) {
    await loadJsPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'letter' });
    const W = 215.9, H = 279.4, M = 12;
    const { byId, card, NATIONS, TYPES, ROMAN, D } = Cat;
    let y = M;
    const total = p.tanks.reduce((a, e) => a + Cat.entryCost(e), 0);

    function header() {
      doc.setFillColor(44, 52, 55); doc.rect(0, 0, W, 18, 'F');
      doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
      doc.text(ascii(p.name), M, 11.5);
      doc.setFontSize(11); doc.text(`${total} / ${p.limit} Cost`, W - M, 11.5, { align: 'right' });
      doc.setTextColor(30); y = 25;
    }
    function footer() {
      doc.setFontSize(7); doc.setTextColor(120); doc.setFont('helvetica', 'normal');
      doc.text('wot.skirmishgames.app  |  Fan-made platoon sheet. Check card wording on the printed cards.', M, H - 6);
      doc.setTextColor(30);
    }
    header();

    p.tanks.forEach((e, i) => {
      const t = byId[e.tankId]; if (!t) return;
      const eff = Cat.effective(e), s = eff.stats;
      const lines = [];
      Object.entries(e.crew || {}).forEach(([si, id]) => { const c = card('crew:' + id); if (c) lines.push([`${t.crew[si]}: ${c.name}${c.unique ? ' *' : ''}`, c.cost, c.skills.map((k) => `${k}: ${(D.skills[k] || {}).summary || ''}`).join(' ')]); });
      Cat.MOD_SUBS.forEach((sub) => { const id = (e.modules || {})[sub]; const c = id && card('module:' + id); if (c) lines.push([`${sub[0].toUpperCase() + sub.slice(1)}: ${c.name}`, c.cost, c.summary]); });
      Cat.UP_SUBS.forEach((sub) => (e[sub] || []).forEach((id) => { const c = card('upgrade:' + id); if (c) lines.push([`${sub[0].toUpperCase() + sub.slice(1)}: ${c.name}`, c.cost, c.summary]); }));
      doc.setFontSize(7.5);
      const wrapped = lines.map((l) => [l[0], l[1], doc.splitTextToSize(ascii(l[2]), W - 2 * M - 70)]);
      const blockH = 30 + wrapped.reduce((a, l) => a + Math.max(1, l[2].length) * 3.2 + 1, 0);
      if (y + blockH > H - 14) { footer(); doc.addPage(); header(); }

      // Title row
      doc.setDrawColor(79, 91, 46); doc.setLineWidth(0.6); doc.line(M, y, W - M, y);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      doc.text(`${i + 1}. ${ascii(t.name)}`, M, y + 5.5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      doc.text(`${NATIONS[t.nation]} ${TYPES[t.type].toLowerCase()}, tier ${ROMAN[t.tier]}   ${eff.rules.join(', ')}`, M, y + 9.5);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      doc.text(String(Cat.entryCost(e)), W - M, y + 5.5, { align: 'right' });

      // Stats
      const stats = [['FP', s.fp], ['SURV', s.sv], ['MOB', s.mob], ['INIT', s.init + (s.initMove || s.initShoot ? ` (M${s.init + s.initMove}/S${s.init + s.initShoot})` : '')]];
      let x = M;
      stats.forEach(([l, v]) => {
        doc.setFontSize(6.5); doc.setFont('helvetica', 'normal'); doc.text(l, x, y + 14.5);
        doc.setFontSize(12); doc.setFont('helvetica', 'bold'); doc.text(String(v), x, y + 19.5);
        x += l === 'INIT' ? 34 : 16;
      });
      // Hit point boxes to tick
      doc.setFontSize(6.5); doc.setFont('helvetica', 'normal'); doc.text('HIT POINTS (tick damage)', x + 4, y + 14.5);
      eff.hpBar.forEach((c, k) => {
        const bx = x + 4 + k * 7;
        doc.setFillColor(...COL[c]); doc.rect(bx, y + 16, 6, 1.6, 'F');
        doc.setDrawColor(60); doc.setLineWidth(0.25); doc.rect(bx, y + 18, 6, 4);
      });
      // Criticals box
      doc.setDrawColor(150); doc.rect(W - M - 48, y + 12, 48, 11);
      doc.setFontSize(6.5); doc.text('Critical Cards in play', W - M - 47, y + 15);

      let ly = y + 28;
      wrapped.forEach(([label, cost, desc]) => {
        doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.text(ascii(label), M, ly);
        doc.setFont('helvetica', 'normal'); doc.text(String(cost), M + 64, ly, { align: 'right' });
        doc.setFontSize(7.5); doc.setTextColor(70); doc.text(desc, M + 68, ly); doc.setTextColor(30);
        ly += Math.max(1, desc.length) * 3.2 + 1;
      });
      if (!wrapped.length) { doc.setFontSize(8); doc.setTextColor(120); doc.text('No crew or upgrades', M, ly); doc.setTextColor(30); ly += 4; }
      y = ly + 3;
    });
    footer();
    doc.save(((p.name || 'platoon').replace(/[^\w\- ]+/g, '').trim() || 'platoon') + '.pdf');
  }
  window.PrintSheet = { platoon };
})();
