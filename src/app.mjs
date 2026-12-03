import { buildAmazonUrl } from './lib/affiliate.mjs';
import { rankFountains } from './lib/hydration.mjs';

let affiliateTag = '';
try {
  const cfg = await import('./runtime-config.js');
  affiliateTag = cfg.AMAZON_AFFILIATE_TAG || '';
} catch {
  affiliateTag = '';
}

const catalog = await fetch('./data/catalog.json').then((r) => r.json());

const els = {
  catCount: document.getElementById('catCount'),
  mode: document.getElementById('mode'),
  requireFullStainless: document.getElementById('requireFullStainless'),
  bedroomQuiet: document.getElementById('bedroomQuiet'),
  results: document.getElementById('results'),
  tableBody: document.getElementById('specTableBody'),
};

function renderTable() {
  els.tableBody.innerHTML = catalog
    .map(
      (u) => `<tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.batteryMah.toLocaleString()} mAh</td>
        <td>${u.tankLiters} L</td>
        <td>${u.material}</td>
        <td>~${u.noiseDb} dB</td>
        <td>${u.filterLayers}-layer</td>
      </tr>`
    )
    .join('');
}

function renderResults() {
  const input = {
    catCount: Number(els.catCount.value),
    mode: els.mode.value,
    requireFullStainless: els.requireFullStainless.checked,
    bedroomQuiet: els.bedroomQuiet.checked,
  };

  const ranked = rankFountains(catalog, input);
  els.results.innerHTML = ranked
    .map(({ unit, eval: ev }) => {
      const url = buildAmazonUrl(unit.searchQuery, affiliateTag);
      const statusBadge = ev.fits
        ? `<span class="badge ok">Strong Match · ${ev.score}/100</span>`
        : `<span class="badge warn">Check Notes · ${ev.score}/100</span>`;
      const notesHtml = ev.notes.length
        ? `<ul class="warn-list">${ev.notes.map((n) => `<li>${n}</li>`).join('')}</ul>`
        : '';
      return `<article class="product-card">
        <div class="badges"><span class="badge">${unit.badge}</span>${statusBadge}</div>
        <h3>${unit.name}</h3>
        <div class="specs">
          <span><strong>Est. Refill:</strong> Every ~${ev.refillDays} days</span>
          <span><strong>Est. Charge:</strong> Every ~${ev.estBatteryDays} days</span>
          <span><strong>Battery:</strong> ${unit.batteryMah.toLocaleString()} mAh</span>
          <span><strong>Tank:</strong> ${unit.tankLiters} L</span>
          <span><strong>Noise:</strong> ~${unit.noiseDb} dB</span>
          <span><strong>Filter:</strong> ${unit.filterLayers}-layer</span>
        </div>
        <p style="margin:0;font-size:0.9rem">${unit.bestFor}</p>
        ${notesHtml}
        <div class="pros-cons">
          <strong>Pros:</strong>
          <ul>${unit.pros.map((p) => `<li>${p}</li>`).join('')}</ul>
          <strong>Cons:</strong>
          <ul>${unit.cons.map((c) => `<li>${c}</li>`).join('')}</ul>
        </div>
        <a class="cta" href="${url}" target="_blank" rel="nofollow sponsored noopener">Check Price on Amazon</a>
      </article>`;
    })
    .join('');
}

renderTable();
renderResults();
Object.values(els)
  .filter((el) => el && (el.tagName === 'INPUT' || el.tagName === 'SELECT'))
  .forEach((el) => el.addEventListener('input', renderResults));
