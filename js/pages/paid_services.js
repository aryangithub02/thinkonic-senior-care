/**
 * PAID SPECIALIZED SERVICES MODULE — Extends Activities & Timetable
 * Covers:
 * - Service Catalogue (Per Session, Hourly, Package, Custom Pricing + Membership Plan Inclusion)
 * - Individual Session Booking (Citizen auto-fill, Conflict & Double-booking prevention)
 * - Specialist Management (Linked to Contacts & Users + Clinical Qualification Guardrails)
 * - Paid Sessions Management (7 statuses, Completion-triggered Package Deduction, Clinical Notes w/ RBAC)
 * - Integrated Timetable (Regular vs Paid visual differentiation + Specialist Slot Availability)
 * - Package Management (Purchase, Expiry, Completion-only Deduction, Renew/Top-up)
 * - Billing & Payments Sync (No duplicate invoices on edit, Refunds, Collected vs Pending)
 * - Dashboard (8 KPIs + 5 Charts + Date Filters + CSV Export)
 */
window.SCPaidServices = (function () {
  const SERVICE_CATEGORIES = [
    'Clinical Physiotherapy',
    'Individualized Physical Rehabilitation',
    'Specialized Therapeutic Sessions',
    'One-on-One Personal Training',
    'Mobility and Balance Training',
    'Post-Injury Rehabilitation',
    'Personalized Exercise Programs',
    'Other Custom Professional Services'
  ];

  const SESSION_STATUSES = ['Booked', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rescheduled', 'No Show'];
  const PRICING_TYPES = ['Per Session', 'Hourly', 'Package', 'Custom'];

  const state = {
    subTab: 'Sessions', // Dashboard | Sessions | Timetable | Catalogue | Packages | Specialists
    role: 'Owner / Admin', // Owner / Admin | Clinical Specialist | Coordinator (Restricted)
    dashPreset: 'All Time', // Today | This Week | This Month | All Time
    search: '',
    catFilter: '',
    specFilter: '',
    statusFilter: '',
    payFilter: '',
    ttView: 'daily', // daily | weekly | monthly
    ttDate: window.SCData.TODAY
  };

  function isClinicalAuthorizedRole() {
    return state.role === 'Owner / Admin' || state.role === 'Clinical Specialist';
  }

  function isAdminRole() {
    return state.role === 'Owner / Admin';
  }

  function addMinutes(timeStr, mins) {
    const [hh, mm] = String(timeStr || '09:00').split(':').map(Number);
    const total = (hh || 0) * 60 + (mm || 0) + Number(mins || 45);
    const nh = Math.floor(total / 60) % 24;
    const nm = total % 60;
    return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
  }

  function timesOverlap(s1, e1, s2, e2) {
    return s1 < e2 && s2 < e1;
  }

  function findSlotConflict(date, startTime, endTime, specialistContactId, citizenContactId, excludeSessionId = '') {
    const activeStatuses = ['Booked', 'Confirmed', 'In Progress', 'Rescheduled', 'Completed'];
    const sessions = window.SCData.paidSessions.filter((s) =>
      s.date === date && s.sessionId !== excludeSessionId && activeStatuses.includes(s.sessionStatus)
    );
    const specConflict = sessions.find((s) =>
      s.specialistContactId === specialistContactId && timesOverlap(startTime, endTime, s.startTime, s.endTime)
    );
    if (specConflict) {
      return `Specialist ${specConflict.specialistName} is already booked (${specConflict.startTime}–${specConflict.endTime}, ${specConflict.sessionId}).`;
    }
    const citizenConflict = sessions.find((s) =>
      s.contactId === citizenContactId && timesOverlap(startTime, endTime, s.startTime, s.endTime)
    );
    if (citizenConflict) {
      return `Citizen already has a session booked at ${citizenConflict.startTime}–${citizenConflict.endTime} (${citizenConflict.serviceName}).`;
    }
    return '';
  }

  function getActiveMembership(contactId) {
    return window.SCData.memberships.find((m) =>
      m.contactId === contactId && ['Active', 'Expiring Soon'].includes(m.membershipStatus)
    ) || window.SCData.memberships.find((m) => m.contactId === contactId) || null;
  }

  function isServiceIncludedInPlan(service, membership) {
    if (!service || !membership) return false;
    return Array.isArray(service.includedInPlanIds) && service.includedInPlanIds.includes(membership.planId);
  }

  function getFilteredSessions() {
    const q = state.search.trim().toLowerCase();
    return window.SCData.paidSessions.filter((s) => {
      const matchQ = !q || `${s.sessionId} ${s.memberName} ${s.contactId} ${s.serviceName} ${s.specialistName}`.toLowerCase().includes(q);
      const matchCat = !state.catFilter || s.serviceCategory === state.catFilter;
      const matchSpec = !state.specFilter || s.specialistContactId === state.specFilter;
      const matchSt = !state.statusFilter || s.sessionStatus === state.statusFilter;
      const matchPay = !state.payFilter || s.paymentStatus === state.payFilter;
      return matchQ && matchCat && matchSpec && matchSt && matchPay;
    });
  }

  function getPresetRange(preset) {
    const D = window.SCData;
    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    if (preset === 'Today') return { start: today, end: today };
    if (preset === 'This Week') return { start: D.shiftDays(-6, today), end: today };
    if (preset === 'This Month') return { start: `${yr}-${String(mo).padStart(2, '0')}-01`, end: today };
    return { start: '1900-01-01', end: '2999-12-31' };
  }

  function computePaidMetrics(range) {
    const D = window.SCData;
    const inWin = (d) => d >= range.start && d <= range.end;
    const sessions = D.paidSessions.filter((s) => inWin(s.date));
    const txns = D.paymentTransactions.filter((t) =>
      inWin(t.date) && ['Paid Specialized Services', 'Physiotherapy'].includes(t.serviceCategory)
    );
    const collected = txns.filter((t) => t.type === 'Payment' && t.status === 'Success').reduce((s, t) => s + t.amount, 0);
    const refunded = txns.filter((t) => t.type === 'Refund').reduce((s, t) => s + t.amount, 0);
    const paidServiceInvoices = D.invoices.filter((i) =>
      inWin(i.invoiceDate) && ['Service Charge', 'Service Package'].includes(i.type)
    );
    const pending = paidServiceInvoices.reduce((s, i) => s + Number(i.outstandingAmount || 0), 0);

    return {
      total: sessions.length,
      today: D.paidSessions.filter((s) => s.date === D.TODAY && s.sessionStatus !== 'Cancelled').length,
      completed: sessions.filter((s) => s.sessionStatus === 'Completed').length,
      upcoming: sessions.filter((s) => ['Booked', 'Confirmed', 'Rescheduled'].includes(s.sessionStatus) && s.date >= D.TODAY).length,
      cancelled: sessions.filter((s) => s.sessionStatus === 'Cancelled').length,
      revenue: Math.max(0, collected - refunded),
      pending,
      activePackages: D.servicePackages.filter((p) => p.status === 'Active' && p.remainingSessions > 0).length
    };
  }

  /* =========================================================
   * MAIN PAID SPECIALIZED SERVICES VIEW
   * ========================================================= */
  function render() {
    const D = window.SCData;
    const UI = window.SCUI;

    const tabs = [
      { id: 'Dashboard', label: 'Dashboard & Reports', icon: 'analytics' },
      { id: 'Sessions', label: 'Paid Sessions', icon: 'event_note', count: D.paidSessions.length },
      { id: 'Timetable', label: 'Integrated Timetable', icon: 'calendar_month' },
      { id: 'Catalogue', label: 'Service Catalogue', icon: 'medical_services', count: D.paidServicesCatalog.length },
      { id: 'Packages', label: 'Service Packages', icon: 'inventory_2', count: D.servicePackages.length },
      { id: 'Specialists', label: 'Specialists', icon: 'stethoscope', count: D.specialistProfiles.length }
    ];

    let bodyHtml = '';
    if (state.subTab === 'Dashboard') bodyHtml = renderDashboard();
    else if (state.subTab === 'Sessions') bodyHtml = renderSessions();
    else if (state.subTab === 'Timetable') bodyHtml = renderTimetable();
    else if (state.subTab === 'Catalogue') bodyHtml = renderCatalogue();
    else if (state.subTab === 'Packages') bodyHtml = renderPackages();
    else if (state.subTab === 'Specialists') bodyHtml = renderSpecialists();

    return `
      <div class="flex flex-col gap-gutter-lg">
        <!-- Sub-navigation & Role Selector -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-2.5">
          <div class="flex flex-wrap items-center gap-1.5">
            ${tabs.map((t) => `
              <button type="button" onclick="window.SCPaidServices.setSubTab('${t.id}')"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-sm transition-colors ${state.subTab === t.id ? 'bg-light-primary text-light-on-primary font-semibold' : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'}">
                <span class="material-symbols-outlined text-[16px]">${t.icon}</span>
                <span>${UI.esc(t.label)}</span>
                ${t.count !== undefined ? `<span class="rounded-full px-1.5 py-0 text-[10px] ${state.subTab === t.id ? 'bg-white/20 text-white' : 'bg-light-surface-container text-light-on-surface-variant'}">${t.count}</span>` : ''}
              </button>
            `).join('')}
          </div>
          <div class="flex items-center gap-2">
            <div class="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-label-sm">
              <span class="material-symbols-outlined text-[15px] text-light-primary">shield_person</span>
              <select aria-label="Clinical Access Role" onchange="window.SCPaidServices.setRole(this.value)"
                class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
                <option value="Owner / Admin" ${state.role === 'Owner / Admin' ? 'selected' : ''}>Role: Owner / Admin</option>
                <option value="Clinical Specialist" ${state.role === 'Clinical Specialist' ? 'selected' : ''}>Role: Clinical Specialist</option>
                <option value="Coordinator (Restricted)" ${state.role === 'Coordinator (Restricted)' ? 'selected' : ''}>Role: Coordinator (Restricted)</option>
              </select>
            </div>
            ${UI.btnSecondary({ label: 'Buy Package', icon: 'add_card', onclick: 'window.SCPaidServices.openPurchasePackageModal()' })}
            ${UI.btnPrimary({ label: 'Book Session', icon: 'event_available', onclick: 'window.SCPaidServices.openBookSessionModal()' })}
          </div>
        </div>

        ${bodyHtml}
      </div>
    `;
  }

  /* =========================================================
   * 10. DASHBOARD & REPORTS (8 KPIs + 5 Charts + Export)
   * ========================================================= */
  function renderDashboard() {
    const D = window.SCData;
    const UI = window.SCUI;
    const C = window.SCCharts;
    const range = getPresetRange(state.dashPreset);
    const m = computePaidMetrics(range);

    const catCounts = {};
    const specCounts = {};
    const svcCounts = {};
    D.paidSessions.filter((s) => s.date >= range.start && s.date <= range.end).forEach((s) => {
      catCounts[s.serviceCategory] = (catCounts[s.serviceCategory] || 0) + 1;
      specCounts[s.specialistName] = (specCounts[s.specialistName] || 0) + 1;
      svcCounts[s.serviceName] = (svcCounts[s.serviceName] || 0) + 1;
    });

    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    const months = Array.from({ length: 5 }, (_, idx) => {
      const dt = new Date(yr, mo - 5 + idx, 1);
      return {
        label: dt.toLocaleString('en-GB', { month: 'short' }),
        prefix: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      };
    });
    const monthlyRev = months.map((mm) =>
      D.paymentTransactions
        .filter((t) => t.type === 'Payment' && t.status === 'Success' && ['Paid Specialized Services', 'Physiotherapy'].includes(t.serviceCategory) && String(t.date || '').startsWith(mm.prefix))
        .reduce((s, t) => s + t.amount, 0)
    );

    const completedVal = D.paidSessions.filter((s) => s.sessionStatus === 'Completed').length;
    const cancelledVal = D.paidSessions.filter((s) => s.sessionStatus === 'Cancelled').length;
    const noShowVal = D.paidSessions.filter((s) => s.sessionStatus === 'No Show').length;
    const activeVal = D.paidSessions.filter((s) => ['Booked', 'Confirmed', 'In Progress', 'Rescheduled'].includes(s.sessionStatus)).length;

    return `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
          ${['Today', 'This Week', 'This Month', 'All Time'].map((p) => `
            <button type="button" onclick="window.SCPaidServices.setDashPreset('${p}')"
              class="px-2.5 py-1 rounded text-label-sm ${state.dashPreset === p ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">${p}</button>
          `).join('')}
        </div>
        ${UI.btnSecondary({ label: 'Export Paid Services CSV', icon: 'download', onclick: 'window.SCPaidServices.exportReportCsv()' })}
      </div>

      <!-- 8 Summary KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Paid Sessions', value: m.total, icon: 'event_note', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Sessions Scheduled Today', value: m.today, icon: 'today', tone: 'info' })}
        ${UI.kpiCard({ title: 'Sessions Completed', value: m.completed, icon: 'task_alt', tone: 'success' })}
        ${UI.kpiCard({ title: 'Upcoming Sessions', value: m.upcoming, icon: 'upcoming', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Cancelled Sessions', value: m.cancelled, icon: 'event_busy', tone: 'danger' })}
        ${UI.kpiCard({ title: 'Revenue from Paid Services', value: D.formatCurrency(m.revenue), icon: 'payments', subtitle: 'Collected payments net of refunds', tone: 'success' })}
        ${UI.kpiCard({ title: 'Pending Payments', value: D.formatCurrency(m.pending), icon: 'pending_actions', subtitle: 'Excluded from collected revenue', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Active Service Packages', value: m.activePackages, icon: 'inventory_2', tone: 'info' })}
      </div>

      <!-- 5 Interactive Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Paid Sessions by Service Category</h3>
          ${C.barChart({
            labels: Object.keys(catCounts).map((k) => k.split(' ').slice(0, 2).join(' ')),
            series: [{ name: 'Sessions', data: Object.values(catCounts), color: '#5B21B6' }]
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Monthly Paid Services Revenue</h3>
          ${C.lineChart({
            labels: months.map((x) => x.label),
            series: [{ name: 'Collected Revenue', data: monthlyRev, color: '#047857' }],
            yFormatter: (v) => D.formatCurrency(v)
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Specialist-wise Session Distribution</h3>
          ${C.barChart({
            labels: Object.keys(specCounts),
            series: [{ name: 'Sessions', data: Object.values(specCounts), color: '#0EA5E9' }]
          })}
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Session Completion vs Cancellation</h3>
          ${C.donutChart({
            centerLabel: 'Sessions',
            centerValue: D.paidSessions.length,
            segments: [
              { label: 'Completed', value: completedVal, color: '#10B981' },
              { label: 'Upcoming / Active', value: activeVal, color: '#5B21B6' },
              { label: 'Cancelled', value: cancelledVal, color: '#EF4444' },
              { label: 'No Show', value: noShowVal, color: '#F59E0B' }
            ]
          })}
        </article>
        <article class="lg:col-span-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl">
          <h3 class="font-headline text-title-md mb-3">Most Booked Specialized Services</h3>
          ${C.barChart({
            labels: Object.keys(svcCounts),
            series: [{ name: 'Bookings', data: Object.values(svcCounts), color: '#84CC16' }]
          })}
        </article>
      </div>
    `;
  }

  /* =========================================================
   * 5. PAID SESSIONS LISTING & MANAGEMENT
   * ========================================================= */
  function renderSessions() {
    const D = window.SCData;
    const UI = window.SCUI;
    const rows = getFilteredSessions();

    const columns = [
      { label: 'Session ID', render: (r) => `<button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(r.sessionId)}')" class="font-mono text-mono-sm font-semibold text-light-primary hover:underline">${UI.esc(r.sessionId)}</button>` },
      { label: 'Citizen Name', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(r.contactId)} · ${UI.esc(r.memberType)}</div>` },
      { label: 'Service Name', render: (r) => `<div class="font-medium">${UI.esc(r.serviceName)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.pricingMode)}${r.packageId ? ` (${UI.esc(r.packageId)})` : ''}</div>` },
      { label: 'Specialist', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.specialistContactId)}')" class="text-light-primary hover:underline text-left">${UI.esc(r.specialistName)}</button>` },
      { label: 'Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.date)}</span>` },
      { label: 'Start Time', render: (r) => `<span class="tabular-nums">${UI.esc(r.startTime)}</span>` },
      { label: 'End Time', render: (r) => `<span class="tabular-nums">${UI.esc(r.endTime)}</span>` },
      { label: 'Duration', render: (r) => `<span class="tabular-nums">${r.duration} min</span>` },
      { label: 'Session Amount', render: (r) => `<span class="tabular-nums font-medium">${r.amount === 0 ? '₹0 (Plan)' : D.formatCurrency(r.amount)}</span>` },
      { label: 'Payment Status', render: (r) => UI.statusBadge(r.paymentStatus) },
      { label: 'Session Status', render: (r) => UI.statusBadge(r.sessionStatus) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
            ${['Booked', 'Confirmed', 'Rescheduled', 'In Progress'].includes(r.sessionStatus) ? `
              <button type="button" onclick="window.SCPaidServices.markSessionAttendance('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary text-label-sm">${r.attendanceMarked ? 'Present ✓' : 'Attendance'}</button>
              <button type="button" onclick="window.SCPaidServices.markSessionCompleted('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded bg-emerald-600 text-white text-label-sm">Complete</button>
              <button type="button" onclick="window.SCPaidServices.openBookSessionModal('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Reschedule</button>
              <button type="button" onclick="window.SCPaidServices.openCancelSessionModal('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm hover:bg-red-50">Cancel</button>
            ` : ''}
            ${r.invoiceNo ? `<button type="button" onclick="window.SCPaidServices.viewSessionPayment('${UI.esc(r.sessionId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Payment</button>` : ''}
          </div>
        `
      }
    ];

    return `
      ${UI.searchFilterBar({
        id: 'ps-filter-bar',
        searchId: 'ps-search-input',
        placeholder: 'Search Session ID, Citizen, Contact ID, Service or Specialist...',
        searchValue: state.search,
        rightLabel: `${rows.length} sessions`,
        filters: [
          { id: 'ps-cat-filter', label: 'Category', value: state.catFilter, options: [{ value: '', label: 'All categories' }, ...SERVICE_CATEGORIES] },
          { id: 'ps-spec-filter', label: 'Specialist', value: state.specFilter, options: [{ value: '', label: 'All specialists' }, ...D.specialistProfiles.map((sp) => ({ value: sp.contactId, label: sp.name }))] },
          { id: 'ps-status-filter', label: 'Session Status', value: state.statusFilter, options: [{ value: '', label: 'All statuses' }, ...SESSION_STATUSES] },
          { id: 'ps-pay-filter', label: 'Payment', value: state.payFilter, options: [{ value: '', label: 'All payment' }, 'Paid', 'Pending', 'Partial', 'Refunded', 'Included in Plan'] }
        ]
      })}

      ${UI.dataTable({ columns, rows })}
    `;
  }

  /* =========================================================
   * 6. INTEGRATED PAID + REGULAR TIMETABLE & SPECIALIST SLOTS
   * ========================================================= */
  function renderTimetable() {
    const D = window.SCData;
    const UI = window.SCUI;
    const activeDate = state.ttDate || D.TODAY;
    const slots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

    const dayPaid = D.paidSessions.filter((s) => s.date === activeDate && s.sessionStatus !== 'Cancelled');
    const dayRegular = D.activities.filter((a) => a.date === activeDate || (a.recurring && a.recurring !== 'One-time'));

    const mergedTimeline = [
      ...dayRegular.map((a) => ({
        kind: 'Regular',
        id: a.id,
        title: a.name,
        subtitle: `Instructor: ${a.instructor} · Group (${(a.assignedContactIds || []).length}/${a.maxParticipants})`,
        location: a.location,
        startTime: a.startTime,
        endTime: a.endTime,
        status: a.status
      })),
      ...dayPaid.map((s) => ({
        kind: 'Paid',
        id: s.sessionId,
        title: s.serviceName,
        subtitle: `Citizen: ${s.memberName} · Specialist: ${s.specialistName}`,
        location: s.location,
        startTime: s.startTime,
        endTime: s.endTime,
        status: s.sessionStatus
      }))
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));

    const viewSwitch = `
      <div class="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
        ${['daily', 'weekly', 'monthly'].map((v) => `
          <button type="button" onclick="window.SCPaidServices.setTtView('${v}')"
            class="px-2.5 py-1 rounded text-label-sm capitalize ${state.ttView === v ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">${v}</button>
        `).join('')}
      </div>
    `;

    const legend = `
      <div class="flex flex-wrap items-center gap-3 text-label-sm">
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-light-primary-container border border-light-primary/40"></span>Regular Activity (Membership / Free)</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-100 border border-emerald-400"></span>Paid Specialized Session (Individual Booking)</span>
      </div>
    `;

    let gridHtml = '';
    if (state.ttView === 'daily') {
      gridHtml = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <section class="lg:col-span-7 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-headline text-title-md mb-3">Combined Daily Schedule — ${UI.esc(activeDate)}</h3>
            <div class="flex flex-col gap-2">
              ${mergedTimeline.length ? mergedTimeline.map((item) => `
                <div class="rounded border p-3 flex flex-wrap items-center justify-between gap-2 ${item.kind === 'Paid' ? 'border-emerald-300 bg-emerald-50/60' : 'border-violet-200 bg-light-primary-container/25'}">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-label-sm font-semibold tabular-nums">${UI.esc(item.startTime)}–${UI.esc(item.endTime)}</span>
                      <span class="rounded px-1.5 py-0 text-[10px] font-semibold ${item.kind === 'Paid' ? 'bg-emerald-600 text-white' : 'bg-light-primary text-white'}">${item.kind === 'Paid' ? 'PAID SERVICE' : 'REGULAR'}</span>
                      <strong class="text-body-sm">${UI.esc(item.title)}</strong>
                    </div>
                    <div class="text-label-sm text-light-on-surface-variant mt-0.5">${UI.esc(item.subtitle)} · ${UI.esc(item.location)}</div>
                  </div>
                  <div class="flex items-center gap-2">
                    ${UI.statusBadge(item.status)}
                    ${item.kind === 'Paid'
                      ? `<button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(item.id)}')" class="text-label-sm font-semibold text-emerald-700 hover:underline">Session</button>`
                      : `<button type="button" onclick="window.SCOperations.openActivityAttendanceDrawer('${UI.esc(item.id)}', '${UI.esc(activeDate)}')" class="text-label-sm font-semibold text-light-primary hover:underline">Attendance</button>`}
                  </div>
                </div>
              `).join('') : UI.emptyState({ title: 'No sessions on this date' })}
            </div>
          </section>

          <section class="lg:col-span-5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-headline text-title-md mb-1">Specialist Slot Availability</h3>
            <p class="text-label-sm text-light-on-surface-variant mb-3">Click an Available slot to book directly on ${UI.esc(activeDate)}.</p>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr class="border-b border-light-outline-variant text-light-on-surface-variant">
                    <th class="py-1.5 pr-2">Time</th>
                    ${D.specialistProfiles.map((sp) => `<th class="py-1.5 px-1 text-center">${UI.esc(sp.name.split(' ').slice(0, 2).join(' '))}</th>`).join('')}
                  </tr>
                </thead>
                <tbody class="divide-y divide-light-outline-variant/60">
                  ${slots.map((slot) => {
                    const slotEnd = addMinutes(slot, 45);
                    return `
                      <tr>
                        <td class="py-1.5 pr-2 font-mono font-medium tabular-nums">${slot}</td>
                        ${D.specialistProfiles.map((sp) => {
                          const occ = dayPaid.find((s) => s.specialistContactId === sp.contactId && timesOverlap(slot, slotEnd, s.startTime, s.endTime));
                          return occ
                            ? `<td class="p-1 text-center"><button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(occ.sessionId)}')" class="w-full rounded bg-amber-100 border border-amber-300 text-amber-900 px-1 py-0.5 truncate" title="${UI.esc(occ.serviceName)} — ${UI.esc(occ.memberName)}">Booked</button></td>`
                            : `<td class="p-1 text-center"><button type="button" onclick="window.SCPaidServices.openBookSessionModal('', '${UI.esc(activeDate)}', '${slot}', '${UI.esc(sp.contactId)}')" class="w-full rounded bg-emerald-50 border border-emerald-200 text-emerald-700 px-1 py-0.5 hover:bg-emerald-100">Open</button></td>`;
                        }).join('')}
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      `;
    } else if (state.ttView === 'weekly') {
      const baseDt = new Date(`${activeDate}T00:00:00`);
      const dow = baseDt.getDay();
      const mon = new Date(baseDt);
      mon.setDate(baseDt.getDate() + (dow === 0 ? -6 : 1 - dow));
      const days = Array.from({ length: 7 }, (_, i) => {
        const dt = new Date(mon);
        dt.setDate(mon.getDate() + i);
        return { date: D.formatYMD(dt), label: dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) };
      });
      gridHtml = `
        <div class="grid grid-cols-1 md:grid-cols-7 gap-2">
          ${days.map((d) => {
            const pList = D.paidSessions.filter((s) => s.date === d.date);
            return `
              <div class="rounded border ${d.date === D.TODAY ? 'border-light-primary bg-light-primary-container/15' : 'border-light-outline-variant bg-light-surface-container-lowest'} p-2 flex flex-col gap-1.5 min-h-[180px]">
                <div class="font-label text-label-sm font-semibold border-b border-light-outline-variant pb-1">${UI.esc(d.label)}</div>
                ${pList.map((s) => `
                  <button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(s.sessionId)}')"
                    class="text-left rounded border border-emerald-300 bg-emerald-50 p-1.5 text-[11px] hover:bg-emerald-100">
                    <div class="font-mono font-semibold text-emerald-800">${UI.esc(s.startTime)} Paid</div>
                    <div class="font-medium truncate">${UI.esc(s.serviceName)}</div>
                    <div class="text-light-on-surface-variant truncate">${UI.esc(s.memberName)}</div>
                  </button>
                `).join('')}
                ${!pList.length ? `<span class="text-[11px] text-light-on-surface-variant">No paid bookings</span>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const dt = new Date(`${activeDate}T00:00:00`);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
      gridHtml = `
        <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
          <h3 class="font-headline text-title-md mb-3">${UI.esc(dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))} — Paid & Regular Calendar</h3>
          <div class="grid grid-cols-7 gap-1.5">
            ${Array.from({ length: daysInMonth }, (_, i) => {
              const dStr = `${prefix}-${String(i + 1).padStart(2, '0')}`;
              const pList = D.paidSessions.filter((s) => s.date === dStr);
              return `
                <div class="min-h-[82px] rounded border ${dStr === D.TODAY ? 'border-light-primary bg-light-primary-container/20' : 'border-light-outline-variant'} p-1.5 flex flex-col gap-1">
                  <div class="font-label text-[11px] font-semibold">${i + 1}</div>
                  ${pList.map((s) => `
                    <button type="button" onclick="window.SCPaidServices.openSessionDrawer('${UI.esc(s.sessionId)}')"
                      class="w-full text-left truncate rounded bg-emerald-100 text-emerald-900 px-1 py-0.5 text-[10px]">
                      ${UI.esc(s.startTime)} ${UI.esc(s.memberName.split(' ')[0])}
                    </button>
                  `).join('')}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-2.5">
        <div class="flex items-center gap-3">
          ${viewSwitch}
          <input id="ps-tt-date" type="date" value="${UI.esc(activeDate)}" class="rounded border border-light-outline-variant px-2.5 py-1 text-body-sm" />
        </div>
        ${legend}
      </div>
      ${gridHtml}
    `;
  }

  /* =========================================================
   * 2. SERVICE CATALOGUE
   * ========================================================= */
  function renderCatalogue() {
    const D = window.SCData;
    const UI = window.SCUI;
    const columns = [
      { label: 'Service Name', render: (r) => `<div class="font-medium">${UI.esc(r.serviceName)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.description)}</div>` },
      { label: 'Category', render: (r) => `<span class="text-body-sm">${UI.esc(r.serviceCategory)}</span>${r.isClinical ? ' <span class="rounded bg-sky-50 border border-sky-200 text-sky-700 px-1.5 py-0 text-[10px]">Clinical</span>' : ''}` },
      { label: 'Assigned Specialist', key: 'assignedSpecialistName' },
      { label: 'Duration', render: (r) => `${r.sessionDuration} min` },
      { label: 'Pricing Type', key: 'pricingType' },
      { label: 'Service Price', render: (r) => `<strong class="tabular-nums">${D.formatCurrency(r.finalPayableAmount)}</strong>${r.pricingType === 'Package' ? `<div class="text-[10px] text-light-on-surface-variant">${r.packageSessions} sessions</div>` : ''}` },
      { label: 'Availability', key: 'availability' },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCPaidServices.openServiceModal('${UI.esc(r.serviceId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm">Edit</button>
            <button type="button" onclick="window.SCPaidServices.toggleServiceStatus('${UI.esc(r.serviceId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm">${r.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
          </div>
        `
      }
    ];

    return `
      <div class="flex items-center justify-between">
        <div class="text-body-sm text-light-on-surface-variant">Configure specialized paid services independent of regular membership plans. Plan inclusions only apply when explicitly configured.</div>
        ${UI.btnPrimary({ label: 'Add Specialized Service', icon: 'add', onclick: 'window.SCPaidServices.openServiceModal()' })}
      </div>
      ${UI.dataTable({ columns, rows: D.paidServicesCatalog })}
    `;
  }

  /* =========================================================
   * 8. PACKAGES MANAGEMENT
   * ========================================================= */
  function renderPackages() {
    const D = window.SCData;
    const UI = window.SCUI;
    const columns = [
      { label: 'Package ID', render: (r) => `<span class="font-mono text-mono-sm font-medium">${UI.esc(r.packageId)}</span>` },
      { label: 'Package & Service', render: (r) => `<div class="font-medium">${UI.esc(r.packageName)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.serviceName)}</div>` },
      { label: 'Citizen', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.memberName)}</button><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>` },
      { label: 'Sessions (Used / Rem / Total)', render: (r) => `<span class="tabular-nums"><strong>${r.remainingSessions}</strong> left (${r.usedSessions} used / ${r.totalSessions})</span>` },
      { label: 'Purchase / Expiry', render: (r) => `<div class="tabular-nums text-[12px]">${UI.esc(r.purchaseDate)} → ${UI.esc(r.expiryDate)}</div>` },
      { label: 'Net / Payment', render: (r) => `<div class="tabular-nums font-medium">${D.formatCurrency(r.netAmount)}</div>${UI.statusBadge(r.paymentStatus)}` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCPaidServices.openPurchasePackageModal('${UI.esc(r.packageId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary text-label-sm">Renew / Top-up</button>
          </div>
        `
      }
    ];
    return `
      <div class="flex items-center justify-between">
        <div class="text-body-sm text-light-on-surface-variant">Package sessions are deducted automatically <strong>only upon session completion</strong>, never solely at booking.</div>
        ${UI.btnPrimary({ label: 'Purchase Service Package', icon: 'add_card', onclick: 'window.SCPaidServices.openPurchasePackageModal()' })}
      </div>
      ${UI.dataTable({ columns, rows: D.servicePackages })}
    `;
  }

  /* =========================================================
   * 4. SPECIALISTS DIRECTORY
   * ========================================================= */
  function renderSpecialists() {
    const D = window.SCData;
    const UI = window.SCUI;
    const rows = D.specialistProfiles.map((sp) => {
      const contact = D.contacts.find((c) => c.contactId === sp.contactId);
      const assignedCount = D.paidSessions.filter((s) => s.specialistContactId === sp.contactId && s.sessionStatus !== 'Cancelled').length;
      return { ...sp, phone: contact?.mobile || '—', email: contact?.email || '—', assignedCount };
    });

    return UI.dataTable({
      showPagination: false,
      rows,
      columns: [
        { label: 'Specialist Name', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.name)}</button><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>` },
        { label: 'Designation', key: 'designation' },
        { label: 'Specialization', key: 'specialization' },
        { label: 'Contact Info', render: (r) => `<div class="tabular-nums">${UI.esc(r.phone)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.email)}</div>` },
        { label: 'Availability & Hours', render: (r) => `<div>${UI.esc(r.availability)}</div><div class="text-[11px] text-light-on-surface-variant tabular-nums">${UI.esc(r.workingHours)}</div>` },
        { label: 'Qualification', render: (r) => r.clinicalAuthorized ? UI.statusBadge('Confirmed').replace('Confirmed', 'Clinical Qualified') : UI.statusBadge('Scheduled').replace('Scheduled', 'Fitness / Non-Clinical') },
        { label: 'Assigned Sessions', render: (r) => `<strong class="tabular-nums">${r.assignedCount}</strong>` }
      ]
    });
  }

  /* =========================================================
   * 3. BOOK / RESCHEDULE PAID SESSION MODAL
   * ========================================================= */
  function openBookSessionModal(editSessionId = '', preDate = '', preTime = '', preSpecId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = editSessionId ? D.paidSessions.find((s) => s.sessionId === editSessionId) : null;
    const firstCitizen = D.members[0];
    const firstSrv = D.paidServicesCatalog.find((s) => s.status === 'Active') || D.paidServicesCatalog[0];

    const selContactId = existing?.contactId || firstCitizen.contactId;
    const selSrvId = existing?.serviceId || firstSrv.serviceId;
    const selSpecId = existing?.specialistContactId || preSpecId || firstSrv.assignedSpecialistContactId;

    UI.openModal({
      title: existing ? `Edit / Reschedule Session — ${existing.sessionId}` : 'Book Individual Paid Specialized Session',
      subtitle: 'Auto-retrieves Citizen Contact ID, enforces specialist qualifications & double-booking checks, and syncs with Billing.',
      size: 'xl',
      bodyHtml: `
        <form id="ps-book-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2 rounded bg-light-surface-container-low border border-light-outline-variant p-3">
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">Citizen Information (Centralized Contact Lookup)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${UI.selectInput({
                id: 'psb-citizen',
                label: 'Select Senior Citizen',
                value: selContactId,
                options: D.members.map((m) => ({ value: m.contactId, label: `${m.name} (${m.contactId} · ${m.memberType})` })),
                required: true
              })}
              <div id="psb-citizen-info" class="rounded bg-white border border-light-outline-variant p-2.5 text-body-sm"></div>
            </div>
          </div>

          ${UI.selectInput({
            id: 'psb-service',
            label: 'Paid Specialized Service',
            value: selSrvId,
            options: D.paidServicesCatalog.filter((s) => s.status === 'Active').map((s) => ({ value: s.serviceId, label: `${s.serviceName} (${D.formatCurrency(s.basePrice)})` })),
            required: true
          })}
          ${UI.selectInput({
            id: 'psb-specialist',
            label: 'Assigned Specialist / Instructor',
            value: selSpecId,
            options: D.specialistProfiles.map((sp) => ({ value: sp.contactId, label: `${sp.name} — ${sp.designation}${sp.clinicalAuthorized ? ' [Clinical]' : ''}` })),
            required: true
          })}
          ${UI.datePicker({ id: 'psb-date', label: 'Session Date', value: existing?.date || preDate || D.TODAY, required: true })}
          ${UI.formInput({ id: 'psb-start', label: 'Start Time Slot', type: 'time', value: existing?.startTime || preTime || '11:00', required: true })}
          ${UI.formInput({ id: 'psb-duration', label: 'Duration (minutes)', type: 'number', min: 15, step: 15, value: existing?.duration || firstSrv.sessionDuration, required: true })}
          ${UI.selectInput({ id: 'psb-paymode', label: 'Payment / Package Option', value: existing?.pricingMode || 'Single Session', options: ['Single Session', 'Package Deduction', ...(isAdminRole() ? ['Custom Price'] : [])] })}
          <div id="psb-pkg-wrap">${UI.selectInput({ id: 'psb-pkg', label: 'Active Package (if using package)', value: existing?.packageId || '', options: [{ value: '', label: 'Select active package' }] })}</div>
          ${UI.formInput({ id: 'psb-amount', label: 'Applicable Charge (INR)', type: 'number', min: 0, value: existing?.amount ?? firstSrv.basePrice, required: true })}
          ${UI.selectInput({ id: 'psb-status', label: 'Booking Status', value: existing ? 'Rescheduled' : 'Confirmed', options: SESSION_STATUSES })}
          ${UI.selectInput({ id: 'psb-paystatus', label: 'Initial Payment Status', value: existing?.paymentStatus || 'Pending', options: ['Pending', 'Paid'] })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'psb-reason', label: 'Reason for Session', value: existing?.reason || '', required: true, placeholder: 'e.g., Post-knee mobility strengthening' })}</div>
          ${UI.formInput({ id: 'psb-instr', label: 'Care / Session Instructions', value: existing?.instructions || '', placeholder: 'Precautions, aids, BP check...' })}
          ${UI.formInput({ id: 'psb-notes', label: 'Internal Notes', value: existing?.internalNotes || '' })}
        </form>
        <div id="psb-conflict-msg" class="hidden mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-body-sm text-light-error"></div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Update & Save Session' : 'Confirm Booking', icon: 'save', onclick: `window.SCPaidServices.saveBookedSession('${UI.esc(editSessionId)}')` })}
      `
    });

    setTimeout(() => {
      syncBookModalContext(editSessionId);
      ['psb-citizen', 'psb-service', 'psb-specialist', 'psb-date', 'psb-start', 'psb-duration', 'psb-paymode'].forEach((id) => {
        document.getElementById(id)?.addEventListener('change', () => syncBookModalContext(editSessionId));
      });
    }, 30);
  }

  function syncBookModalContext(editSessionId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const cid = document.getElementById('psb-citizen')?.value;
    const srvId = document.getElementById('psb-service')?.value;
    const specId = document.getElementById('psb-specialist')?.value;
    const date = document.getElementById('psb-date')?.value;
    const start = document.getElementById('psb-start')?.value;
    const dur = Number(document.getElementById('psb-duration')?.value || 45);
    const payMode = document.getElementById('psb-paymode')?.value;

    const m = D.getMemberByContactId(cid);
    const mem = getActiveMembership(cid);
    const srv = D.paidServicesCatalog.find((s) => s.serviceId === srvId);
    const included = isServiceIncludedInPlan(srv, mem);

    const infoBox = document.getElementById('psb-citizen-info');
    if (infoBox && m) {
      infoBox.innerHTML = `
        <div><strong>${UI.esc(m.name)}</strong> (<span class="font-mono text-light-primary">${UI.esc(m.contactId)}</span>) · ${UI.esc(m.mobile)}</div>
        <div class="text-[11px] text-light-on-surface-variant mt-0.5">Care Type: <strong>${UI.esc(m.memberType)}</strong> · Plan: <strong>${UI.esc(mem ? `${mem.planName} (${mem.membershipStatus})` : 'No active plan')}</strong></div>
        <div class="text-[11px] mt-0.5 ${included ? 'text-emerald-700 font-semibold' : 'text-amber-800'}">
          ${included ? 'Included in configured membership plan (₹0 extra).' : 'Not included in membership plan — billable paid service.'}
        </div>
      `;
    }

    const pkgSel = document.getElementById('psb-pkg');
    const matchingPkgs = D.servicePackages.filter((p) => p.contactId === cid && p.remainingSessions > 0 && p.status === 'Active');
    if (pkgSel) {
      const curVal = pkgSel.value;
      pkgSel.innerHTML = `<option value="">Select active package</option>` + matchingPkgs.map((p) =>
        `<option value="${UI.esc(p.packageId)}" ${curVal === p.packageId ? 'selected' : ''}>${UI.esc(p.packageName)} (${p.remainingSessions} left)</option>`
      ).join('');
    }

    const amtInput = document.getElementById('psb-amount');
    if (amtInput && !editSessionId && srv) {
      if (included) amtInput.value = 0;
      else if (payMode === 'Package Deduction') amtInput.value = Math.round(srv.basePrice * 0.85);
      else if (payMode === 'Single Session') amtInput.value = srv.basePrice;
    }

    const end = addMinutes(start, dur);
    const conflict = findSlotConflict(date, start, end, specId, cid, editSessionId);
    const sp = D.specialistProfiles.find((x) => x.contactId === specId);
    const qualWarn = srv?.isClinical && sp && !sp.clinicalAuthorized
      ? `Qualification restriction: ${sp.name} is not clinically qualified for "${srv.serviceName}". Select a clinical specialist.`
      : '';
    const msgEl = document.getElementById('psb-conflict-msg');
    if (msgEl) {
      const msg = qualWarn || conflict;
      msgEl.textContent = msg;
      msgEl.classList.toggle('hidden', !msg);
    }
  }

  function saveBookedSession(editSessionId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('psb-book-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('psb-citizen').value;
    const member = D.getMemberByContactId(contactId);
    const mem = getActiveMembership(contactId);
    const serviceId = document.getElementById('psb-service').value;
    const srv = D.paidServicesCatalog.find((s) => s.serviceId === serviceId);
    const specId = document.getElementById('psb-specialist').value;
    const sp = D.specialistProfiles.find((x) => x.contactId === specId);
    const date = document.getElementById('psb-date').value;
    const startTime = document.getElementById('psb-start').value;
    const duration = Math.max(15, Number(document.getElementById('psb-duration').value || 45));
    const endTime = addMinutes(startTime, duration);
    let pricingMode = document.getElementById('psb-paymode').value;
    const packageId = document.getElementById('psb-pkg').value;
    let amount = Math.max(0, Number(document.getElementById('psb-amount').value || 0));
    const sessionStatus = document.getElementById('psb-status').value;
    let paymentStatus = document.getElementById('psb-paystatus').value;

    if (srv?.isClinical && sp && !sp.clinicalAuthorized) {
      return UI.toast(`Clinical qualification required for ${srv.serviceName}. Choose a clinically qualified specialist.`, 'error');
    }

    const conflict = findSlotConflict(date, startTime, endTime, specId, contactId, editSessionId);
    if (conflict) {
      return UI.toast(conflict, 'error');
    }

    if (isServiceIncludedInPlan(srv, mem) && pricingMode === 'Single Session') {
      pricingMode = 'Membership Included';
      amount = 0;
      paymentStatus = 'Included in Plan';
    }
    if (pricingMode === 'Package Deduction') {
      if (!packageId) return UI.toast('Select an active service package or choose Single Session.', 'error');
      const pkg = D.servicePackages.find((p) => p.packageId === packageId);
      paymentStatus = pkg ? pkg.paymentStatus : 'Paid';
    }

    if (editSessionId) {
      const s = D.paidSessions.find((x) => x.sessionId === editSessionId);
      if (!s) return;
      Object.assign(s, {
        contactId, memberName: member.name, memberType: member.memberType, membershipId: mem?.membershipId || '',
        serviceId, serviceName: srv.serviceName, serviceCategory: srv.serviceCategory,
        specialistContactId: specId, specialistName: sp.name, location: srv.location,
        date, startTime, endTime, duration, pricingMode, packageId, amount, sessionStatus,
        reason: document.getElementById('psb-reason').value.trim(),
        instructions: document.getElementById('psb-instr').value.trim(),
        internalNotes: document.getElementById('psb-notes').value.trim()
      });
      // Update existing invoice instead of creating duplicate!
      if (s.invoiceNo && pricingMode !== 'Package Deduction') {
        const inv = D.invoices.find((i) => i.invoiceNo === s.invoiceNo);
        if (inv) {
          inv.amount = amount;
          inv.outstandingAmount = Math.max(0, amount - inv.paidAmount);
          inv.paymentStatus = inv.outstandingAmount === 0 ? 'Paid' : inv.paidAmount > 0 ? 'Partial' : 'Pending';
          inv.lineItems = [{ label: `${srv.serviceName} (${s.sessionId})`, category: inv.category, amount }];
        }
      }
      s.auditLog = s.auditLog || [];
      s.auditLog.unshift({ timestamp: `${D.TODAY} 15:55`, action: 'Session Updated / Rescheduled', actor: D.currentUser.fullName, details: `Moved to ${date} ${startTime}–${endTime} (${sp.name})` });
      UI.toast(`Updated ${s.sessionId} (existing billing record preserved)`);
    } else {
      const newId = 'SES-' + (501 + D.paidSessions.length);
      let invoiceNo = '';
      let paidAmount = 0;

      if (pricingMode === 'Package Deduction') {
        const pkg = D.servicePackages.find((p) => p.packageId === packageId);
        invoiceNo = pkg?.invoiceNo || '';
        paidAmount = paymentStatus === 'Paid' ? amount : 0;
      } else if (amount > 0) {
        invoiceNo = `INV-2026-${String(94 + D.invoices.length).padStart(3, '0')}`;
        paidAmount = paymentStatus === 'Paid' ? amount : 0;
        D.invoices.unshift({
          invoiceNo,
          contactId,
          memberName: member.name,
          invoiceDate: D.TODAY,
          dueDate: D.shiftDays(3),
          category: srv.isClinical ? 'Physiotherapy Charges' : 'Special Care Charges',
          amount,
          paidAmount,
          outstandingAmount: Math.max(0, amount - paidAmount),
          paymentStatus,
          paymentMethod: paymentStatus === 'Paid' ? 'UPI' : 'Pending',
          type: 'Service Charge',
          lineItems: [{ label: `${srv.serviceName} (${newId})`, category: srv.isClinical ? 'Physiotherapy Charges' : 'Special Care Charges', amount }]
        });
        if (paidAmount > 0) {
          D.paymentTransactions.unshift({
            txId: 'TXN-' + (901 + D.paymentTransactions.length),
            invoiceNo,
            contactId,
            memberName: member.name,
            date: D.TODAY,
            time: '15:55',
            amount: paidAmount,
            type: 'Payment',
            status: 'Success',
            method: 'UPI',
            serviceCategory: 'Paid Specialized Services'
          });
        }
      }

      D.paidSessions.unshift({
        sessionId: newId,
        contactId,
        memberName: member.name,
        memberType: member.memberType,
        membershipId: mem?.membershipId || '',
        serviceId,
        serviceName: srv.serviceName,
        serviceCategory: srv.serviceCategory,
        specialistContactId: specId,
        specialistName: sp.name,
        location: srv.location,
        date,
        startTime,
        endTime,
        duration,
        pricingMode,
        packageId,
        amount,
        paidAmount,
        refundedAmount: 0,
        paymentStatus,
        sessionStatus,
        invoiceNo,
        reason: document.getElementById('psb-reason').value.trim(),
        instructions: document.getElementById('psb-instr').value.trim(),
        internalNotes: document.getElementById('psb-notes').value.trim(),
        clinicalNotes: '',
        recommendations: '',
        nextSessionDate: '',
        attendanceMarked: false,
        auditLog: [{ timestamp: `${D.TODAY} 15:55`, action: 'Session Booked', actor: D.currentUser.fullName, details: `${srv.serviceName} booked with ${sp.name}${invoiceNo ? ` (${invoiceNo})` : ''}` }]
      });
      UI.toast(`Booked ${newId} for ${member.name}${invoiceNo ? ` · Linked ${invoiceNo}` : ''}`);
    }

    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * SESSION WORKFLOWS: ATTENDANCE, COMPLETION (PACKAGE DEDUCT), CANCEL/REFUND, DRAWER
   * ========================================================= */
  function markSessionAttendance(sessionId) {
    const D = window.SCData;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s) return;
    s.attendanceMarked = true;
    if (['Booked', 'Confirmed', 'Rescheduled'].includes(s.sessionStatus)) s.sessionStatus = 'In Progress';
    s.auditLog = s.auditLog || [];
    s.auditLog.unshift({ timestamp: `${D.TODAY} 15:56`, action: 'Attendance Marked', actor: D.currentUser.fullName, details: 'Citizen arrived and session started' });
    window.SCUI.toast(`Attendance marked for ${s.sessionId} (${s.memberName})`);
    window.SCApp.refresh();
  }

  function markSessionCompleted(sessionId) {
    const D = window.SCData;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s) return;
    if (s.sessionStatus === 'Completed') return window.SCUI.toast('Session already completed', 'info');

    s.sessionStatus = 'Completed';
    s.attendanceMarked = true;

    let pkgMsg = '';
    if (s.pricingMode === 'Package Deduction' && s.packageId) {
      const pkg = D.servicePackages.find((p) => p.packageId === s.packageId);
      if (pkg && pkg.remainingSessions > 0) {
        pkg.usedSessions += 1;
        pkg.remainingSessions = Math.max(0, pkg.totalSessions - pkg.usedSessions);
        if (pkg.remainingSessions === 0) pkg.status = 'Exhausted';
        pkgMsg = ` · Deducted 1 session from ${pkg.packageId} (${pkg.remainingSessions} remaining)`;
      }
    }

    s.auditLog = s.auditLog || [];
    s.auditLog.unshift({ timestamp: `${D.TODAY} 15:57`, action: 'Session Completed', actor: D.currentUser.fullName, details: `Marked completed${pkgMsg}` });
    window.SCUI.toast(`Completed ${s.sessionId}${pkgMsg}`);
    window.SCApp.refresh();
  }

  function openCancelSessionModal(sessionId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s) return;
    UI.openModal({
      title: `Cancel Paid Session — ${s.sessionId}`,
      subtitle: `${s.memberName} · ${s.serviceName} (${s.date} ${s.startTime})`,
      bodyHtml: `
        <form id="ps-cancel-form" class="flex flex-col gap-gutter-md">
          ${UI.textArea({ id: 'psc-reason', label: 'Cancellation Reason', required: true, rows: 2, placeholder: 'Citizen unwell / family rescheduled...' })}
          ${s.paidAmount > 0 ? UI.formInput({ id: 'psc-refund', label: `Refund Amount (Paid: ${D.formatCurrency(s.paidAmount)})`, type: 'number', min: 0, max: s.paidAmount, value: s.paidAmount }) : ''}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Back', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Cancellation', icon: 'cancel', onclick: `window.SCPaidServices.confirmCancelSession('${UI.esc(s.sessionId)}')` })}
      `
    });
  }

  function confirmCancelSession(sessionId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    const form = document.getElementById('ps-cancel-form');
    if (!s || !form.reportValidity()) return;

    const reason = document.getElementById('psc-reason').value.trim();
    const refundAmt = Number(document.getElementById('psc-refund')?.value || 0);
    s.sessionStatus = 'Cancelled';
    if (refundAmt > 0 && s.invoiceNo) {
      s.refundedAmount = refundAmt;
      s.paidAmount = Math.max(0, s.paidAmount - refundAmt);
      s.paymentStatus = 'Refunded';
      const inv = D.invoices.find((i) => i.invoiceNo === s.invoiceNo);
      if (inv) {
        inv.paidAmount = Math.max(0, inv.paidAmount - refundAmt);
        inv.outstandingAmount = 0;
        inv.paymentStatus = 'Refunded';
      }
      D.paymentTransactions.unshift({
        txId: 'TXN-' + (901 + D.paymentTransactions.length),
        invoiceNo: s.invoiceNo,
        contactId: s.contactId,
        memberName: s.memberName,
        date: D.TODAY,
        time: '15:58',
        amount: refundAmt,
        type: 'Refund',
        status: 'Refunded',
        method: 'UPI',
        serviceCategory: 'Paid Specialized Services'
      });
    }
    s.auditLog = s.auditLog || [];
    s.auditLog.unshift({ timestamp: `${D.TODAY} 15:58`, action: 'Session Cancelled', actor: D.currentUser.fullName, details: `Reason: ${reason}${refundAmt > 0 ? ` · Refund ${D.formatCurrency(refundAmt)}` : ''}` });
    UI.closeModal();
    UI.toast(`Cancelled ${s.sessionId}${refundAmt > 0 ? ` · Refunded ${D.formatCurrency(refundAmt)}` : ''}`);
    window.SCApp.refresh();
  }

  function viewSessionPayment(sessionId) {
    const D = window.SCData;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s || !s.invoiceNo) return window.SCUI.toast('No separate invoice linked (included in membership).', 'info');
    const inv = D.invoices.find((i) => i.invoiceNo === s.invoiceNo);
    if (inv && inv.outstandingAmount > 0) return window.SCSales.openRecordPaymentModal(inv.invoiceNo);
    if (inv) return window.SCSales.openReceiptModal(inv.invoiceNo);
  }

  /* 7. SESSION HISTORY & CLINICAL RECORDS DRAWER */
  function openSessionDrawer(sessionId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s) return;
    const prevSessions = D.paidSessions.filter((x) => x.contactId === s.contactId && x.sessionId !== s.sessionId);
    const canViewClinical = isClinicalAuthorizedRole();

    UI.openDrawer({
      title: `Session ${s.sessionId} — ${s.serviceName}`,
      subtitle: `${s.memberName} (${s.contactId}) · ${s.date} ${s.startTime}–${s.endTime} · Specialist: ${s.specialistName}`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Session Status</span>${UI.statusBadge(s.sessionStatus)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Payment</span>${UI.statusBadge(s.paymentStatus)} <span class="text-[11px]">${s.invoiceNo || ''}</span></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Duration &amp; Venue</span><strong>${s.duration} min</strong> · ${UI.esc(s.location)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Charge</span><strong>${D.formatCurrency(s.amount)}</strong> (${UI.esc(s.pricingMode)})</div>
          </div>

          <div class="rounded border border-light-outline-variant p-3">
            <div class="text-label-sm uppercase text-light-on-surface-variant mb-1">Reason &amp; Care Instructions</div>
            <div><strong>Reason:</strong> ${UI.esc(s.reason || '—')}</div>
            <div class="mt-1"><strong>Instructions:</strong> ${UI.esc(s.instructions || '—')}</div>
            <div class="mt-1 text-light-on-surface-variant"><strong>Internal Notes:</strong> ${UI.esc(s.internalNotes || '—')}</div>
          </div>

          <div class="rounded border border-light-outline-variant p-3">
            <div class="flex items-center justify-between mb-2">
              <div class="font-title text-title-md">Clinical Treatment Notes &amp; Recommendations</div>
              <span class="rounded bg-light-surface-container px-2 py-0.5 text-[11px]">Role: ${UI.esc(state.role)}</span>
            </div>
            ${canViewClinical ? `
              <form id="ps-clinical-form" class="flex flex-col gap-2">
                ${UI.textArea({ id: 'ps-clin-notes', label: 'Treatment Notes & Progress Observations', value: s.clinicalNotes, rows: 2 })}
                ${UI.formInput({ id: 'ps-clin-rec', label: 'Recommendations', value: s.recommendations })}
                ${UI.datePicker({ id: 'ps-clin-next', label: 'Next Scheduled Session Date', value: s.nextSessionDate })}
                <div class="flex justify-end mt-1">${UI.btnPrimary({ label: 'Save Clinical Notes', icon: 'save', onclick: `window.SCPaidServices.saveClinicalNotes('${UI.esc(s.sessionId)}')` })}</div>
              </form>
            ` : `
              <div class="rounded bg-amber-50 border border-amber-200 p-3 text-amber-900">
                Sensitive clinical treatment notes &amp; rehabilitation observations are restricted to Clinical Specialists and Owner/Admin roles.
              </div>
            `}
          </div>

          <div>
            <h4 class="font-title text-title-md mb-2">Previous Sessions for ${UI.esc(s.memberName)} (${prevSessions.length})</h4>
            ${prevSessions.length ? UI.dataTable({
              showPagination: false,
              rows: prevSessions,
              columns: [
                { label: 'ID', key: 'sessionId' },
                { label: 'Service', key: 'serviceName' },
                { label: 'Specialist', key: 'specialistName' },
                { label: 'Date', key: 'date' },
                { label: 'Status', render: (r) => UI.statusBadge(r.sessionStatus) }
              ]
            }) : `<div class="rounded border border-dashed border-light-outline-variant p-3 text-light-on-surface-variant">First specialized session for this citizen.</div>`}
          </div>

          <div>
            <h4 class="font-title text-title-md mb-2">Session Audit Log</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
              ${(s.auditLog || []).map((a) => `
                <div class="p-2.5 flex justify-between gap-2">
                  <div><strong>${UI.esc(a.action)}</strong> — ${UI.esc(a.details)} <span class="text-light-on-surface-variant">(${UI.esc(a.actor)})</span></div>
                  <span class="font-mono text-[11px] text-light-on-surface-variant shrink-0">${UI.esc(a.timestamp)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        ${s.invoiceNo ? UI.btnSecondary({ label: 'View Payment / Receipt', icon: 'receipt_long', onclick: `window.SCUI.closeDrawer(); window.SCPaidServices.viewSessionPayment('${UI.esc(s.sessionId)}')` }) : ''}
        ${UI.btnPrimary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
  }

  function saveClinicalNotes(sessionId) {
    const D = window.SCData;
    const s = D.paidSessions.find((x) => x.sessionId === sessionId);
    if (!s || !isClinicalAuthorizedRole()) return;
    s.clinicalNotes = document.getElementById('ps-clin-notes').value.trim();
    s.recommendations = document.getElementById('ps-clin-rec').value.trim();
    s.nextSessionDate = document.getElementById('ps-clin-next').value;
    s.auditLog = s.auditLog || [];
    s.auditLog.unshift({ timestamp: `${D.TODAY} 15:59`, action: 'Clinical Notes Updated', actor: state.role, details: 'Recorded progress observations & recommendations' });
    window.SCUI.toast('Clinical treatment notes saved');
    openSessionDrawer(sessionId);
  }

  /* =========================================================
   * SERVICE CATALOGUE & PACKAGE MODALS
   * ========================================================= */
  function openServiceModal(serviceId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const ex = serviceId ? D.paidServicesCatalog.find((s) => s.serviceId === serviceId) : null;

    UI.openModal({
      title: ex ? `Edit Specialized Service — ${ex.serviceName}` : 'Add Paid Specialized Service',
      subtitle: 'Configure Per Session, Hourly, Package, or Custom pricing, tax, duration, and membership plan inclusions.',
      size: 'xl',
      bodyHtml: `
        <form id="ps-srv-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.formInput({ id: 'pss-name', label: 'Service Name', value: ex?.serviceName || '', required: true })}</div>
          ${UI.selectInput({ id: 'pss-cat', label: 'Service Category', value: ex?.serviceCategory || SERVICE_CATEGORIES[0], options: SERVICE_CATEGORIES })}
          ${UI.selectInput({ id: 'pss-spec', label: 'Assigned Specialist / Instructor', value: ex?.assignedSpecialistContactId || D.specialistProfiles[0].contactId, options: D.specialistProfiles.map((sp) => ({ value: sp.contactId, label: `${sp.name} (${sp.designation})` })) })}
          ${UI.formInput({ id: 'pss-dur', label: 'Session Duration (minutes)', type: 'number', min: 15, value: ex?.sessionDuration || 45, required: true })}
          ${UI.selectInput({ id: 'pss-ptype', label: 'Pricing Type', value: ex?.pricingType || 'Per Session', options: PRICING_TYPES })}
          ${UI.formInput({ id: 'pss-price', label: 'Standard Session Price (INR)', type: 'number', min: 0, value: ex?.basePrice ?? 1200, required: true })}
          ${UI.formInput({ id: 'pss-pkgn', label: 'Sessions in Package', type: 'number', min: 1, value: ex?.packageSessions || 1 })}
          ${UI.formInput({ id: 'pss-disc', label: 'Package Discount (INR)', type: 'number', min: 0, value: ex?.packageDiscount || 0 })}
          ${UI.formInput({ id: 'pss-tax', label: 'Tax %', type: 'number', min: 0, max: 28, value: ex?.taxPercent || 0 })}
          ${UI.formInput({ id: 'pss-avail', label: 'Availability', value: ex?.availability || 'Mon–Sat (09:00–17:00)', required: true })}
          ${UI.formInput({ id: 'pss-loc', label: 'Location', value: ex?.location || 'Physiotherapy Wing', required: true })}
          <div class="sm:col-span-2">
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Included in Membership Plans (Optional — checked plans waive extra charge)</label>
            <div class="flex flex-wrap gap-2 rounded border border-light-outline-variant p-2">
              ${D.plans.filter((p) => p.status === 'Active').map((p) => `
                <label class="inline-flex items-center gap-1.5 text-body-sm cursor-pointer">
                  <input type="checkbox" name="pss-plans" value="${UI.esc(p.planId)}" ${(ex?.includedInPlanIds || []).includes(p.planId) ? 'checked' : ''} class="rounded border-light-outline text-light-primary" />
                  <span>${UI.esc(p.planName)}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'pss-desc', label: 'Description', value: ex?.description || '', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: ex ? 'Update Service' : 'Save Service', icon: 'save', onclick: `window.SCPaidServices.saveService('${UI.esc(serviceId)}')` })}
      `
    });
  }

  function saveService(serviceId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('ps-srv-form');
    if (!form.reportValidity()) return;

    const specId = document.getElementById('pss-spec').value;
    const sp = D.specialistProfiles.find((x) => x.contactId === specId);
    const pricingType = document.getElementById('pss-ptype').value;
    const basePrice = Number(document.getElementById('pss-price').value || 0);
    const pkgSessions = Math.max(1, Number(document.getElementById('pss-pkgn').value || 1));
    const pkgDiscount = Number(document.getElementById('pss-disc').value || 0);
    const taxPercent = Number(document.getElementById('pss-tax').value || 0);
    const subTotal = pricingType === 'Package' ? Math.max(0, basePrice * pkgSessions - pkgDiscount) : basePrice;
    const finalPayableAmount = Math.round(subTotal * (1 + taxPercent / 100));
    const includedInPlanIds = Array.from(document.querySelectorAll('input[name="pss-plans"]:checked')).map((el) => el.value);
    const cat = document.getElementById('pss-cat').value;

    const payload = {
      serviceName: document.getElementById('pss-name').value.trim(),
      serviceCategory: cat,
      description: document.getElementById('pss-desc').value.trim(),
      assignedSpecialistContactId: specId,
      assignedSpecialistName: sp ? sp.name : 'Rohan Joshi',
      isClinical: !['One-on-One Personal Training', 'Personalized Exercise Programs'].includes(cat),
      sessionDuration: Math.max(15, Number(document.getElementById('pss-dur').value || 45)),
      pricingType,
      basePrice,
      packageSessions: pkgSessions,
      packageDiscount: pkgDiscount,
      taxPercent,
      finalPayableAmount,
      availability: document.getElementById('pss-avail').value.trim(),
      location: document.getElementById('pss-loc').value.trim(),
      includedInPlanIds
    };

    if (serviceId) {
      const s = D.paidServicesCatalog.find((x) => x.serviceId === serviceId);
      if (s) Object.assign(s, payload);
      UI.toast(`Updated ${payload.serviceName}`);
    } else {
      D.paidServicesCatalog.unshift({
        serviceId: 'SRV-' + String(D.paidServicesCatalog.length + 1).padStart(2, '0'),
        status: 'Active',
        ...payload
      });
      UI.toast(`Added ${payload.serviceName}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  function toggleServiceStatus(serviceId) {
    const s = window.SCData.paidServicesCatalog.find((x) => x.serviceId === serviceId);
    if (!s) return;
    s.status = s.status === 'Active' ? 'Inactive' : 'Active';
    window.SCUI.toast(`${s.serviceName} marked ${s.status}`);
    window.SCApp.refresh();
  }

  function openPurchasePackageModal(renewPkgId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const exPkg = renewPkgId ? D.servicePackages.find((p) => p.packageId === renewPkgId) : null;
    UI.openModal({
      title: exPkg ? `Renew / Top-up Package — ${exPkg.packageName}` : 'Purchase / Assign Service Package',
      subtitle: 'Generates Billing invoice & links remaining sessions to Citizen Contact ID.',
      bodyHtml: `
        <form id="ps-pkg-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'pk-citizen', label: 'Senior Citizen', value: exPkg?.contactId || D.members[0].contactId, options: D.members.map((m) => ({ value: m.contactId, label: `${m.name} (${m.contactId})` })), required: true })}</div>
          <div class="sm:col-span-2">${UI.selectInput({ id: 'pk-srv', label: 'Specialized Service', value: exPkg?.serviceId || 'SRV-01', options: D.paidServicesCatalog.filter((s) => s.status === 'Active').map((s) => ({ value: s.serviceId, label: `${s.serviceName} (${D.formatCurrency(s.basePrice)}/session)` })), required: true })}</div>
          ${UI.formInput({ id: 'pk-name', label: 'Package Title', value: exPkg?.packageName || 'Physiotherapy – 5 Sessions', required: true })}
          ${UI.formInput({ id: 'pk-sessions', label: 'Total Sessions', type: 'number', min: 1, value: exPkg?.totalSessions || 5, required: true })}
          ${UI.formInput({ id: 'pk-net', label: 'Net Payable Amount (INR)', type: 'number', min: 1, value: exPkg?.netAmount || 5000, required: true })}
          ${UI.selectInput({ id: 'pk-paystatus', label: 'Payment Status', options: ['Paid', 'Pending'] })}
          ${UI.datePicker({ id: 'pk-expiry', label: 'Package Expiry Date', value: D.shiftDays(60), required: true })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: exPkg ? 'Add Renewal Sessions' : 'Assign Package & Bill', icon: 'check_circle', onclick: `window.SCPaidServices.savePurchasedPackage('${UI.esc(renewPkgId)}')` })}
      `
    });
  }

  function savePurchasedPackage(renewPkgId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('ps-pkg-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('pk-citizen').value;
    const m = D.getMemberByContactId(contactId);
    const mem = getActiveMembership(contactId);
    const serviceId = document.getElementById('pk-srv').value;
    const srv = D.paidServicesCatalog.find((s) => s.serviceId === serviceId);
    const packageName = document.getElementById('pk-name').value.trim();
    const sessions = Math.max(1, Number(document.getElementById('pk-sessions').value || 5));
    const netAmount = Math.max(1, Number(document.getElementById('pk-net').value || 5000));
    const payStatus = document.getElementById('pk-paystatus').value;
    const expiryDate = document.getElementById('pk-expiry').value;

    const invNo = `INV-2026-${String(94 + D.invoices.length).padStart(3, '0')}`;
    const paidAmount = payStatus === 'Paid' ? netAmount : 0;
    D.invoices.unshift({
      invoiceNo: invNo, contactId, memberName: m.name, invoiceDate: D.TODAY, dueDate: D.shiftDays(5),
      category: srv?.isClinical ? 'Physiotherapy Charges' : 'Special Care Charges',
      amount: netAmount, paidAmount, outstandingAmount: netAmount - paidAmount, paymentStatus: payStatus,
      paymentMethod: payStatus === 'Paid' ? 'UPI' : 'Pending', type: 'Service Package',
      lineItems: [{ label: `${packageName} (${sessions} sessions)`, category: 'Physiotherapy Charges', amount: netAmount }]
    });
    if (paidAmount > 0) {
      D.paymentTransactions.unshift({
        txId: 'TXN-' + (901 + D.paymentTransactions.length),
        invoiceNo: invNo, contactId, memberName: m.name, date: D.TODAY, time: '15:58',
        amount: paidAmount, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Paid Specialized Services'
      });
    }

    if (renewPkgId) {
      const p = D.servicePackages.find((x) => x.packageId === renewPkgId);
      if (p) {
        p.totalSessions += sessions;
        p.remainingSessions += sessions;
        p.expiryDate = expiryDate;
        p.status = 'Active';
        p.paymentStatus = payStatus;
      }
      UI.toast(`Added ${sessions} renewal sessions to ${renewPkgId} (${invNo})`);
    } else {
      const pkgId = 'PKG-' + (301 + D.servicePackages.length);
      D.servicePackages.unshift({
        packageId: pkgId, packageName, serviceId, serviceName: srv.serviceName,
        contactId, memberName: m.name, membershipId: mem?.membershipId || '',
        totalSessions: sessions, usedSessions: 0, remainingSessions: sessions,
        purchaseDate: D.TODAY, expiryDate, price: netAmount, discount: 0, taxAmount: 0,
        netAmount, paidAmount, paymentStatus: payStatus, invoiceNo: invNo, status: 'Active'
      });
      UI.toast(`Assigned ${pkgId} (${sessions} sessions) · Linked ${invNo}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  function exportReportCsv() {
    const D = window.SCData;
    const header = ['Session ID', 'Citizen', 'Contact ID', 'Service', 'Category', 'Specialist', 'Date', 'Start', 'End', 'Duration', 'Amount', 'Payment Status', 'Session Status'];
    const lines = [header.join(',')];
    D.paidSessions.forEach((s) => {
      lines.push([s.sessionId, s.memberName, s.contactId, s.serviceName, s.serviceCategory, s.specialistName, s.date, s.startTime, s.endTime, s.duration, s.amount, s.paymentStatus, s.sessionStatus].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ping-paid-services-${D.TODAY}.csv`;
    a.click();
    window.SCUI.toast('Exported Paid Specialized Services CSV report');
  }

  function bindEvents() {
    const bind = (id, key, refocus = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(refocus ? 'input' : 'change', (e) => {
        state[key] = e.target.value;
        window.SCApp.refresh(refocus ? { focusId: id } : {});
      });
    };
    bind('ps-search-input', 'search', true);
    bind('ps-cat-filter', 'catFilter');
    bind('ps-spec-filter', 'specFilter');
    bind('ps-status-filter', 'statusFilter');
    bind('ps-pay-filter', 'payFilter');
    bind('ps-tt-date', 'ttDate');
  }

  return {
    render,
    bindEvents,
    setSubTab: (t) => { state.subTab = t; window.SCApp.refresh(); },
    setRole: (r) => { state.role = r; window.SCApp.refresh(); },
    setDashPreset: (p) => { state.dashPreset = p; window.SCApp.refresh(); },
    setTtView: (v) => { state.ttView = v; window.SCApp.refresh(); },
    openBookSessionModal,
    saveBookedSession,
    markSessionAttendance,
    markSessionCompleted,
    openCancelSessionModal,
    confirmCancelSession,
    viewSessionPayment,
    openSessionDrawer,
    saveClinicalNotes,
    openServiceModal,
    saveService,
    toggleServiceStatus,
    openPurchasePackageModal,
    savePurchasedPackage,
    exportReportCsv,
    syncTodayRollover: (prev, next) => { if (!state.ttDate || state.ttDate === prev) state.ttDate = next; }
  };
})();
