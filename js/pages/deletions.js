/**
 * DELETIONS MODULE — Operations Section (#deletions)
 * Mirrors Parent Thinkonic Ping Deletions Report & Mandatory Reason-for-Deletion Modal:
 * - Page Header: "Deletions" / "Every record removed from your account, who removed it, and why."
 * - 4-column immutable audit table: RECORD | REASON | DELETED BY | WHEN
 * - Shared confirmDeleteWithReason(...) helper enforcing Senior Care relationship & integrity checks,
 *   requiring a non-empty Reason before deleting, and appending every deletion to SCData.deletions.
 */
window.SCDeletions = (function () {
  const state = {
    search: '',
    typeFilter: '',
    page: 1,
    pageSize: 12
  };

  function formatWhen(dt = new Date()) {
    const day = dt.getDate();
    const mon = dt.toLocaleString('en-GB', { month: 'short' });
    const year = dt.getFullYear();
    let hr = dt.getHours();
    const min = String(dt.getMinutes()).padStart(2, '0');
    const ampm = hr >= 12 ? 'pm' : 'am';
    hr = hr % 12 || 12;
    return `${day} ${mon} ${year}, ${String(hr).padStart(2, '0')}:${min} ${ampm}`;
  }

  /* =========================================================
   * DATA INTEGRITY & RELATIONSHIP DEPENDENCY CHECKS (Section 5)
   * Prevents unsafe deletion of records with linked clinical, financial, or member history.
   * ========================================================= */
  function checkContactDependencies(contactId) {
    const D = window.SCData;
    const blockers = [];
    if (D.getMemberByContactId(contactId)) blockers.push('Senior Care Member profile');
    if (D.memberships.some((m) => m.contactId === contactId)) blockers.push('Membership history');
    if (D.invoices.some((i) => i.contactId === contactId)) blockers.push('Invoices / Billing history');
    if (D.documents.some((d) => d.contactId === contactId || d.guardianContactId === contactId)) blockers.push('Uploaded Documents');
    if (D.healthObservations.some((o) => o.contactId === contactId)) blockers.push('Health Observations');
    if (D.careTasks.some((t) => t.contactId === contactId)) blockers.push('Care Tasks');
    if (D.incidents.some((inc) => inc.contactId === contactId)) blockers.push('Incident Records');
    if (D.consultations.some((c) => c.contactId === contactId || c.doctorContactId === contactId)) blockers.push('Consultations');
    if (D.patientPackages.some((p) => p.contactId === contactId)) blockers.push('Session Packages');
    if (D.leaves.some((l) => l.contactId === contactId)) blockers.push('Employee Leave applications');
    if (D.expenses.some((e) => e.contactId === contactId)) blockers.push('Expense vendor/staff links');
    return blockers;
  }

  function checkMembershipPlanDependencies(planId) {
    const D = window.SCData;
    const activeRefs = D.memberships.filter((m) => m.planId === planId);
    return activeRefs.length ? [`${activeRefs.length} linked Membership record(s)`] : [];
  }

  function checkPackageTypeDependencies(typeId) {
    const D = window.SCData;
    const refs = D.patientPackages.filter((p) => p.packageTypeId === typeId && p.status !== 'Cancelled');
    return refs.length ? [`${refs.length} active Patient Package(s)`] : [];
  }

  /* =========================================================
   * PARENT PING DELETION CONFIRMATION MODAL (Matches Screenshot 2)
   * Title: "Delete this <entityLabel>"
   * Subtitle: "This cannot be undone. The deletion is recorded in your deletions report with the reason you give here."
   * Required Reason textarea -> enables red Delete button only when reason is non-empty.
   * ========================================================= */
  let pendingDeleteContext = null;

  function confirmDeleteWithReason({
    entityType = 'Record',
    entityLabel = 'record',
    recordName = '',
    subInfo = '',
    recordId = '',
    blockers = [],
    onDeactivate = null,
    onDelete
  }) {
    const D = window.SCData;
    const UI = window.SCUI;

    if (!window.SCApp.canWrite(window.location.hash.replace(/^#/, '') || 'deletions') && D.getActiveUser().role !== 'Owner') {
      return UI.toast('Permission Denied: Read & Write permission is required to delete records.', 'error');
    }

    if (blockers && blockers.length) {
      return UI.openModal({
        title: `Cannot delete this ${entityLabel}`,
        subtitle: `Data integrity protection prevented deleting "${recordName}" because related records depend on it.`,
        size: 'md',
        bodyHtml: `
          <div class="flex flex-col gap-3 text-body-sm">
            <div class="rounded border border-amber-300 bg-amber-50 p-3 text-amber-950">
              <strong>Linked records protected:</strong>
              <ul class="list-disc pl-5 mt-1 space-y-0.5">
                ${blockers.map((b) => `<li>${UI.esc(b)}</li>`).join('')}
              </ul>
            </div>
            <p class="text-light-on-surface-variant">
              Per Ping Senior Care data integrity rules, deleting a record with clinical, financial, or historical dependencies is blocked. Use <strong>Deactivate</strong> to hide it from active lists while preserving history.
            </p>
          </div>
        `,
        footerHtml: `
          ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })}
          ${typeof onDeactivate === 'function' ? UI.btnPrimary({ label: `Deactivate ${entityLabel}`, icon: 'block', onclick: 'window.SCDeletions._runDeactivateFallback()' }) : ''}
        `
      });
    }

    pendingDeleteContext = { entityType, entityLabel, recordName, subInfo, recordId, onDelete, executed: false };
    window.SCDeletions._deactivateCb = onDeactivate;

    UI.openModal({
      title: `Delete this ${entityLabel}`,
      subtitle: 'This cannot be undone. The deletion is recorded in your deletions report with the reason you give here.',
      size: 'md',
      bodyHtml: `
        <form id="sc-del-reason-form" onsubmit="event.preventDefault(); window.SCDeletions._executePendingDelete();" class="flex flex-col gap-2">
          <label for="sc-del-reason-input" class="font-label text-label-lg text-light-on-surface font-medium">Reason for deletion</label>
          <textarea id="sc-del-reason-input" rows="3" required placeholder="Why is this being deleted?"
            class="w-full rounded-md border-2 border-light-primary bg-light-surface-container-lowest px-3 py-2 text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-0"></textarea>
        </form>
      `,
      footerHtml: `
        <button type="button" onclick="window.SCUI.closeModal()"
          class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low">
          Cancel
        </button>
        <button id="sc-del-confirm-btn" type="button" disabled onclick="window.SCDeletions._executePendingDelete()"
          class="rounded bg-red-300 text-white px-4 py-2 font-label text-label-lg font-medium cursor-not-allowed transition-colors">
          Delete ${UI.esc(entityLabel)}
        </button>
      `
    });

    setTimeout(() => {
      const inp = document.getElementById('sc-del-reason-input');
      const btn = document.getElementById('sc-del-confirm-btn');
      if (!inp || !btn) return;
      inp.focus();
      inp.addEventListener('input', () => {
        const ok = inp.value.trim().length > 0;
        btn.disabled = !ok;
        btn.className = ok
          ? 'rounded bg-light-error text-white px-4 py-2 font-label text-label-lg font-semibold hover:opacity-95 transition-colors'
          : 'rounded bg-red-300 text-white px-4 py-2 font-label text-label-lg font-medium cursor-not-allowed transition-colors';
      });
    }, 30);
  }

  function _runDeactivateFallback() {
    window.SCUI.closeModal();
    if (typeof window.SCDeletions._deactivateCb === 'function') {
      window.SCDeletions._deactivateCb();
    }
  }

  function _executePendingDelete() {
    const ctx = pendingDeleteContext;
    if (!ctx || ctx.executed) return window.SCUI.toast('Duplicate deletion prevented.', 'warning');
    const reason = document.getElementById('sc-del-reason-input')?.value.trim();
    if (!reason) return;

    ctx.executed = true;
    const deleted = typeof ctx.onDelete === 'function' ? ctx.onDelete(reason) : true;
    if (deleted === false) {
      ctx.executed = false;
      return;
    }

    const D = window.SCData;
    D.deletions.unshift({
      id: 'DEL-' + String(1001 + D.deletions.length),
      recordName: ctx.recordName,
      entityType: ctx.entityType,
      subInfo: ctx.subInfo || '',
      reason,
      deletedBy: D.getActiveUser().fullName,
      when: formatWhen(new Date()),
      date: D.TODAY
    });

    pendingDeleteContext = null;
    window.SCUI.closeModal();
    window.SCUI.closeDrawer();
    window.SCUI.toast(`Deleted "${ctx.recordName}" and recorded reason in Deletions report`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * DELETIONS AUDIT REPORT PAGE (Matches Screenshot 1)
   * ========================================================= */
  function render() {
    const D = window.SCData;
    const UI = window.SCUI;

    const types = Array.from(new Set(D.deletions.map((d) => d.entityType))).filter(Boolean);
    const filtered = D.deletions.filter((d) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${d.recordName} ${d.entityType} ${d.reason} ${d.deletedBy} ${d.subInfo || ''}`.toLowerCase().includes(q);
      const matchType = !state.typeFilter || d.entityType === state.typeFilter;
      return matchQ && matchType;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    return `
      ${UI.pageHeader({
        title: 'Deletions',
        description: 'Every record removed from your account, who removed it, and why.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Deletions' }]
      })}

      ${UI.searchFilterBar({
        id: 'del-filter-bar',
        searchId: 'del-search-input',
        placeholder: 'Search deleted record, reason, or deleted by...',
        searchValue: state.search,
        rightLabel: `${filtered.length} deletions logged`,
        filters: [
          { id: 'del-type-filter', label: 'Record Type', value: state.typeFilter, options: [{ value: '', label: 'All record types' }, ...types] }
        ]
      })}

      <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-light-outline-variant text-label-sm font-label uppercase text-light-on-surface-variant">
                <th class="px-5 py-3">RECORD</th>
                <th class="px-5 py-3">REASON</th>
                <th class="px-5 py-3">DELETED BY</th>
                <th class="px-5 py-3 text-right">WHEN</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-variant text-body-sm">
              ${rows.length ? rows.map((r) => `
                <tr class="hover:bg-light-surface-container-low/50">
                  <td class="px-5 py-3.5">
                    <div class="font-medium text-light-on-surface">${UI.esc(r.recordName)}</div>
                    <div class="flex items-center gap-2 mt-1">
                      <span class="inline-flex items-center rounded bg-light-surface-container px-2 py-0.5 font-label text-[11px] font-medium text-light-on-secondary-container">${UI.esc(r.entityType)}</span>
                      ${r.subInfo ? `<span class="text-[11px] text-light-on-surface-variant tabular-nums">${UI.esc(r.subInfo)}</span>` : ''}
                    </div>
                  </td>
                  <td class="px-5 py-3.5 text-light-on-surface">${UI.esc(r.reason)}</td>
                  <td class="px-5 py-3.5 text-light-on-surface">${UI.esc(r.deletedBy)}</td>
                  <td class="px-5 py-3.5 text-right text-light-on-surface-variant tabular-nums whitespace-nowrap">${UI.esc(r.when)}</td>
                </tr>
              `).join('') : `
                <tr><td colspan="4" class="px-5 py-10 text-center text-light-on-surface-variant">No deletion records match the current filter.</td></tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      ${filtered.length > state.pageSize ? `
        <div class="flex items-center justify-between text-body-sm text-light-on-surface-variant">
          <span>Showing ${(state.page - 1) * state.pageSize + 1}–${Math.min(state.page * state.pageSize, filtered.length)} of ${filtered.length}</span>
          <div class="flex items-center gap-1.5">
            <button type="button" ${state.page <= 1 ? 'disabled' : ''} onclick="window.SCDeletions.setPage(${state.page - 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Prev</button>
            <span class="px-2">Page ${state.page} / ${totalPages}</span>
            <button type="button" ${state.page >= totalPages ? 'disabled' : ''} onclick="window.SCDeletions.setPage(${state.page + 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Next</button>
          </div>
        </div>
      ` : ''}
    `;
  }

  function bindEvents() {
    document.getElementById('del-search-input')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      window.SCApp.refresh({ focusId: 'del-search-input' });
    });
    document.getElementById('del-type-filter')?.addEventListener('change', (e) => {
      state.typeFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
  }

  return {
    render,
    bindEvents,
    setPage: (p) => { state.page = p; window.SCApp.refresh(); },
    confirmDeleteWithReason,
    _executePendingDelete,
    _runDeactivateFallback,
    checkContactDependencies,
    checkMembershipPlanDependencies,
    checkPackageTypeDependencies
  };
})();
