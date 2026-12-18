// Harga paket diambil dari tabel "paket" di Supabase (diedit admin).
// Harga turunan:
//   full   = per_star × bundle_stars   (harga coret)
//   paket  = full × (100 - discount_pct) / 100
window.Pricing = (() => {

  const ORDER = ['gm-epic', 'epic-legend', 'legend-mythic', 'mythic-honor', 'honor-glory', 'glory-immortal', 'immortal-200'];

  // badge di index -> id paket
  const BADGE = {
    'Gm ➜ Epic': 'gm-epic',
    'Epic ➜ Legend': 'epic-legend',
    'Legend ➜ Mythic': 'legend-mythic',
    'Mythic ➜ Mythical Honor': 'mythic-honor',
    'Mythical Honor ➜ Mythical Glory': 'honor-glory',
    'Mythical Glory ➜ Mythical Immortal': 'glory-immortal',
    'Mythical Immortal': 'immortal-200'
  };

  // 25000 -> "25K", 22500 -> "22,5K", 1080000 -> "1,08JT"
  const short = n => {
    if (n >= 1000000) return (n / 1000000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + 'JT';
    const k = n / 1000;
    return (Number.isInteger(k) ? String(k) : k.toFixed(1).replace('.', ',')) + 'K';
  };

  const derive = r => {
    const full = r.per_star * r.bundle_stars;
    const paket = Math.round(full * (100 - r.discount_pct) / 100);
    return { id: r.id, full, paket, perStar: r.per_star, bundle: r.bundle_stars, discount: r.discount_pct };
  };

  async function load() {
    if (!window.sb) return null;
    const { data, error } = await sb.from('paket').select('*').order('sort_order');
    if (error || !data) return null;
    return data.map(derive);
  }

  // isi kartu harga di index (kalau gagal ambil, tetap pakai teks bawaan HTML)
  async function renderIndex() {
    const rows = await load();
    if (!rows) return;
    const byId = Object.fromEntries(rows.map(r => [r.id, r]));

    document.querySelectorAll('.price-grid > *').forEach(card => {
      const badge = card.querySelector('.tier-badge');
      const r = badge && byId[BADGE[badge.textContent.trim()]];
      if (!r) return;

      const h3 = card.querySelector('h3');
      const prices = [...card.querySelectorAll('.price')];

      if (h3) {
        h3.innerHTML = `<s style="opacity:.5;font-size:.7em">Rp${short(r.full)}</s> Rp${short(r.paket)}`;
        if (prices[0]) prices[0].textContent = `Rp${short(r.perStar)} / Bintang`;
        prices.slice(1).forEach(el => el.remove());
      } else {
        // kartu Lanjutan Immortal: tidak punya h3, harga paket ada di .price pertama
        if (prices[0]) prices[0].innerHTML = `<s style="opacity:.5;font-size:.7em">Rp${short(r.full)}</s> Rp${short(r.paket)}`;
        if (prices[1]) prices[1].textContent = `Rp${short(r.perStar)} / Bintang`;
      }
    });
  }

  return { load, renderIndex, short, derive, ORDER };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.Pricing && document.querySelector('.price-grid')) window.Pricing.renderIndex();
});
