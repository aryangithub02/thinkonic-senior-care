/**
 * Interactive SVG & HTML Chart Engine — Ping / Thinkonic Design System
 * Zero external dependencies; works offline/file:// with hover tooltips & empty states.
 */
window.SCCharts = (function () {
  function esc(str) {
    return window.SCUI ? window.SCUI.esc(str) : String(str ?? '');
  }

  function ensureTooltip() {
    let tip = document.getElementById('sc-chart-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'sc-chart-tooltip';
      tip.className = 'fixed z-[80] pointer-events-none hidden rounded-md bg-gray-900 text-white px-2.5 py-1.5 shadow-lg text-xs font-body leading-tight max-w-xs';
      document.body.appendChild(tip);
    }
    return tip;
  }

  function showTip(evt, title, value, sub = '') {
    const tip = ensureTooltip();
    tip.innerHTML = `
      <div class="font-semibold text-white">${esc(title)}</div>
      <div class="text-violet-200 tabular-nums mt-0.5">${esc(value)}</div>
      ${sub ? `<div class="text-gray-300 text-[11px] mt-0.5">${esc(sub)}</div>` : ''}
    `;
    tip.classList.remove('hidden');
    const pad = 12;
    const x = Math.min(window.innerWidth - 190, evt.clientX + pad);
    const y = Math.max(8, evt.clientY - 42);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function hideTip() {
    const tip = document.getElementById('sc-chart-tooltip');
    if (tip) tip.classList.add('hidden');
  }

  function emptyChart(message = 'No data available for the selected period.') {
    return `
      <div class="w-full h-52 rounded bg-light-surface-container-low/60 border border-dashed border-light-outline-variant flex flex-col items-center justify-center text-center px-4 gap-1.5">
        <span class="material-symbols-outlined text-[24px] text-light-outline">bar_chart</span>
        <span class="font-body text-body-sm text-light-on-surface-variant">${esc(message)}</span>
      </div>
    `;
  }

  /* 1. Line / Area Chart (Supports single & comparison dual series) */
  function lineChart({ labels = [], series = [], height = 210, showArea = true, yFormatter = (v) => v, emptyMessage }) {
    const hasData = labels.length > 0 && series.some((s) => (s.data || []).some((v) => Number(v) > 0));
    if (!hasData) return emptyChart(emptyMessage);

    const w = 520;
    const h = height;
    const padL = 44;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const allVals = series.flatMap((s) => s.data.map((v) => Number(v || 0)));
    const maxRaw = Math.max(...allVals, 1);
    const maxVal = maxRaw <= 5 ? Math.max(5, Math.ceil(maxRaw)) : Math.ceil(maxRaw * 1.15);

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
      val: Math.round(maxVal * r),
      y: padT + plotH - r * plotH
    }));

    const xFor = (idx) => (labels.length === 1 ? padL + plotW / 2 : padL + (idx * plotW) / (labels.length - 1));
    const yFor = (v) => padT + plotH - (Number(v || 0) / maxVal) * plotH;

    const seriesSvg = series.map((s) => {
      const color = s.color || '#5B21B6';
      const pts = s.data.map((v, i) => ({ x: xFor(i), y: yFor(v), val: v, label: labels[i] }));
      const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

      return `
        ${showArea && !s.dashed ? `<path d="${areaD}" fill="${color}" fill-opacity="0.08" />` : ''}
        <path d="${pathD}" fill="none" stroke="${color}" stroke-width="${s.dashed ? '2' : '2.5'}" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linecap="round" stroke-linejoin="round" />
        ${pts.map((p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#FFFFFF" stroke="${color}" stroke-width="2"
            class="cursor-pointer"
            onmousemove="window.SCCharts.showTip(event, '${esc(s.name)} (${esc(p.label)})', '${esc(yFormatter(p.val))}')"
            onmouseleave="window.SCCharts.hideTip()" />
        `).join('')}
      `;
    }).join('');

    const labelStep = labels.length > 8 ? Math.ceil(labels.length / 6) : 1;

    return `
      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 ${w} ${h}" class="w-full overflow-visible">
          ${yTicks.map((t) => `
            <line x1="${padL}" y1="${t.y}" x2="${w - padR}" y2="${t.y}" stroke="#E5E7EB" stroke-dasharray="3 3" />
            <text x="${padL - 6}" y="${t.y + 3}" text-anchor="end" font-size="10" fill="#6B7280">${esc(yFormatter(t.val))}</text>
          `).join('')}
          ${labels.map((lbl, idx) => {
            if (idx % labelStep !== 0 && idx !== labels.length - 1) return '';
            return `<text x="${xFor(idx).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#6B7280">${esc(lbl)}</text>`;
          }).join('')}
          ${seriesSvg}
        </svg>
        <div class="flex flex-wrap items-center gap-4 text-label-sm text-light-on-surface-variant">
          ${series.map((s) => `
            <span class="inline-flex items-center gap-1.5">
              <span class="w-3 h-0.5 inline-block ${s.dashed ? 'border-b-2 border-dashed' : ''}" style="background:${s.dashed ? 'transparent' : (s.color || '#5B21B6')}; border-color:${s.color || '#5B21B6'}"></span>
              <span>${esc(s.name)}</span>
            </span>
          `).join('')}
        </div>
      </div>
    `;
  }

  /* 2. Donut Chart */
  function donutChart({ segments = [], centerLabel = 'Total', centerValue = '', valueFormatter = (v) => v, emptyMessage }) {
    const total = segments.reduce((s, seg) => s + Number(seg.value || 0), 0);
    if (total === 0) return emptyChart(emptyMessage);

    const r = 56;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const arcs = segments.map((seg) => {
      const val = Number(seg.value || 0);
      const pct = total ? Math.round((val / total) * 100) : 0;
      const len = (val / total) * circ;
      const dash = `${len.toFixed(2)} ${(circ - len).toFixed(2)}`;
      const currentOffset = offset;
      offset += len;
      return `
        <circle cx="80" cy="80" r="${r}" fill="transparent" stroke="${seg.color}" stroke-width="20"
          stroke-dasharray="${dash}" stroke-dashoffset="-${currentOffset.toFixed(2)}"
          class="cursor-pointer transition-opacity hover:opacity-80"
          onmousemove="window.SCCharts.showTip(event, '${esc(seg.label)}', '${esc(valueFormatter(val))} (${pct}%)')"
          onmouseleave="window.SCCharts.hideTip()" />
      `;
    }).join('');

    return `
      <div class="flex flex-col sm:flex-row items-center gap-5">
        <div class="relative w-40 h-40 shrink-0">
          <svg viewBox="0 0 160 160" class="w-full h-full -rotate-90">
            <circle cx="80" cy="80" r="${r}" fill="transparent" stroke="#F3F4F6" stroke-width="20" />
            ${arcs}
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
            <span class="font-label text-[10px] uppercase text-light-on-surface-variant">${esc(centerLabel)}</span>
            <span class="font-headline text-headline-sm text-light-on-surface tabular-nums">${esc(centerValue !== '' ? centerValue : valueFormatter(total))}</span>
          </div>
        </div>
        <div class="flex-1 w-full flex flex-col gap-2">
          ${segments.map((seg) => {
            const val = Number(seg.value || 0);
            const pct = total ? Math.round((val / total) * 100) : 0;
            return `
              <div class="flex items-center justify-between gap-2 text-body-sm">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${seg.color}"></span>
                  <span class="text-light-on-surface truncate">${esc(seg.label)}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0 tabular-nums">
                  <strong class="text-light-on-surface">${esc(valueFormatter(val))}</strong>
                  <span class="text-label-sm text-light-on-surface-variant w-9 text-right">${pct}%</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  /* 3. Bar Chart (Grouped or Single-Series Vertical) */
  function barChart({ labels = [], series = [], height = 210, yFormatter = (v) => v, emptyMessage }) {
    const hasData = labels.length > 0 && series.some((s) => (s.data || []).some((v) => Number(v) > 0));
    if (!hasData) return emptyChart(emptyMessage);

    const w = 520;
    const h = height;
    const padL = 48;
    const padR = 14;
    const padT = 16;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const allVals = series.flatMap((s) => s.data.map((v) => Number(v || 0)));
    const maxRaw = Math.max(...allVals, 1);
    const maxVal = maxRaw <= 5 ? Math.max(5, Math.ceil(maxRaw)) : Math.ceil(maxRaw * 1.15);

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
      val: Math.round(maxVal * r),
      y: padT + plotH - r * plotH
    }));

    const groupW = plotW / labels.length;
    const barGap = 3;
    const usableGroupW = Math.min(groupW * 0.72, series.length * 26);
    const barW = Math.max(8, (usableGroupW - barGap * (series.length - 1)) / series.length);

    const barsSvg = labels.map((lbl, gIdx) => {
      const groupCenter = padL + gIdx * groupW + groupW / 2;
      const startX = groupCenter - usableGroupW / 2;
      return series.map((s, sIdx) => {
        const val = Number(s.data[gIdx] || 0);
        const bh = (val / maxVal) * plotH;
        const x = startX + sIdx * (barW + barGap);
        const y = padT + plotH - bh;
        const color = s.colors ? s.colors[gIdx] : (s.color || '#5B21B6');
        return `
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="3"
            fill="${color}" class="cursor-pointer transition-opacity hover:opacity-80"
            onmousemove="window.SCCharts.showTip(event, '${esc(lbl)} — ${esc(s.name)}', '${esc(yFormatter(val))}')"
            onmouseleave="window.SCCharts.hideTip()" />
        `;
      }).join('');
    }).join('');

    return `
      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 ${w} ${h}" class="w-full overflow-visible">
          ${yTicks.map((t) => `
            <line x1="${padL}" y1="${t.y}" x2="${w - padR}" y2="${t.y}" stroke="#E5E7EB" stroke-dasharray="3 3" />
            <text x="${padL - 6}" y="${t.y + 3}" text-anchor="end" font-size="10" fill="#6B7280">${esc(yFormatter(t.val))}</text>
          `).join('')}
          ${barsSvg}
          ${labels.map((lbl, idx) => {
            const cx = padL + idx * groupW + groupW / 2;
            const short = lbl.length > 13 ? lbl.slice(0, 12) + '…' : lbl;
            return `<text x="${cx.toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#6B7280">${esc(short)}</text>`;
          }).join('')}
        </svg>
        ${series.length > 1 ? `
          <div class="flex flex-wrap items-center gap-4 text-label-sm text-light-on-surface-variant">
            ${series.map((s) => `
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${s.color || '#5B21B6'}"></span>
                <span>${esc(s.name)}</span>
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  /* 4. Lead Conversion Funnel */
  function funnelChart({ stages = [], emptyMessage }) {
    if (!stages.length || Number(stages[0].count || 0) === 0) return emptyChart(emptyMessage);
    const top = Math.max(1, Number(stages[0].count || 1));
    return `
      <div class="flex flex-col gap-3 py-1">
        ${stages.map((st, idx) => {
          const pct = Math.round((st.count / top) * 100);
          const stepPct = idx === 0 ? 100 : (stages[idx - 1].count ? Math.round((st.count / stages[idx - 1].count) * 100) : 0);
          return `
            <div class="flex flex-col gap-1 cursor-pointer"
              onmousemove="window.SCCharts.showTip(event, '${esc(st.label)}', '${st.count} leads (${pct}% of total)', '${idx > 0 ? stepPct + '% from previous stage' : 'Top of funnel'}')"
              onmouseleave="window.SCCharts.hideTip()">
              <div class="flex items-center justify-between text-body-sm">
                <span class="font-medium text-light-on-surface">${esc(st.label)}</span>
                <span class="tabular-nums text-light-on-surface-variant">
                  <strong class="text-light-on-surface">${st.count}</strong> · ${pct}% overall
                  ${idx > 0 ? `<span class="text-[11px] ml-1 text-light-primary">(${stepPct}% step)</span>` : ''}
                </span>
              </div>
              <div class="w-full h-7 rounded bg-light-surface-container flex items-center overflow-hidden">
                <div class="h-full rounded flex items-center px-2.5 text-white font-label text-label-sm tabular-nums transition-all"
                  style="width: ${Math.max(8, pct)}%; background: ${st.color}">
                  ${pct}%
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  /* 5. Payment Collection Summary Visualization */
  function collectionSummary({ billed, collected, outstanding, formatFn }) {
    if (billed === 0 && collected === 0 && outstanding === 0) {
      return emptyChart('No billing transactions for the selected period.');
    }
    const base = Math.max(1, billed);
    const collectedPct = Math.min(100, Math.round((collected / base) * 100));
    const outstandingPct = Math.max(0, 100 - collectedPct);

    return `
      <div class="flex flex-col gap-gutter-md justify-between h-full">
        <div class="grid grid-cols-3 gap-gutter-sm">
          <div class="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
            <div class="font-label text-[11px] uppercase text-light-on-surface-variant">Total Billed</div>
            <div class="font-headline text-headline-sm text-light-on-surface tabular-nums mt-1">${esc(formatFn(billed))}</div>
          </div>
          <div class="rounded bg-emerald-50 border border-emerald-200 p-3">
            <div class="font-label text-[11px] uppercase text-emerald-700">Collected</div>
            <div class="font-headline text-headline-sm text-emerald-700 tabular-nums mt-1">${esc(formatFn(collected))}</div>
          </div>
          <div class="rounded bg-amber-50 border border-amber-200 p-3">
            <div class="font-label text-[11px] uppercase text-amber-800">Outstanding</div>
            <div class="font-headline text-headline-sm text-amber-800 tabular-nums mt-1">${esc(formatFn(outstanding))}</div>
          </div>
        </div>

        <div class="flex flex-col gap-2">
          <div class="flex justify-between text-body-sm">
            <span class="text-light-on-surface-variant">Collection Progress</span>
            <strong class="text-light-on-surface tabular-nums">${collectedPct}% collected</strong>
          </div>
          <div class="w-full h-4 rounded-full bg-light-surface-container overflow-hidden flex">
            <div class="bg-emerald-600 h-full cursor-pointer" style="width:${collectedPct}%"
              onmousemove="window.SCCharts.showTip(event, 'Collected', '${esc(formatFn(collected))} (${collectedPct}%)')"
              onmouseleave="window.SCCharts.hideTip()"></div>
            <div class="bg-amber-400 h-full cursor-pointer" style="width:${outstandingPct}%"
              onmousemove="window.SCCharts.showTip(event, 'Outstanding', '${esc(formatFn(outstanding))} (${outstandingPct}%)')"
              onmouseleave="window.SCCharts.hideTip()"></div>
          </div>
          <div class="flex items-center justify-between text-label-sm text-light-on-surface-variant">
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>Collected (${collectedPct}%)</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>Outstanding (${outstandingPct}%)</span>
          </div>
        </div>
      </div>
    `;
  }

  return {
    showTip,
    hideTip,
    emptyChart,
    lineChart,
    donutChart,
    barChart,
    funnelChart,
    collectionSummary
  };
})();
