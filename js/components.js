/**
 * Global Reusable UI Components — Thinkonic / Ping Design System
 * Implements all 20 required UI primitives consistently across all Senior Care modules.
 */
window.SCUI = (function () {
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* 1. Breadcrumbs */
  function breadcrumbs(items) {
    if (!items || !items.length) return '';
    return `
      <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 font-body text-label-sm text-light-on-surface-variant mb-1">
        ${items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const sep = idx > 0 ? '<span class="material-symbols-outlined text-[14px] text-light-outline" aria-hidden="true">chevron_right</span>' : '';
          if (isLast || !item.href) {
            return `${sep}<span class="${isLast ? 'text-light-on-surface font-medium' : ''}">${esc(item.label)}</span>`;
          }
          return `${sep}<a href="${esc(item.href)}" class="hover:text-light-primary transition-colors">${esc(item.label)}</a>`;
        }).join('')}
      </nav>
    `;
  }

  /* 2. Page Header (Matches Parent Ping Header) */
  function pageHeader({ title, description, crumbs = [], metaHtml = '', actionsHtml = '' }) {
    return `
      <header class="flex flex-wrap items-center justify-between gap-gutter-lg">
        <div class="flex flex-col gap-gutter-xs min-w-0">
          ${crumbs.length ? breadcrumbs(crumbs) : ''}
          <div class="flex flex-wrap items-center gap-gutter-md">
            <h1 class="font-headline text-headline-lg text-light-on-surface">${esc(title)}</h1>
            ${metaHtml}
          </div>
          ${description ? `<p class="font-body text-body-sm text-light-on-surface-variant">${esc(description)}</p>` : ''}
        </div>
        <div class="flex flex-wrap items-center gap-gutter-sm no-print">
          ${actionsHtml}
          <button type="button" onclick="window.SCApp.openNotifications()" aria-label="9 unread notifications"
            class="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">notifications</span>
            <span class="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-light-error text-light-on-error font-label text-label-sm tabular-nums">9</span>
          </button>
        </div>
      </header>
    `;
  }

  /* 3. Buttons */
  function btnPrimary({ label, icon = '', onclick = '', id = '', type = 'button', extraClass = '' }) {
    return `
      <button ${id ? `id="${esc(id)}"` : ''} type="${esc(type)}" ${onclick ? `onclick="${onclick}"` : ''}
        class="inline-flex items-center justify-center gap-gutter-xs rounded bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${extraClass}">
        ${icon ? `<span class="material-symbols-outlined text-[18px]" aria-hidden="true">${esc(icon)}</span>` : ''}
        <span>${esc(label)}</span>
      </button>
    `;
  }

  function btnSecondary({ label, icon = '', onclick = '', id = '', type = 'button', extraClass = '' }) {
    return `
      <button ${id ? `id="${esc(id)}"` : ''} type="${esc(type)}" ${onclick ? `onclick="${onclick}"` : ''}
        class="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${extraClass}">
        ${icon ? `<span class="material-symbols-outlined text-[16px] text-light-on-surface-variant" aria-hidden="true">${esc(icon)}</span>` : ''}
        <span>${esc(label)}</span>
      </button>
    `;
  }

  /* 4. KPI Cards (Matches Thinkonic Dashboard Reference) */
  function kpiCard({ title, value, icon, trend = '', trendUp = true, subtitle = '', badge = '', tone = 'primary', onclick = '' }) {
    const valueColorMap = {
      primary: 'text-light-on-surface',
      success: 'text-light-success',
      warning: 'text-light-warning',
      danger: 'text-light-error',
      info: 'text-light-primary',
      neutral: 'text-light-on-surface'
    };
    const badgeColorMap = {
      primary: 'bg-light-primary-container text-light-on-primary-container',
      success: 'bg-light-success-container text-light-on-success-container',
      warning: 'bg-light-warning-container text-light-on-warning-container',
      danger: 'bg-light-error-container text-light-on-error-container',
      info: 'bg-light-surface-container text-light-on-secondary-container',
      neutral: 'bg-light-surface-container text-light-on-secondary-container'
    };
    const valueClass = valueColorMap[tone] || 'text-light-on-surface';
    const badgeClass = badgeColorMap[tone] || 'bg-light-surface-container text-light-on-secondary-container';
    const tag = onclick ? 'button' : 'div';
    const trendIcon = trend ? (trendUp ? 'trending_up' : 'trending_down') : icon;
    const footerText = trend && subtitle ? `${trend} · ${subtitle}` : (trend || subtitle || '');

    return `
      <${tag} ${onclick ? `type="button" onclick="${onclick}"` : ''}
        class="text-left h-full w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md ${onclick ? 'hover:border-light-primary/40 hover:bg-light-surface-container-low/40 transition-colors duration-state-change ease-state-change cursor-pointer' : ''}">
        <div class="flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between gap-gutter-sm">
            <div class="flex items-center gap-gutter-sm text-light-on-surface-variant min-w-0">
              <span class="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">${esc(icon)}</span>
              <span class="font-body text-body-sm truncate">${esc(title)}</span>
            </div>
            ${badge ? `<span class="shrink-0 inline-flex items-center rounded-full px-gutter-sm py-0.5 font-label text-label-sm ${badgeClass}">${esc(badge)}</span>` : ''}
          </div>
          <span class="font-headline text-headline-lg ${valueClass} tabular-nums">${esc(value)}</span>
        </div>
        ${footerText ? `
          <div class="flex items-center gap-gutter-sm ${trend ? (trendUp ? 'text-light-success' : 'text-light-warning') : 'text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">${esc(trendIcon)}</span>
            <span class="font-body text-body-sm text-light-on-surface-variant truncate">${esc(footerText)}</span>
          </div>
        ` : ''}
      </${tag}>
    `;
  }

  /* 5. Status Badges */
  function statusBadge(status) {
    const s = String(status || '').trim();
    const map = {
      'Active': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Present': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Paid': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Included in Plan': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Confirmed': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Verified': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Approved': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Signed': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Available': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Completed': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Resolved': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Converted': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Won': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Consumed (Full)': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Day Care': 'bg-light-primary-container text-light-on-primary-container border-violet-200',
      'Residential': 'bg-sky-50 text-sky-700 border-sky-200',
      'Currently Visiting': 'bg-sky-50 text-sky-700 border-sky-200',
      'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
      'Checked In': 'bg-sky-50 text-sky-700 border-sky-200',
      'Open': 'bg-sky-50 text-sky-700 border-sky-200',
      'Renewal Pending': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Interested': 'bg-light-primary-container text-light-on-primary-container border-violet-200',
      'Qualified': 'bg-light-primary-container text-light-on-primary-container border-violet-200',
      'New': 'bg-sky-50 text-sky-700 border-sky-200',
      'Upcoming': 'bg-sky-50 text-sky-700 border-sky-200',
      'Today': 'bg-light-primary-container text-light-on-primary-container border-violet-300 font-semibold',
      'Published': 'bg-light-success-container text-light-on-success-container border-emerald-200',
      'Draft': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Contacted': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Renewal': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Follow-up': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Follow-up Required': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Expiring Soon': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Late': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Partial': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Partially Paid': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Pending': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Pending Approval': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Reserved': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Under Investigation': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Under Review': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Pending Signature': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Resubmission Required': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Uploaded': 'bg-sky-50 text-sky-700 border-sky-200',
      'Not Uploaded': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Mandatory': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Conditional': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Optional': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Consumed (Partial)': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Rescheduled': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Booked': 'bg-light-primary-container text-light-on-primary-container border-violet-200',
      'Scheduled': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Checked Out': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Occupied': 'bg-light-primary-container text-light-on-primary-container border-violet-200',
      'Suspended': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Inactive': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Expired': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Overdue': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Unpaid': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Absent': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Missed': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Cancelled': 'bg-light-error-container text-light-on-error-container border-red-200',
      'No Show': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Refunded': 'bg-sky-50 text-sky-700 border-sky-200',
      'Exhausted': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant',
      'Lost': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Rejected': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Under Maintenance': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Reported': 'bg-light-error-container text-light-on-error-container border-red-200',
      'High': 'bg-light-error-container text-light-on-error-container border-red-200',
      'Medium': 'bg-light-warning-container text-light-on-warning-container border-amber-200',
      'Low': 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant'
    };
    const cls = map[s] || 'bg-light-surface-container text-light-on-secondary-container border-light-outline-variant';
    return `<span class="inline-flex items-center rounded-full border px-2 py-0.5 font-label text-label-sm whitespace-nowrap ${cls}">${esc(s)}</span>`;
  }

  /* 6. Search & Filter Bar (Matches Thinkonic Reference HTML) */
  function searchFilterBar({ id = 'sc-search-bar', searchId = 'sc-search-input', placeholder = 'Search...', searchValue = '', filters = [], rightLabel = '' }) {
    return `
      <form id="${esc(id)}" onsubmit="return false;" role="search"
        class="w-full flex flex-wrap items-center gap-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-sm">
        <div class="flex-1 min-w-[200px] flex items-center gap-gutter-sm">
          <span class="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
          <input id="${esc(searchId)}" type="search" value="${esc(searchValue)}" placeholder="${esc(placeholder)}"
            class="w-full border-0 bg-transparent p-0 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0" />
        </div>
        ${filters.length || rightLabel ? `
          <div class="flex flex-wrap items-center gap-gutter-md md:border-l md:border-light-outline-variant md:pl-gutter-md">
            ${filters.map((f, idx) => `
              ${idx > 0 ? '<span class="h-4 w-px bg-light-outline-variant hidden sm:inline-block" aria-hidden="true"></span>' : ''}
              ${f.type === 'date' ? `
                <input id="${esc(f.id)}" type="date" value="${esc(f.value || '')}" aria-label="${esc(f.label || 'Filter by date')}"
                  class="border-0 bg-transparent py-0.5 px-0 font-body text-body-sm text-light-on-surface focus:ring-0 cursor-pointer" />
              ` : `
                <select id="${esc(f.id)}" aria-label="${esc(f.label || 'Filter')}"
                  class="border-0 bg-transparent py-0.5 pl-0 pr-6 font-body text-body-sm text-light-on-surface focus:ring-0 cursor-pointer">
                  ${f.options.map((opt) => {
                    const val = typeof opt === 'object' ? opt.value : opt;
                    const txt = typeof opt === 'object' ? opt.label : opt;
                    return `<option value="${esc(val)}" ${val === (f.value || '') ? 'selected' : ''}>${esc(txt)}</option>`;
                  }).join('')}
                </select>
              `}
            `).join('')}
            ${rightLabel ? `
              <span class="h-4 w-px bg-light-outline-variant hidden sm:inline-block" aria-hidden="true"></span>
              <span id="${esc(id)}-count" class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${esc(rightLabel)}</span>
            ` : ''}
          </div>
        ` : ''}
      </form>
    `;
  }

  /* 7. Data Table + Empty State + Pagination */
  function emptyState({ icon = 'inbox', title = 'No records found', message = 'Try adjusting your search or filter criteria.', actionHtml = '' }) {
    return `
      <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-xl py-12 flex flex-col items-center justify-center text-center gap-gutter-sm">
        <div class="w-11 h-11 rounded-full bg-light-surface-container flex items-center justify-center text-light-on-surface-variant mb-1">
          <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${esc(icon)}</span>
        </div>
        <h3 class="font-title text-title-md text-light-on-surface">${esc(title)}</h3>
        <p class="font-body text-body-sm text-light-on-surface-variant max-w-md">${esc(message)}</p>
        ${actionHtml ? `<div class="mt-2">${actionHtml}</div>` : ''}
      </div>
    `;
  }

  function loadingState(label = 'Loading records...') {
    return `
      <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-xl py-10 flex items-center justify-center gap-3 text-light-on-surface-variant">
        <span class="w-4 h-4 rounded-full border-2 border-light-primary border-t-transparent animate-spin"></span>
        <span class="font-body text-body-sm">${esc(label)}</span>
      </div>
    `;
  }

  function pagination({ page = 1, pageSize = 10, total = 0, onPageChange = '' }) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const end = Math.min(total, page * pageSize);
    return `
      <div class="flex flex-wrap items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low rounded-b-md">
        <span class="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          Showing <strong class="font-medium text-light-on-surface">${start}–${end}</strong> of <strong class="font-medium text-light-on-surface">${total}</strong> records
        </span>
        <div class="flex items-center gap-1.5">
          <button type="button" ${page <= 1 ? 'disabled' : ''} ${onPageChange ? `onclick="${onPageChange}(${page - 1})"` : ''}
            class="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface disabled:opacity-40 hover:bg-light-surface-container-low">
            Previous
          </button>
          <span class="px-2 font-label text-label-sm text-light-on-surface-variant tabular-nums">Page ${page} of ${totalPages}</span>
          <button type="button" ${page >= totalPages ? 'disabled' : ''} ${onPageChange ? `onclick="${onPageChange}(${page + 1})"` : ''}
            class="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface disabled:opacity-40 hover:bg-light-surface-container-low">
            Next
          </button>
        </div>
      </div>
    `;
  }

  function dataTable({ columns, rows, emptyOptions = {}, showPagination = true, page = 1, pageSize = 10, onPageChange = '' }) {
    if (!rows || rows.length === 0) {
      return emptyState(emptyOptions);
    }
    return `
      <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        <div class="w-full overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-light-outline-variant bg-light-surface-container-low">
                ${columns.map((c) => `
                  <th scope="col" class="px-gutter-md py-gutter-md font-label text-label-sm uppercase text-light-on-surface-variant whitespace-nowrap ${c.thClass || ''}">
                    ${esc(c.label)}
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-variant">
              ${rows.map((row) => `
                <tr class="hover:bg-light-surface-container-low/70 transition-colors duration-state-change ease-state-change">
                  ${columns.map((c) => `
                    <td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface align-middle ${c.tdClass || ''}">
                      ${c.render ? c.render(row) : esc(row[c.key] ?? '—')}
                    </td>
                  `).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${showPagination ? pagination({ page, pageSize, total: rows.length, onPageChange }) : ''}
      </div>
    `;
  }

  /* 8. Tabs */
  function tabs({ items, activeId, onChange }) {
    return `
      <div role="tablist" class="flex items-center gap-1 overflow-x-auto border-b border-light-outline-variant pb-px">
        ${items.map((t) => {
          const active = t.id === activeId;
          return `
            <button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}"
              onclick="${onChange}('${esc(t.id)}')"
              class="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm border-b-2 font-label text-label-lg whitespace-nowrap transition-colors ${
                active
                  ? 'border-light-primary text-light-primary font-semibold'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface hover:border-light-outline-variant'
              }">
              ${t.icon ? `<span class="material-symbols-outlined text-[16px]">${esc(t.icon)}</span>` : ''}
              <span>${esc(t.label)}</span>
              ${t.count !== undefined ? `<span class="ml-0.5 rounded-full px-1.5 py-0.2 text-label-sm tabular-nums ${active ? 'bg-light-primary-container text-light-primary' : 'bg-light-surface-container text-light-on-surface-variant'}">${esc(t.count)}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  /* 9. Form Inputs */
  function formInput({ id, name, label, type = 'text', value = '', placeholder = '', required = false, readonly = false, min = '', max = '', step = '', helper = '' }) {
    return `
      <div class="flex flex-col gap-1">
        <label for="${esc(id)}" class="font-label text-label-lg text-light-on-surface">
          ${esc(label)}${required ? ' <span class="text-light-error">*</span>' : ''}
        </label>
        <input id="${esc(id)}" name="${esc(name || id)}" type="${esc(type)}" value="${esc(value)}"
          placeholder="${esc(placeholder)}" ${required ? 'required' : ''} ${readonly ? 'readonly' : ''}
          ${min !== '' ? `min="${esc(min)}"` : ''} ${max !== '' ? `max="${esc(max)}"` : ''} ${step !== '' ? `step="${esc(step)}"` : ''}
          class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary ${readonly ? 'bg-light-surface-container-low text-light-on-surface-variant' : ''}" />
        ${helper ? `<span class="font-body text-label-sm text-light-on-surface-variant">${esc(helper)}</span>` : ''}
      </div>
    `;
  }

  function selectInput({ id, name, label, value = '', options = [], required = false, onchange = '' }) {
    return `
      <div class="flex flex-col gap-1">
        <label for="${esc(id)}" class="font-label text-label-lg text-light-on-surface">
          ${esc(label)}${required ? ' <span class="text-light-error">*</span>' : ''}
        </label>
        <select id="${esc(id)}" name="${esc(name || id)}" ${required ? 'required' : ''} ${onchange ? `onchange="${onchange}"` : ''}
          class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary">
          ${options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const txt = typeof opt === 'object' ? opt.label : opt;
            return `<option value="${esc(val)}" ${String(val) === String(value) ? 'selected' : ''}>${esc(txt)}</option>`;
          }).join('')}
        </select>
      </div>
    `;
  }

  function textArea({ id, name, label, value = '', placeholder = '', rows = 3, required = false }) {
    return `
      <div class="flex flex-col gap-1">
        <label for="${esc(id)}" class="font-label text-label-lg text-light-on-surface">
          ${esc(label)}${required ? ' <span class="text-light-error">*</span>' : ''}
        </label>
        <textarea id="${esc(id)}" name="${esc(name || id)}" rows="${rows}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}
          class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary">${esc(value)}</textarea>
      </div>
    `;
  }

  function datePicker({ id, name, label, value = '', required = false }) {
    return formInput({ id, name, label, type: 'date', value, required });
  }

  function fileUpload({ id, label, accept = '.pdf,.jpg,.jpeg,.png', helper = 'PDF, JPG or PNG up to 10 MB' }) {
    return `
      <div class="flex flex-col gap-1">
        <label for="${esc(id)}" class="font-label text-label-lg text-light-on-surface">${esc(label)}</label>
        <label for="${esc(id)}" class="flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-light-outline bg-light-surface-container-low px-4 py-5 cursor-pointer hover:border-light-primary hover:bg-light-primary-container/30 transition-colors">
          <span class="material-symbols-outlined text-[24px] text-light-primary">upload_file</span>
          <span class="font-body text-body-sm text-light-on-surface">Click to select file</span>
          <span id="${esc(id)}-filename" class="font-body text-label-sm text-light-on-surface-variant">${esc(helper)}</span>
          <input id="${esc(id)}" name="${esc(id)}" type="file" accept="${esc(accept)}" class="sr-only"
            onchange="document.getElementById('${esc(id)}-filename').textContent = this.files[0] ? this.files[0].name : '${esc(helper)}';" />
        </label>
      </div>
    `;
  }

  /* 10. Modal */
  function openModal({ title, subtitle = '', bodyHtml, footerHtml = '', size = 'lg' }) {
    const root = document.getElementById('global-modal-root');
    const sizeCls = size === 'xl' ? 'max-w-3xl' : size === 'sm' ? 'max-w-md' : 'max-w-xl';
    root.innerHTML = `
      <div class="fixed inset-0 bg-gray-900/45 flex items-center justify-center p-4 overflow-y-auto" onclick="if(event.target===this) window.SCUI.closeModal()">
        <div class="animate-modal-in w-full ${sizeCls} rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
          <div class="flex items-start justify-between gap-4 px-gutter-xl py-gutter-lg border-b border-light-outline-variant">
            <div>
              <h2 class="font-headline text-headline-sm text-light-on-surface">${esc(title)}</h2>
              ${subtitle ? `<p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">${esc(subtitle)}</p>` : ''}
            </div>
            <button type="button" onclick="window.SCUI.closeModal()" aria-label="Close modal"
              class="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface">
              <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div class="px-gutter-xl py-gutter-lg overflow-y-auto custom-scrollbar flex-1">${bodyHtml}</div>
          ${footerHtml ? `<div class="px-gutter-xl py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex items-center justify-end gap-gutter-sm">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
    root.classList.remove('hidden');
  }

  function closeModal() {
    const root = document.getElementById('global-modal-root');
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  /* 11. Side Drawer */
  function openDrawer({ title, subtitle = '', bodyHtml, footerHtml = '', width = 'max-w-3xl' }) {
    const root = document.getElementById('global-drawer-root');
    root.innerHTML = `
      <div class="fixed inset-0 bg-gray-900/40 flex justify-end" onclick="if(event.target===this) window.SCUI.closeDrawer()">
        <div class="animate-drawer-in w-full ${width} h-full bg-light-surface-container-lowest border-l border-light-outline-variant shadow-2xl flex flex-col">
          <div class="flex items-start justify-between gap-4 px-gutter-xl py-gutter-lg border-b border-light-outline-variant shrink-0">
            <div class="min-w-0">${typeof title === 'string' ? `<h2 class="font-headline text-headline-sm text-light-on-surface truncate">${esc(title)}</h2>` : ''}${subtitle ? `<p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">${esc(subtitle)}</p>` : ''}</div>
            <button type="button" onclick="window.SCUI.closeDrawer()" aria-label="Close drawer"
              class="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface">
              <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div id="drawer-body-scroll" class="flex-1 overflow-y-auto custom-scrollbar px-gutter-xl py-gutter-lg">${bodyHtml}</div>
          ${footerHtml ? `<div class="px-gutter-xl py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex items-center justify-end gap-gutter-sm shrink-0">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
    root.classList.remove('hidden');
  }

  function closeDrawer() {
    const root = document.getElementById('global-drawer-root');
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  /* 12. Confirmation Dialog */
  let _confirmCb = null;
  function confirmDialog({ title = 'Confirm Action', message = 'Are you sure?', confirmLabel = 'Confirm', tone = 'primary', onConfirm }) {
    _confirmCb = onConfirm;
    const root = document.getElementById('global-confirm-root');
    const btnCls = tone === 'danger'
      ? 'bg-light-error text-light-on-error hover:opacity-95'
      : 'bg-light-primary text-light-on-primary hover:opacity-95';
    root.innerHTML = `
      <div class="fixed inset-0 bg-gray-900/50 flex items-center justify-center p-4" onclick="if(event.target===this) window.SCUI.closeConfirm()">
        <div class="animate-modal-in w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${tone === 'danger' ? 'bg-red-50 text-light-error' : 'bg-light-primary-container text-light-primary'}">
              <span class="material-symbols-outlined text-[20px]">${tone === 'danger' ? 'warning' : 'help'}</span>
            </div>
            <div>
              <h3 class="font-headline text-headline-sm text-light-on-surface">${esc(title)}</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant mt-1">${esc(message)}</p>
            </div>
          </div>
          <div class="flex items-center justify-end gap-gutter-sm pt-2">
            <button type="button" onclick="window.SCUI.closeConfirm()"
              class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low">
              Cancel
            </button>
            <button type="button" onclick="window.SCUI._runConfirm()"
              class="rounded px-gutter-lg py-gutter-sm font-label text-label-lg ${btnCls}">
              ${esc(confirmLabel)}
            </button>
          </div>
        </div>
      </div>
    `;
    root.classList.remove('hidden');
  }

  function closeConfirm() {
    const root = document.getElementById('global-confirm-root');
    root.classList.add('hidden');
    root.innerHTML = '';
    _confirmCb = null;
  }

  function _runConfirm() {
    const cb = _confirmCb;
    closeConfirm();
    if (typeof cb === 'function') cb();
  }

  /* 13. Toast Notifications */
  function toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    const styles = {
      success: { bg: 'bg-light-surface-container-lowest border-emerald-200', icon: 'check_circle', iconColor: 'text-emerald-600' },
      info: { bg: 'bg-light-surface-container-lowest border-violet-200', icon: 'info', iconColor: 'text-light-primary' },
      warning: { bg: 'bg-light-surface-container-lowest border-amber-200', icon: 'warning', iconColor: 'text-amber-600' },
      error: { bg: 'bg-light-surface-container-lowest border-red-200', icon: 'error', iconColor: 'text-light-error' }
    }[type] || { bg: 'bg-light-surface-container-lowest border-light-outline-variant', icon: 'info', iconColor: 'text-light-primary' };

    const el = document.createElement('div');
    el.id = id;
    el.className = `animate-toast-in pointer-events-auto flex items-center gap-3 rounded-md border px-gutter-lg py-gutter-md shadow-lg ${styles.bg}`;
    el.innerHTML = `
      <span class="material-symbols-outlined text-[20px] ${styles.iconColor}">${styles.icon}</span>
      <span class="font-body text-body-sm text-light-on-surface flex-1">${esc(message)}</span>
      <button type="button" onclick="this.parentElement.remove()" class="text-light-on-surface-variant hover:text-light-on-surface">
        <span class="material-symbols-outlined text-[16px]">close</span>
      </button>
    `;
    container.appendChild(el);
    setTimeout(() => {
      const node = document.getElementById(id);
      if (node) node.remove();
    }, 3600);
  }

  return {
    esc,
    breadcrumbs,
    pageHeader,
    btnPrimary,
    btnSecondary,
    kpiCard,
    statusBadge,
    searchFilterBar,
    emptyState,
    loadingState,
    pagination,
    dataTable,
    tabs,
    formInput,
    selectInput,
    textArea,
    datePicker,
    fileUpload,
    openModal,
    closeModal,
    openDrawer,
    closeDrawer,
    confirmDialog,
    closeConfirm,
    _runConfirm,
    toast
  };
})();
