/**
 * EXPENSES MANAGEMENT MODULE — Operations Section (#expenses)
 * Mirrors Parent Ping Thinkonic Expenses (3 KPIs: Total Spend, Pending Approval, Approved + New Expense)
 * with full facility category management, vendor/Contact association, receipts,
 * multi-role approval workflow, 5 analytics charts, and CSV export.
 * Expense records remain strictly separate from member invoices and revenue transactions.
 */
window.SCExpenses = (function () {
  const DEPARTMENTS = ['Facility & Rooms', 'Diet & Kitchen', 'Caregiving', 'Medical & Rehab', 'Activities & Recreation', 'Administration'];
  const PAYMENT_METHODS = ['UPI', 'Bank Transfer', 'NEFT', 'Card', 'Cash'];
  const APPROVAL_STATUSES = ['Pending Approval', 'Approved', 'Rejected'];

  const state = {
    tab: 'Ledger', // 'Ledger' | 'Approval Queue' | 'Reports & Analytics'
    role: 'Owner / Admin (Approver)', // 'Owner / Admin (Approver)' | 'Operations Manager (Approver)' | 'Staff (Submitter Only)'
    datePreset: 'All Time', // Today | This Week | This Month | This Year | All Time | Custom
    customStart: '',
    customEnd: '',
    search: '',
    catFilter: '',
    statusFilter: '',
    payFilter: '',
    sort: 'dateDesc',
    page: 1,
    pageSize: 8
  };

  function isApprover() {
    return state.role.includes('Approver');
  }

  function isAdmin() {
    return state.role === 'Owner / Admin (Approver)';
  }

  function getAllCategoryNames() {
    return window.SCData.expenseCategories.flatMap((g) => g.items);
  }

  function findCategoryGroup(catName) {
    const grp = window.SCData.expenseCategories.find((g) => g.items.includes(catName));
    return grp ? grp.group : 'Other';
  }

  function getDateBounds() {
    const D = window.SCData;
    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    if (state.datePreset === 'Today') return { start: today, end: today, label: today };
    if (state.datePreset === 'This Week') return { start: D.shiftDays(-6, today), end: today, label: 'Last 7 days' };
    if (state.datePreset === 'This Month') return { start: `${yr}-${String(mo).padStart(2, '0')}-01`, end: today, label: 'This Month' };
    if (state.datePreset === 'This Year') return { start: `${yr}-01-01`, end: today, label: 'This Year' };
    if (state.datePreset === 'Custom') return { start: state.customStart || '1900-01-01', end: state.customEnd || '2999-12-31', label: 'Custom Range' };
    return { start: '1900-01-01', end: '2999-12-31', label: 'All Time' };
  }

  function getFilteredExpenses() {
    const bounds = getDateBounds();
    const q = state.search.trim().toLowerCase();

    const list = window.SCData.expenses.filter((e) => {
      if (e.date < bounds.start || e.date > bounds.end) return false;
      const matchQ = !q || `${e.expenseId} ${e.expenseName} ${e.vendorName} ${e.contactId || ''} ${e.invoiceNo || ''} ${e.category}`.toLowerCase().includes(q);
      const matchCat = !state.catFilter || e.category === state.catFilter;
      const matchSt = state.tab === 'Approval Queue'
        ? e.approvalStatus === 'Pending Approval'
        : (!state.statusFilter || e.approvalStatus === state.statusFilter);
      const matchPay = !state.payFilter || e.paymentMethod === state.payFilter;
      return matchQ && matchCat && matchSt && matchPay;
    });

    list.sort((a, b) => {
      if (state.sort === 'dateAsc') return a.date.localeCompare(b.date);
      if (state.sort === 'amountDesc') return b.amount - a.amount;
      if (state.sort === 'amountAsc') return a.amount - b.amount;
      return b.date.localeCompare(a.date);
    });
    return list;
  }

  /* =========================================================
   * MAIN RENDERER
   * ========================================================= */
  function render() {
    const D = window.SCData;
    const UI = window.SCUI;
    const bounds = getDateBounds();
    const periodExpenses = D.expenses.filter((e) => e.date >= bounds.start && e.date <= bounds.end);

    const totalSpend = periodExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const pendingList = periodExpenses.filter((e) => e.approvalStatus === 'Pending Approval');
    const approvedList = periodExpenses.filter((e) => e.approvalStatus === 'Approved');
    const pendingTotal = pendingList.reduce((s, e) => s + Number(e.amount || 0), 0);
    const approvedTotal = approvedList.reduce((s, e) => s + Number(e.amount || 0), 0);

    const tabs = [
      { id: 'Ledger', label: 'Expenses Ledger', count: periodExpenses.length },
      { id: 'Approval Queue', label: 'Pending Approvals', count: D.expenses.filter((e) => e.approvalStatus === 'Pending Approval').length },
      { id: 'Reports & Analytics', label: 'Analytics & Reports' }
    ];

    let bodyHtml = '';
    if (state.tab === 'Reports & Analytics') bodyHtml = renderAnalyticsTab(periodExpenses);
    else bodyHtml = renderLedgerTab();

    return `
      ${UI.pageHeader({
        title: 'Expenses',
        description: 'Facility operational expenditure, vendor invoices, receipt verification, approvals & financial analytics (Parent Ping integration).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Expenses' }],
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Expense Role" onchange="window.SCExpenses.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Owner / Admin (Approver)" ${state.role === 'Owner / Admin (Approver)' ? 'selected' : ''}>Role: Owner / Admin (Approver)</option>
              <option value="Operations Manager (Approver)" ${state.role === 'Operations Manager (Approver)' ? 'selected' : ''}>Role: Ops Manager (Approver)</option>
              <option value="Staff (Submitter Only)" ${state.role === 'Staff (Submitter Only)' ? 'selected' : ''}>Role: Staff (Submitter Only)</option>
            </select>
          </div>
          ${isAdmin() ? UI.btnSecondary({ label: 'Categories', icon: 'category', onclick: 'window.SCExpenses.openManageCategoriesModal()' }) : ''}
          ${UI.btnSecondary({ label: 'Export CSV', icon: 'download', onclick: 'window.SCExpenses.exportCsv()' })}
          ${UI.btnPrimary({ label: 'New Expense', icon: 'add', onclick: 'window.SCExpenses.openExpenseModal()' })}
        `
      })}

      <!-- Date Range Strip -->
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-2">
        <div class="flex flex-wrap items-center gap-1.5">
          ${['Today', 'This Week', 'This Month', 'This Year', 'All Time', 'Custom'].map((p) => `
            <button type="button" onclick="window.SCExpenses.setDatePreset('${p}')"
              class="px-2.5 py-1 rounded text-label-sm ${state.datePreset === p ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface'}">${p}</button>
          `).join('')}
        </div>
        ${state.datePreset === 'Custom' ? `
          <div class="flex items-center gap-2 text-body-sm">
            <input id="exp-start" type="date" value="${UI.esc(state.customStart)}" class="rounded border border-light-outline-variant px-2 py-1 text-label-sm" />
            <span>to</span>
            <input id="exp-end" type="date" value="${UI.esc(state.customEnd)}" class="rounded border border-light-outline-variant px-2 py-1 text-label-sm" />
          </div>
        ` : `<span class="text-label-sm text-light-on-surface-variant">Period: <strong>${UI.esc(bounds.label)}</strong> · Separate from Member Revenue</span>`}
      </div>

      <!-- 3 Parent Expenses KPI Cards (Total Spend, Pending Approval, Approved) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Spend', value: D.formatCurrency(totalSpend), icon: 'account_balance_wallet', subtitle: `${periodExpenses.length} recorded expenses (${bounds.label})`, tone: 'primary' })}
        ${UI.kpiCard({ title: 'Pending Approval', value: D.formatCurrency(pendingTotal), icon: 'pending_actions', subtitle: `${pendingList.length} expenses awaiting approval`, tone: 'warning' })}
        ${UI.kpiCard({ title: 'Approved', value: D.formatCurrency(approvedTotal), icon: 'check_circle', subtitle: `${approvedList.length} approved expense records`, tone: 'success' })}
      </div>

      ${UI.tabs({ items: tabs, activeId: state.tab, onChange: 'window.SCExpenses.setTab' })}
      ${bodyHtml}
    `;
  }

  /* =========================================================
   * 3. EXPENSES LISTING TABLE
   * ========================================================= */
  function renderLedgerTab() {
    const D = window.SCData;
    const UI = window.SCUI;
    const allFiltered = getFilteredExpenses();
    const totalPages = Math.max(1, Math.ceil(allFiltered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const rows = allFiltered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const columns = [
      { label: 'Date', render: (r) => `<div class="tabular-nums font-medium">${UI.esc(r.date)}</div><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(r.expenseId)}</div>` },
      {
        label: 'Expense Name',
        render: (r) => `
          <button type="button" onclick="window.SCExpenses.openExpenseDrawer('${UI.esc(r.expenseId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.expenseName)}</button>
          <div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.department)} · By ${UI.esc(r.submittedBy)}</div>
        `
      },
      { label: 'Category', key: 'category' },
      { label: 'Amount (₹)', render: (r) => `<strong class="tabular-nums">${D.formatCurrency(r.amount)}</strong>` },
      {
        label: 'Contact / Vendor',
        render: (r) => r.contactId
          ? `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.vendorName)}</button><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>`
          : `<span class="text-light-on-surface-variant">${UI.esc(r.vendorName || 'Direct / No Contact')}</span>`
      },
      { label: 'Invoice Number', render: (r) => `<span class="font-mono text-mono-sm">${UI.esc(r.invoiceNo || '—')}</span>` },
      { label: 'Payment Method', key: 'paymentMethod' },
      { label: 'Approval Status', render: (r) => UI.statusBadge(r.approvalStatus) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCExpenses.openExpenseDrawer('${UI.esc(r.expenseId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
            ${r.approvalStatus === 'Pending Approval' && isApprover() ? `
              <button type="button" onclick="window.SCExpenses.approveExpense('${UI.esc(r.expenseId)}')" class="px-2 py-1 rounded bg-emerald-600 text-white text-label-sm">Approve</button>
              <button type="button" onclick="window.SCExpenses.openRejectModal('${UI.esc(r.expenseId)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm">Reject</button>
            ` : ''}
            ${r.approvalStatus !== 'Approved' || isAdmin()
              ? `<button type="button" onclick="window.SCExpenses.openExpenseModal('${UI.esc(r.expenseId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm">Edit</button>`
              : ''}
          </div>
        `
      }
    ];

    const pagination = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
        <span>Showing ${allFiltered.length ? (state.page - 1) * state.pageSize + 1 : 0}–${Math.min(state.page * state.pageSize, allFiltered.length)} of ${allFiltered.length} expenses</span>
        <div class="flex items-center gap-1.5">
          <button type="button" ${state.page <= 1 ? 'disabled' : ''} onclick="window.SCExpenses.setPage(${state.page - 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Prev</button>
          <span class="px-2">Page ${state.page} / ${totalPages}</span>
          <button type="button" ${state.page >= totalPages ? 'disabled' : ''} onclick="window.SCExpenses.setPage(${state.page + 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Next</button>
        </div>
      </div>
    `;

    return `
      ${UI.searchFilterBar({
        id: 'exp-filter-bar',
        searchId: 'exp-search-input',
        placeholder: 'Search expense name, vendor, Contact ID or invoice #...',
        searchValue: state.search,
        rightLabel: `${allFiltered.length} records`,
        filters: [
          { id: 'exp-cat-filter', label: 'Category', value: state.catFilter, options: [{ value: '', label: 'All categories' }, ...getAllCategoryNames()] },
          { id: 'exp-st-filter', label: 'Approval', value: state.statusFilter, options: [{ value: '', label: 'All approval statuses' }, ...APPROVAL_STATUSES] },
          { id: 'exp-pay-filter', label: 'Payment', value: state.payFilter, options: [{ value: '', label: 'All methods' }, ...PAYMENT_METHODS] },
          { id: 'exp-sort-filter', label: 'Sort', value: state.sort, options: [{ value: 'dateDesc', label: 'Date: Newest' }, { value: 'dateAsc', label: 'Date: Oldest' }, { value: 'amountDesc', label: 'Amount: High → Low' }, { value: 'amountAsc', label: 'Amount: Low → High' }] }
        ]
      })}
      ${UI.dataTable({ showPagination: false, columns, rows })}
      ${pagination}
    `;
  }

  /* =========================================================
   * 8. REPORTS & ANALYTICS (6 Summary Cards + 5 Charts)
   * ========================================================= */
  function renderAnalyticsTab(periodExpenses) {
    const D = window.SCData;
    const UI = window.SCUI;
    const C = window.SCCharts;

    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    const monthPrefix = `${yr}-${String(mo).padStart(2, '0')}`;
    const yearPrefix = `${yr}-`;

    const approvedAmt = periodExpenses.filter((e) => e.approvalStatus === 'Approved').reduce((s, e) => s + e.amount, 0);
    const pendingAmt = periodExpenses.filter((e) => e.approvalStatus === 'Pending Approval').reduce((s, e) => s + e.amount, 0);
    const rejectedAmt = periodExpenses.filter((e) => e.approvalStatus === 'Rejected').reduce((s, e) => s + e.amount, 0);
    const monthlySpend = D.expenses.filter((e) => e.approvalStatus === 'Approved' && e.date.startsWith(monthPrefix)).reduce((s, e) => s + e.amount, 0);
    const yearlySpend = D.expenses.filter((e) => e.approvalStatus === 'Approved' && e.date.startsWith(yearPrefix)).reduce((s, e) => s + e.amount, 0);

    const months = Array.from({ length: 5 }, (_, idx) => {
      const dt = new Date(yr, mo - 5 + idx, 1);
      return {
        label: dt.toLocaleString('en-GB', { month: 'short' }),
        prefix: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      };
    });
    const monthlyTrend = months.map((m) =>
      D.expenses.filter((e) => e.approvalStatus === 'Approved' && e.date.startsWith(m.prefix)).reduce((s, e) => s + e.amount, 0)
    );

    const groupTotals = {};
    const deptTotals = {};
    let medicalTotal = 0;
    let nonMedicalTotal = 0;
    periodExpenses.filter((e) => e.approvalStatus !== 'Rejected').forEach((e) => {
      const grp = e.categoryGroup || findCategoryGroup(e.category);
      groupTotals[grp] = (groupTotals[grp] || 0) + e.amount;
      deptTotals[e.department] = (deptTotals[e.department] || 0) + e.amount;
      if (grp === 'Medical & Healthcare') medicalTotal += e.amount;
      else nonMedicalTotal += e.amount;
    });

    const palette = ['#5B21B6', '#0EA5E9', '#10B981', '#F59E0B', '#6B7280'];

    return `
      <div class="grid grid-cols-2 lg:grid-cols-6 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Expenses', value: D.formatCurrency(approvedAmt + pendingAmt + rejectedAmt), icon: 'receipt_long', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Approved Expenses', value: D.formatCurrency(approvedAmt), icon: 'verified', tone: 'success' })}
        ${UI.kpiCard({ title: 'Pending Expenses', value: D.formatCurrency(pendingAmt), icon: 'pending_actions', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Rejected Expenses', value: D.formatCurrency(rejectedAmt), icon: 'cancel', tone: 'danger' })}
        ${UI.kpiCard({ title: 'Monthly Approved', value: D.formatCurrency(monthlySpend), icon: 'calendar_month', tone: 'info' })}
        ${UI.kpiCard({ title: 'Yearly Approved', value: D.formatCurrency(yearlySpend), icon: 'event', tone: 'primary' })}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Monthly Expense Trend (Approved)</h3>
          ${C.lineChart({
            labels: months.map((m) => m.label),
            series: [{ name: 'Approved Spend', data: monthlyTrend, color: '#5B21B6' }],
            yFormatter: (v) => D.formatCurrency(v)
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Expense Distribution by Category Group</h3>
          ${C.donutChart({
            centerLabel: 'Spend',
            centerValue: D.formatCurrency(medicalTotal + nonMedicalTotal),
            valueFormatter: (v) => D.formatCurrency(v),
            segments: Object.keys(groupTotals).map((k, idx) => ({ label: k, value: groupTotals[k], color: palette[idx % palette.length] }))
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Approved vs Pending vs Rejected</h3>
          ${C.barChart({
            labels: ['Approved', 'Pending Approval', 'Rejected'],
            series: [{ name: 'Amount', data: [approvedAmt, pendingAmt, rejectedAmt], colors: ['#10B981', '#F59E0B', '#EF4444'] }],
            yFormatter: (v) => D.formatCurrency(v)
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Department-wise Expenditure</h3>
          ${C.barChart({
            labels: Object.keys(deptTotals),
            series: [{ name: 'Spend', data: Object.values(deptTotals), color: '#0EA5E9' }],
            yFormatter: (v) => D.formatCurrency(v)
          })}
        </article>
        <article class="lg:col-span-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Medical vs Non-Medical Expenditure</h3>
          ${C.donutChart({
            centerLabel: 'Total',
            centerValue: D.formatCurrency(medicalTotal + nonMedicalTotal),
            valueFormatter: (v) => D.formatCurrency(v),
            segments: [
              { label: 'Medical & Healthcare', value: medicalTotal, color: '#0EA5E9' },
              { label: 'Non-Medical Facility & Ops', value: nonMedicalTotal, color: '#5B21B6' }
            ]
          })}
        </article>
      </div>
    `;
  }

  /* =========================================================
   * 4. ADD / EDIT EXPENSE MODAL
   * ========================================================= */
  function openExpenseModal(expenseId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const ex = expenseId ? D.expenses.find((e) => e.expenseId === expenseId) : null;
    if (ex && ex.approvalStatus === 'Approved' && !isAdmin()) {
      return UI.toast('Approved expenses can only be modified by Owner / Admin.', 'error');
    }

    const vendorContacts = D.contacts.filter((c) => (c.status || 'Active') === 'Active');
    const allCats = getAllCategoryNames();

    UI.openModal({
      title: ex ? `Edit Expense — ${ex.expenseId}` : 'New Expense',
      subtitle: 'Record operational expenditure, link centralized Contact/Vendor, upload invoice & receipt, and submit for approval.',
      size: 'xl',
      bodyHtml: `
        <form id="exp-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.formInput({ id: 'ef-name', label: 'Expense Name *', value: ex?.expenseName || '', required: true, placeholder: 'e.g., Weekly Organic Grocery & Kitchen Supplies' })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'ef-desc', label: 'Expense Description', value: ex?.description || '', rows: 2 })}</div>
          ${UI.datePicker({ id: 'ef-date', label: 'Expense Date *', value: ex?.date || D.TODAY, required: true })}
          ${UI.selectInput({ id: 'ef-cat', label: 'Expense Category *', value: ex?.category || allCats[0], options: [...allCats, 'Custom Category'], required: true })}
          <div id="ef-custom-cat-wrap" class="hidden sm:col-span-2">${UI.formInput({ id: 'ef-custom-cat', label: 'New Custom Category Name', placeholder: 'Enter custom category name...' })}</div>
          ${UI.selectInput({ id: 'ef-dept', label: 'Senior Care Department', value: ex?.department || DEPARTMENTS[0], options: DEPARTMENTS })}
          ${UI.selectInput({ id: 'ef-paymethod', label: 'Payment Method', value: ex?.paymentMethod || 'UPI', options: PAYMENT_METHODS })}
          ${UI.formInput({ id: 'ef-base', label: 'Base Amount (₹) *', type: 'number', min: 1, value: ex?.baseAmount ?? ex?.amount ?? '', required: true })}
          ${UI.formInput({ id: 'ef-tax', label: 'Applicable Tax (₹)', type: 'number', min: 0, value: ex?.taxAmount ?? 0 })}
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Total Expense Amount (₹)</label>
            <input id="ef-total" type="text" readonly class="w-full rounded border border-light-outline-variant bg-light-surface-container px-3 py-2 font-semibold text-body-sm" />
          </div>
          ${UI.formInput({ id: 'ef-ref', label: 'Payment Reference Number', value: ex?.paymentRef || '', placeholder: 'UTR / NEFT / Receipt #' })}

          <!-- C. Contact / Vendor Association -->
          <div class="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              ${UI.selectInput({
                id: 'ef-contact',
                label: 'Contact / Vendor Association (Centralized Contacts — Optional)',
                value: ex?.contactId || '',
                options: [{ value: '', label: 'No specific vendor / Direct utility bill' }, ...vendorContacts.map((c) => ({ value: c.contactId, label: `${c.name} (${c.contactId} · ${(c.categories || []).join(', ')})` }))]
              })}
            </div>
            <div id="ef-contact-preview" class="sm:col-span-2 text-body-sm text-light-on-surface-variant"></div>
          </div>

          <!-- D. Invoice & Receipt Details -->
          ${UI.formInput({ id: 'ef-invno', label: 'Invoice Number', value: ex?.invoiceNo || '', placeholder: 'Vendor Invoice #' })}
          ${UI.datePicker({ id: 'ef-invdate', label: 'Invoice Date', value: ex?.invoiceDate || D.TODAY })}
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Upload Invoice (PDF, JPG, JPEG, PNG)</label>
            <input id="ef-invfile" type="file" accept=".pdf,.jpg,.jpeg,.png" class="w-full rounded border border-light-outline-variant bg-white px-2.5 py-1.5 text-body-sm" />
            ${ex?.invoiceFile ? `<div class="text-[11px] text-light-on-surface-variant mt-0.5">Current: ${UI.esc(ex.invoiceFile)}</div>` : ''}
          </div>
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Upload Receipt (PDF, JPG, JPEG, PNG)</label>
            <input id="ef-recfile" type="file" accept=".pdf,.jpg,.jpeg,.png" class="w-full rounded border border-light-outline-variant bg-white px-2.5 py-1.5 text-body-sm" />
            ${ex?.receiptFile ? `<div class="text-[11px] text-light-on-surface-variant mt-0.5">Current: ${UI.esc(ex.receiptFile)}</div>` : ''}
          </div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'ef-remarks', label: 'Internal Remarks', value: ex?.remarks || '', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: ex ? 'Save & Resubmit' : 'Submit Expense for Approval', icon: 'save', onclick: `window.SCExpenses.saveExpense('${UI.esc(expenseId)}')` })}
      `
    });

    setTimeout(() => {
      const syncCalc = () => {
        const b = Number(document.getElementById('ef-base')?.value || 0);
        const t = Number(document.getElementById('ef-tax')?.value || 0);
        const totEl = document.getElementById('ef-total');
        if (totEl) totEl.value = D.formatCurrency(b + t);
      };
      const syncContact = () => {
        const cid = document.getElementById('ef-contact')?.value;
        const c = D.contacts.find((x) => x.contactId === cid);
        const box = document.getElementById('ef-contact-preview');
        if (box) {
          box.innerHTML = c
            ? `Linked Contact ID: <strong class="font-mono text-light-primary">${UI.esc(c.contactId)}</strong> · Phone: ${UI.esc(c.mobile)} · Email: ${UI.esc(c.email || '—')}`
            : 'No Contact linked — expense recorded directly without vendor association.';
        }
      };
      const syncCat = () => {
        const isCustom = document.getElementById('ef-cat')?.value === 'Custom Category';
        document.getElementById('ef-custom-cat-wrap')?.classList.toggle('hidden', !isCustom);
      };
      syncCalc();
      syncContact();
      syncCat();
      document.getElementById('ef-base')?.addEventListener('input', syncCalc);
      document.getElementById('ef-tax')?.addEventListener('input', syncCalc);
      document.getElementById('ef-contact')?.addEventListener('change', syncContact);
      document.getElementById('ef-cat')?.addEventListener('change', syncCat);
    }, 25);
  }

  function validateFileInput(el) {
    const file = el?.files?.[0];
    if (!file) return { valid: true, name: '' };
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      return { valid: false, error: `Unsupported format (${file.name}). Allowed: PDF, JPG, JPEG, PNG.` };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { valid: false, error: `${file.name} exceeds 5 MB limit.` };
    }
    return { valid: true, name: file.name };
  }

  function saveExpense(expenseId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('exp-form');
    if (!form.reportValidity()) return;

    const invCheck = validateFileInput(document.getElementById('ef-invfile'));
    const recCheck = validateFileInput(document.getElementById('ef-recfile'));
    if (!invCheck.valid) return UI.toast(invCheck.error, 'error');
    if (!recCheck.valid) return UI.toast(recCheck.error, 'error');

    let category = document.getElementById('ef-cat').value;
    if (category === 'Custom Category') {
      const custom = document.getElementById('ef-custom-cat').value.trim();
      if (!custom) return UI.toast('Please specify Custom Category Name.', 'error');
      category = custom;
      const otherGrp = D.expenseCategories.find((g) => g.group === 'Other');
      if (otherGrp && !otherGrp.items.includes(custom)) otherGrp.items.push(custom);
    }

    const baseAmount = Math.max(1, Number(document.getElementById('ef-base').value || 0));
    const taxAmount = Math.max(0, Number(document.getElementById('ef-tax').value || 0));
    const amount = baseAmount + taxAmount;
    const contactId = document.getElementById('ef-contact').value;
    const contact = contactId ? D.contacts.find((c) => c.contactId === contactId) : null;

    const payload = {
      expenseName: document.getElementById('ef-name').value.trim(),
      description: document.getElementById('ef-desc').value.trim(),
      date: document.getElementById('ef-date').value,
      category,
      categoryGroup: findCategoryGroup(category),
      department: document.getElementById('ef-dept').value,
      baseAmount,
      taxAmount,
      amount,
      paymentMethod: document.getElementById('ef-paymethod').value,
      paymentRef: document.getElementById('ef-ref').value.trim(),
      contactId,
      vendorName: contact ? contact.name : 'Direct Utility / No Vendor Linked',
      vendorPhone: contact?.mobile || '—',
      vendorEmail: contact?.email || '—',
      invoiceNo: document.getElementById('ef-invno').value.trim(),
      invoiceDate: document.getElementById('ef-invdate').value,
      remarks: document.getElementById('ef-remarks').value.trim()
    };

    if (expenseId) {
      const ex = D.expenses.find((e) => e.expenseId === expenseId);
      if (!ex) return;
      Object.assign(ex, payload);
      if (invCheck.name) ex.invoiceFile = invCheck.name;
      if (recCheck.name) ex.receiptFile = recCheck.name;
      ex.approvalStatus = 'Pending Approval';
      ex.approvedBy = '';
      ex.approvalDate = '';
      ex.rejectionReason = '';
      ex.auditTrail = ex.auditTrail || [];
      ex.auditTrail.unshift({ timestamp: `${D.TODAY} 16:25`, actor: D.currentUser.fullName, action: 'Edited & Resubmitted', notes: 'Status reset to Pending Approval after edit' });
      UI.toast(`Updated ${ex.expenseId} and submitted for approval`);
    } else {
      const newId = 'EXP-' + (1001 + D.expenses.length);
      D.expenses.unshift({
        expenseId: newId,
        ...payload,
        invoiceFile: invCheck.name || (payload.invoiceNo ? `${payload.invoiceNo.toLowerCase()}.pdf` : ''),
        receiptFile: recCheck.name || '',
        otherFiles: [],
        submittedBy: D.currentUser.fullName,
        submittedUserId: 'USR-01',
        submittedDate: D.TODAY,
        approvalStatus: 'Pending Approval',
        approvedBy: '',
        approvalDate: '',
        rejectionReason: '',
        auditTrail: [{ timestamp: `${D.TODAY} 16:25`, actor: D.currentUser.fullName, action: 'Submitted for Approval', notes: `Recorded ${D.formatCurrency(amount)}` }]
      });
      UI.toast(`Submitted ${newId} (${D.formatCurrency(amount)}) for approval`);
    }

    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * 5, 6 & 7. EXPENSE DETAILS DRAWER & APPROVAL WORKFLOW
   * ========================================================= */
  function openExpenseDrawer(expenseId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const e = D.expenses.find((x) => x.expenseId === expenseId);
    if (!e) return;

    UI.openDrawer({
      title: `${e.expenseId} — ${e.expenseName}`,
      subtitle: `${e.category} (${e.categoryGroup}) · ${e.department} · ${e.date}`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <!-- Expense Overview -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Approval Status</span>${UI.statusBadge(e.approvalStatus)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Total Amount</span><strong class="text-headline-sm">${D.formatCurrency(e.amount)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Payment Method</span><strong>${UI.esc(e.paymentMethod)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Submitted By</span>${UI.esc(e.submittedBy)}</div>
          </div>

          ${e.rejectionReason ? `<div class="rounded border border-red-200 bg-red-50 p-3 text-light-error"><strong>Rejection Reason:</strong> ${UI.esc(e.rejectionReason)}</div>` : ''}

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div class="rounded border border-light-outline-variant p-3">
              <div class="font-title text-title-md mb-1.5">Vendor / Contact Information</div>
              <div><strong>Name:</strong> ${e.contactId ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCContacts.openDetails('${UI.esc(e.contactId)}')" class="text-light-primary hover:underline">${UI.esc(e.vendorName)}</button>` : UI.esc(e.vendorName)}</div>
              <div><strong>Contact ID:</strong> <span class="font-mono">${UI.esc(e.contactId || 'None')}</span></div>
              <div><strong>Phone:</strong> ${UI.esc(e.vendorPhone || '—')}</div>
              <div><strong>Email:</strong> ${UI.esc(e.vendorEmail || '—')}</div>
            </div>
            <div class="rounded border border-light-outline-variant p-3">
              <div class="font-title text-title-md mb-1.5">Financial Breakdown</div>
              <div class="flex justify-between"><span>Base Amount:</span><strong class="tabular-nums">${D.formatCurrency(e.baseAmount ?? e.amount)}</strong></div>
              <div class="flex justify-between"><span>Taxes:</span><strong class="tabular-nums">${D.formatCurrency(e.taxAmount || 0)}</strong></div>
              <div class="flex justify-between border-t border-light-outline-variant mt-1 pt-1"><span>Total Amount:</span><strong class="tabular-nums">${D.formatCurrency(e.amount)}</strong></div>
              <div class="mt-1 text-label-sm text-light-on-surface-variant">Invoice #: ${UI.esc(e.invoiceNo || '—')} · Ref: ${UI.esc(e.paymentRef || '—')}</div>
            </div>
          </div>

          <div class="rounded border border-light-outline-variant p-3">
            <div class="font-title text-title-md mb-2">Supporting Documents (Invoice &amp; Receipt)</div>
            <div class="flex flex-wrap gap-2">
              ${e.invoiceFile ? UI.btnSecondary({ label: `Download Invoice (${e.invoiceFile})`, icon: 'description', onclick: `window.SCExpenses.downloadAttachment('${UI.esc(e.expenseId)}', 'invoice')` }) : `<span class="text-light-on-surface-variant">No invoice uploaded</span>`}
              ${e.receiptFile ? UI.btnSecondary({ label: `Download Receipt (${e.receiptFile})`, icon: 'receipt', onclick: `window.SCExpenses.downloadAttachment('${UI.esc(e.expenseId)}', 'receipt')` }) : `<span class="text-light-on-surface-variant">No receipt uploaded</span>`}
              ${UI.btnSecondary({ label: 'Upload / Replace Receipt', icon: 'upload_file', onclick: `window.SCUI.closeDrawer(); window.SCExpenses.openExpenseModal('${UI.esc(e.expenseId)}')` })}
            </div>
            ${e.remarks ? `<div class="mt-2 text-label-sm text-light-on-surface-variant"><strong>Remarks:</strong> ${UI.esc(e.remarks)}</div>` : ''}
          </div>

          <div>
            <h4 class="font-title text-title-md mb-2">Approval History &amp; Audit Trail</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
              ${(e.auditTrail || []).map((a) => `
                <div class="p-2.5 flex justify-between gap-2">
                  <div><strong>${UI.esc(a.action)}</strong> by ${UI.esc(a.actor)} — ${UI.esc(a.notes || '')}</div>
                  <span class="font-mono text-[11px] text-light-on-surface-variant shrink-0">${UI.esc(a.timestamp)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        ${e.approvalStatus === 'Pending Approval' && isApprover() ? `
          <button type="button" onclick="window.SCExpenses.openRejectModal('${UI.esc(e.expenseId)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-sm font-medium hover:bg-red-50">Reject</button>
          ${UI.btnPrimary({ label: 'Approve Expense', icon: 'check_circle', onclick: `window.SCExpenses.approveExpense('${UI.esc(e.expenseId)}', true)` })}
        ` : ''}
        ${isAdmin() && e.approvalStatus !== 'Approved' ? `<button type="button" onclick="window.SCExpenses.deleteExpense('${UI.esc(e.expenseId)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-sm">Delete</button>` : ''}
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
  }

  function approveExpense(expenseId, reopenDrawer = false) {
    const D = window.SCData;
    if (!isApprover()) return window.SCUI.toast('Permission Denied: Only authorized approvers can approve expenses.', 'error');
    const e = D.expenses.find((x) => x.expenseId === expenseId);
    if (!e) return;
    e.approvalStatus = 'Approved';
    e.approvedBy = D.currentUser.fullName;
    e.approvalDate = D.TODAY;
    e.rejectionReason = '';
    e.auditTrail = e.auditTrail || [];
    e.auditTrail.unshift({ timestamp: `${D.TODAY} 16:26`, actor: D.currentUser.fullName, action: 'Approved', notes: `Approved via ${state.role}` });
    window.SCUI.toast(`Approved ${e.expenseId} (${D.formatCurrency(e.amount)})`);
    if (reopenDrawer) openExpenseDrawer(expenseId);
    else window.SCApp.refresh();
  }

  function openRejectModal(expenseId) {
    if (!isApprover()) return window.SCUI.toast('Permission Denied: Only authorized approvers can reject expenses.', 'error');
    const UI = window.SCUI;
    const e = window.SCData.expenses.find((x) => x.expenseId === expenseId);
    if (!e) return;
    UI.openModal({
      title: `Reject Expense — ${e.expenseId}`,
      subtitle: `${e.expenseName} (${window.SCData.formatCurrency(e.amount)})`,
      bodyHtml: `
        <form id="exp-reject-form" class="flex flex-col gap-gutter-md">
          ${UI.textArea({ id: 'er-reason', label: 'Rejection Reason *', required: true, rows: 3, placeholder: 'Explain why expense is rejected...' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Reject', icon: 'cancel', onclick: `window.SCExpenses.confirmReject('${UI.esc(expenseId)}')` })}
      `
    });
  }

  function confirmReject(expenseId) {
    const D = window.SCData;
    const e = D.expenses.find((x) => x.expenseId === expenseId);
    const form = document.getElementById('exp-reject-form');
    if (!e || !form.reportValidity()) return;
    const reason = document.getElementById('er-reason').value.trim();
    e.approvalStatus = 'Rejected';
    e.approvedBy = D.currentUser.fullName;
    e.approvalDate = D.TODAY;
    e.rejectionReason = reason;
    e.auditTrail = e.auditTrail || [];
    e.auditTrail.unshift({ timestamp: `${D.TODAY} 16:27`, actor: D.currentUser.fullName, action: 'Rejected', notes: reason });
    window.SCUI.closeModal();
    window.SCUI.closeDrawer();
    window.SCUI.toast(`Rejected ${e.expenseId}`);
    window.SCApp.refresh();
  }

  function deleteExpense(expenseId) {
    if (!isAdmin()) return window.SCUI.toast('Only Owner / Admin can delete pending/rejected expenses.', 'error');
    const D = window.SCData;
    const exp = D.expenses.find((e) => e.expenseId === expenseId);
    if (!exp) return;
    const blockers = exp.approvalStatus === 'Approved' ? ['Approved financial expenditure must remain in audit history'] : [];
    window.SCDeletions.confirmDeleteWithReason({
      entityType: 'Expense',
      entityLabel: 'expense',
      recordName: exp.expenseName,
      subInfo: `${exp.expenseId} · ${D.formatCurrency(exp.amount)}`,
      recordId: exp.expenseId,
      blockers,
      onDelete: () => {
        const idx = D.expenses.findIndex((e) => e.expenseId === expenseId);
        if (idx === -1) return false;
        D.expenses.splice(idx, 1);
      }
    });
  }

  function downloadAttachment(expenseId, kind) {
    const D = window.SCData;
    const e = D.expenses.find((x) => x.expenseId === expenseId);
    if (!e) return;
    const fileName = kind === 'invoice' ? e.invoiceFile : e.receiptFile;
    e.auditTrail = e.auditTrail || [];
    e.auditTrail.unshift({ timestamp: `${D.TODAY} 16:28`, actor: D.currentUser.fullName, action: `Downloaded ${kind}`, notes: fileName });
    window.SCUI.toast(`Prepared secure download for ${fileName}`);
  }

  function openManageCategoriesModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Manage Expense Categories',
      subtitle: 'Add facility, medical, or activity expense categories.',
      bodyHtml: `
        <form id="exp-cat-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'ec-group', label: 'Category Group', options: D.expenseCategories.map((g) => g.group) })}
          ${UI.formInput({ id: 'ec-name', label: 'New Category Name', required: true, placeholder: 'e.g., Solar Maintenance' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Add Category', icon: 'add', onclick: 'window.SCExpenses.addCustomCategory()' })}
      `
    });
  }

  function addCustomCategory() {
    const D = window.SCData;
    const form = document.getElementById('exp-cat-form');
    if (!form.reportValidity()) return;
    const grpName = document.getElementById('ec-group').value;
    const catName = document.getElementById('ec-name').value.trim();
    const grp = D.expenseCategories.find((g) => g.group === grpName);
    if (grp && !grp.items.includes(catName)) grp.items.push(catName);
    window.SCUI.closeModal();
    window.SCUI.toast(`Added category "${catName}" under ${grpName}`);
    window.SCApp.refresh();
  }

  function exportCsv() {
    const rows = getFilteredExpenses();
    const header = ['Expense ID', 'Date', 'Expense Name', 'Category', 'Department', 'Vendor', 'Contact ID', 'Invoice #', 'Payment Method', 'Amount', 'Approval Status'];
    const lines = [header.join(',')];
    rows.forEach((r) => {
      lines.push([r.expenseId, r.date, r.expenseName, r.category, r.department, r.vendorName, r.contactId, r.invoiceNo, r.paymentMethod, r.amount, r.approvalStatus].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ping-expenses-${window.SCData.TODAY}.csv`;
    a.click();
    window.SCUI.toast(`Exported ${rows.length} expense records to CSV`);
  }

  function bindEvents() {
    const bind = (id, key, refocus = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(refocus ? 'input' : 'change', (e) => {
        state[key] = e.target.value;
        if (!refocus) state.page = 1;
        window.SCApp.refresh(refocus ? { focusId: id } : {});
      });
    };
    bind('exp-search-input', 'search', true);
    bind('exp-cat-filter', 'catFilter');
    bind('exp-st-filter', 'statusFilter');
    bind('exp-pay-filter', 'payFilter');
    bind('exp-sort-filter', 'sort');
    bind('exp-start', 'customStart');
    bind('exp-end', 'customEnd');
  }

  return {
    render,
    bindEvents,
    setTab: (t) => { state.tab = t; state.page = 1; window.SCApp.refresh(); },
    setRole: (r) => { state.role = r; window.SCApp.refresh(); },
    setDatePreset: (p) => { state.datePreset = p; state.page = 1; window.SCApp.refresh(); },
    setPage: (p) => { state.page = p; window.SCApp.refresh(); },
    openExpenseModal,
    saveExpense,
    openExpenseDrawer,
    approveExpense,
    openRejectModal,
    confirmReject,
    deleteExpense,
    downloadAttachment,
    openManageCategoriesModal,
    addCustomCategory,
    exportCsv
  };
})();
