// Ledger Lane — hand-rolled SVG charts. No libraries: a donut for the
// spending split and a grouped bar chart for month-to-month trends.
import { money } from './format.js';

// Donut of spending by category (savings excluded). Returns an SVG string.
export function donutChart(segments, size) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const stroke = 30;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  let arcs = '';
  for (const seg of segments) {
    const frac = seg.value / total;
    const len = Math.max(frac * circumference - 2, 0.5);
    arcs += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + seg.color +
      '" stroke-width="' + stroke + '" stroke-dasharray="' + len.toFixed(1) + ' ' + (circumference - len).toFixed(1) +
      '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" />';
    offset += frac * circumference;
  }
  return '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Spending by category">' +
    arcs +
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" class="donut-total">' + money(total) + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 20) + '" text-anchor="middle" class="donut-label">spent this month</text></svg>';
}

// Grouped bars: one group per month, one bar per series. values is an array
// of {label, series: [{label, value, color}]}.
export function groupedBars(groups, height) {
  const width = 640;
  const padLeft = 52;
  const padBottom = 30;
  const padTop = 14;
  const plotW = width - padLeft - 16;
  const plotH = height - padTop - padBottom;
  const max = Math.max(1, ...groups.flatMap((g) => g.series.map((s) => s.value)));
  const groupW = plotW / groups.length;
  const barW = Math.min(34, (groupW - 28) / groups[0].series.length);
  let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Monthly comparison chart">';
  for (let i = 0; i <= 4; i++) {
    const y = padTop + (plotH * i) / 4;
    const val = max * (1 - i / 4);
    svg += '<line x1="' + padLeft + '" y1="' + y + '" x2="' + (width - 16) + '" y2="' + y + '" class="grid-line" />';
    svg += '<text x="' + (padLeft - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="axis-label">' + money(val) + '</text>';
  }
  groups.forEach((g, gi) => {
    const gx = padLeft + gi * groupW + (groupW - barW * g.series.length) / 2;
    g.series.forEach((s, si) => {
      const h = (s.value / max) * plotH;
      const x = gx + si * barW;
      const y = padTop + plotH - h;
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (barW - 4) + '" height="' + h.toFixed(1) +
        '" rx="3" fill="' + s.color + '"><title>' + g.label + ' ' + s.label + ': ' + money(s.value) + '</title></rect>';
    });
    svg += '<text x="' + (padLeft + gi * groupW + groupW / 2) + '" y="' + (height - 8) + '" text-anchor="middle" class="axis-label">' + g.label + '</text>';
  });
  return svg + '</svg>';
}

// Horizontal budget bar: actual vs budget, with an over-budget marker.
export function budgetBar(actual, budget, color) {
  const ratio = Math.min(actual / budget, 1);
  const over = actual > budget;
  return '<div class="bar-track"><div class="bar-fill" style="width:' + (ratio * 100).toFixed(1) + '%;background:' + color + '"></div>' +
    (over ? '<div class="bar-over" style="left:100%"></div>' : '') + '</div>';
}
