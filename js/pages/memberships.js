/**
 * MEMBERSHIP MANAGEMENT MODULE — Ping Senior Care
 * Covers:
 * 1. Two main sections: Membership Plans & Active Memberships
 * 2. Plans CRUD, 7 duration categories, pricing breakdown, custom services add/remove, duplicate, delete
 * 3. Active Memberships table (12 columns), 6 statuses, multi-filters, sorting, pagination
 * 4. Assign Membership (Contact deduplication, auto dates, billing & transaction sync)
 * 5. 5-Tab Membership Details Drawer (Overview, Plan & Services, Payment History, Renewal History, Activity Log)
 * 6. Renewals (configurable rules, preserves history), Upgrade/Downgrade (prorated side-by-side)
 * 7. Suspension (extend-validity policy) & Cancellation (refunds, role-based access, confirm dialogs)
 * 8. Alerts (7/15/30 days, expired, pending/overdue) + WhatsApp/SMS/Email notification modal
 * 9. 8 KPI Cards + 5 Interactive Charts
 */
window.SCMemberships = (function () {
  const STANDARD_SERVICES = [
    'Day Care Access',
    'Residential Accommodation',
    'Meals and Refreshments',
    'Yoga and Meditation',
    'Recreational Activities',
    'Health Monitoring',
    'Physiotherapy',
    'Personal Care Assistance',
    'Transportation'
  ];

  const state = {
    mainSection: 'memberships', // 'plans' | 'memberships'
    showAnalytics: true,
    role: 'Owner / Admin', // 'Owner / Admin' | 'Care Coordinator (Restricted)'
    expiringThresholdDays: 15, // 7 | 15 | 30
    datePreset: 'All', // All | This Month | This Quarter | This Year
    // Plans filters & pagination
    planSearch: '',
    planTypeFilter: '',
    planDurationFilter: '',
    planStatusFilter: '',
    planSort: 'createdDesc',
    planView: 'table', // table | cards
    planPage: 1,
    planPageSize: 6,
    tempCustomServices: [],
    // Memberships filters & pagination
    memSearch: '',
    memPlanFilter: '',
    memTypeFilter: '',
    memStatusFilter: '',
    memPayFilter: '',
    memStartFilter: '',
    memEndFilter: '',
    memExpiringFilter: '',
    memSort: 'startDesc',
    memPage: 1,
    memPageSize: 8,
    // Details drawer
    drawerMemId: '',
    drawerTab: 'Overview',
    // Alerts panel
    showAlertsPanel: false
  };

  /* Helper: Date math & status synchronization */
  function addDays(dateStr, days) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return dateStr;
    d.setDate(d.getDate() + Number(days || 0) - 1);
    return d.toISOString().slice(0, 10);
  }

  function daysBetween(fromStr, toStr) {
    const a = new Date(fromStr + 'T00:00:00');
    const b = new Date(toStr + 'T00:00:00');
    return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
  }

  function computeEffectiveStatus(m) {
    if (m.membershipStatus === 'Cancelled' || m.membershipStatus === 'Suspended') {
      return m.membershipStatus;
    }
    const today = window.SCData.TODAY;
    if (m.startDate > today) return 'Upcoming';
    if (m.endDate < today) return 'Expired';
    const daysLeft = daysBetween(today, m.endDate);
    if (daysLeft <= state.expiringThresholdDays) return 'Expiring Soon';
    return 'Active';
  }

  function syncAllMembershipStatuses() {
    window.SCData.memberships.forEach((m) => {
      m.membershipStatus = computeEffectiveStatus(m);
    });
  }

  function isAdminRole() {
    return state.role === 'Owner / Admin';
  }

  function formatDateRangePreset(dateStr) {
    if (!dateStr) return false;
    const D = window.SCData;
    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    if (state.datePreset === 'This Month') {
      const start = `${yr}-${String(mo).padStart(2, '0')}-01`;
      return dateStr >= start && dateStr <= today;
    }
    if (state.datePreset === 'This Quarter') {
      const qStartMonth = Math.floor((mo - 1) / 3) * 3;
      const start = D.formatYMD(new Date(yr, qStartMonth, 1));
      return dateStr >= start && dateStr <= today;
    }
    if (state.datePreset === 'This Year') return dateStr >= `${yr}-01-01` && dateStr <= today;
    return true;
  }

  /* =========================================================
   * MAIN WORKSPACE RENDERER
   * ========================================================= */
  function render(initialSection = '') {
    if (initialSection) state.mainSection = initialSection;
    syncAllMembershipStatuses();

    const D = window.SCData;
    const UI = window.SCUI;

    const alerts = buildMembershipAlerts();

    return `
      ${UI.pageHeader({
      title: 'Membership Management',
      description: 'Configure senior care plans, assign memberships, manage renewals, upgrades, suspensions & revenue.',
      actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Access Role" onchange="window.SCMemberships.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-6 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Owner / Admin" ${state.role === 'Owner / Admin' ? 'selected' : ''}>Role: Owner / Admin</option>
              <option value="Care Coordinator (Restricted)" ${state.role === 'Care Coordinator (Restricted)' ? 'selected' : ''}>Role: Coordinator (Restricted)</option>
            </select>
          </div>
          ${UI.btnSecondary({
        label: `Alerts (${alerts.length})`,
        icon: 'notifications_active',
        onclick: 'window.SCMemberships.toggleAlertsPanel()'
      })}
          ${state.mainSection === 'plans'
          ? UI.btnPrimary({ label: 'Create Plan', icon: 'add', onclick: 'window.SCMemberships.openPlanModal()' })
          : UI.btnPrimary({ label: 'Assign Membership', icon: 'card_membership', onclick: 'window.SCMemberships.openAssignModal()' })
        }
        `
    })}

      <!-- Main Section Tabs (Plans | Active Memberships) -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-1">
        <div class="flex items-center gap-2">
          <button type="button" onclick="window.SCMemberships.setSection('plans')"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-lg transition-colors ${state.mainSection === 'plans' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">
            <span class="material-symbols-outlined text-[17px]">inventory_2</span>
            <span>Membership Plans</span>
            <span class="rounded-full px-1.5 py-0.5 text-[11px] bg-light-surface-container-lowest border border-light-outline-variant tabular-nums">${D.plans.length}</span>
          </button>
          <button type="button" onclick="window.SCMemberships.setSection('memberships')"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-lg transition-colors ${state.mainSection === 'memberships' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">
            <span class="material-symbols-outlined text-[17px]">card_membership</span>
            <span>Active Memberships</span>
            <span class="rounded-full px-1.5 py-0.5 text-[11px] bg-light-surface-container-lowest border border-light-outline-variant tabular-nums">${D.memberships.length}</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1 text-label-sm">
            <span class="text-light-on-surface-variant">Expiring window:</span>
            <select aria-label="Expiring threshold days" onchange="window.SCMemberships.setExpiringThreshold(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm font-semibold text-light-primary focus:ring-0 cursor-pointer">
              <option value="7" ${state.expiringThresholdDays === 7 ? 'selected' : ''}>7 days</option>
              <option value="15" ${state.expiringThresholdDays === 15 ? 'selected' : ''}>15 days</option>
              <option value="30" ${state.expiringThresholdDays === 30 ? 'selected' : ''}>30 days</option>
            </select>
          </div>
          <button type="button" onclick="window.SCMemberships.toggleAnalytics()"
            class="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface">
            <span class="material-symbols-outlined text-[15px]">${state.showAnalytics ? 'visibility_off' : 'analytics'}</span>
            <span>${state.showAnalytics ? 'Hide KPIs & Charts' : 'Show KPIs & Charts'}</span>
          </button>
        </div>
      </div>

      ${state.showAlertsPanel ? renderAlertsPanel(alerts) : ''}
      ${state.showAnalytics ? renderDashboardAnalytics() : ''}
      ${state.mainSection === 'plans' ? renderPlansSection() : renderMembershipsSection()}
    `;
  }

  /* =========================================================
   * SECTION 10: MEMBERSHIP DASHBOARD KPIs & 5 CHARTS
   * ========================================================= */
  function renderDashboardAnalytics() {
    const D = window.SCData;
    const UI = window.SCUI;
    const C = window.SCCharts;

    const scopedMems = D.memberships.filter((m) => formatDateRangePreset(m.startDate));
    const totalMems = scopedMems.length;
    const activeCount = scopedMems.filter((m) => m.membershipStatus === 'Active').length;
    const upcomingCount = scopedMems.filter((m) => m.membershipStatus === 'Upcoming').length;
    const expiringCount = scopedMems.filter((m) => m.membershipStatus === 'Expiring Soon').length;
    const expiredCount = scopedMems.filter((m) => m.membershipStatus === 'Expired').length;
    const suspendedCount = scopedMems.filter((m) => m.membershipStatus === 'Suspended').length;
    const cancelledCount = scopedMems.filter((m) => m.membershipStatus === 'Cancelled').length;

    const renewalsCount = D.memberships.reduce((sum, m) => sum + (m.renewalHistory || []).filter((r) => formatDateRangePreset(r.renewalDate)).length, 0);
    const membershipRev = D.paymentTransactions
      .filter((t) => t.type === 'Payment' && t.status === 'Success' && ['Day Care Membership', 'Residential Accommodation'].includes(t.serviceCategory) && formatDateRangePreset(t.date))
      .reduce((s, t) => s + t.amount, 0);

    // Chart A: Status Distribution Donut
    const statusSegs = [
      { label: 'Active', value: activeCount, color: '#10B981' },
      { label: 'Expiring Soon', value: expiringCount, color: '#F59E0B' },
      { label: 'Upcoming', value: upcomingCount, color: '#0EA5E9' },
      { label: 'Expired', value: expiredCount, color: '#EF4444' },
      { label: 'Suspended', value: suspendedCount, color: '#6366F1' },
      { label: 'Cancelled', value: cancelledCount, color: '#6B7280' }
    ];

    // Chart B: Plan Popularity Bar
    const activePlans = D.plans.filter((p) => D.memberships.some((m) => m.planId === p.planId));
    const planLabels = activePlans.map((p) => p.planName.replace('Monthly ', '').replace('Residential ', 'Res. '));
    const planCounts = activePlans.map((p) => D.memberships.filter((m) => m.planId === p.planId && !['Cancelled', 'Expired'].includes(m.membershipStatus)).length);

    // Chart C, D, E: Monthly Growth, Renewals, Revenue
    const months = [
      { label: 'Jul', prefix: '2026-07' },
      { label: 'Aug', prefix: '2026-08' },
      { label: 'Sep', prefix: '2026-09' },
      { label: 'Oct', prefix: '2026-10' },
      { label: 'Nov', prefix: '2026-11' },
      { label: 'Dec', prefix: '2026-12' }
    ];
    const growthData = months.map((mo) => D.memberships.filter((m) => m.startDate.startsWith(mo.prefix)).length);
    const renewalTrendData = months.map((mo) => D.memberships.reduce((s, m) => s + (m.renewalHistory || []).filter((r) => r.renewalDate.startsWith(mo.prefix)).length, 0));
    const revTrendData = months.map((mo) => D.paymentTransactions.filter((t) => t.type === 'Payment' && t.status === 'Success' && t.date.startsWith(mo.prefix) && ['Day Care Membership', 'Residential Accommodation'].includes(t.serviceCategory)).reduce((s, t) => s + t.amount, 0));

    return `
      <section aria-label="Membership Summary and Analytics" class="flex flex-col gap-gutter-md">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-title text-title-md text-light-on-surface">Membership Summary</span>
          <div class="inline-flex rounded bg-light-surface-container-low border border-light-outline-variant p-0.5 gap-0.5">
            ${['All', 'This Month', 'This Quarter', 'This Year'].map((p) => `
              <button type="button" onclick="window.SCMemberships.setDatePreset('${p}')"
                class="px-2.5 py-1 rounded-sm font-label text-label-sm ${state.datePreset === p ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant' : 'text-light-on-surface-variant hover:text-light-on-surface'}">${p}</button>
            `).join('')}
          </div>
        </div>

        <!-- 8 KPI Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-gutter-sm">
          ${UI.kpiCard({ title: 'Total Memberships', value: totalMems, icon: 'card_membership', trend: '+12% vs prev', trendUp: true, onclick: "window.SCMemberships.filterByStatus('')" })}
          ${UI.kpiCard({ title: 'Active', value: activeCount, icon: 'verified', tone: 'success', trend: `${Math.round((activeCount / Math.max(1, totalMems)) * 100)}% share`, trendUp: true, onclick: "window.SCMemberships.filterByStatus('Active')" })}
          ${UI.kpiCard({ title: 'Upcoming', value: upcomingCount, icon: 'event_upcoming', tone: 'info', subtitle: 'Scheduled', onclick: "window.SCMemberships.filterByStatus('Upcoming')" })}
          ${UI.kpiCard({ title: 'Expiring Soon', value: expiringCount, icon: 'autorenew', tone: 'warning', subtitle: `≤ ${state.expiringThresholdDays} days`, onclick: "window.SCMemberships.filterByStatus('Expiring Soon')" })}
          ${UI.kpiCard({ title: 'Expired', value: expiredCount, icon: 'event_busy', tone: 'danger', subtitle: 'Follow up', onclick: "window.SCMemberships.filterByStatus('Expired')" })}
          ${UI.kpiCard({ title: 'Suspended', value: suspendedCount, icon: 'pause_circle', tone: 'neutral', subtitle: 'Paused', onclick: "window.SCMemberships.filterByStatus('Suspended')" })}
          ${UI.kpiCard({ title: 'Renewals', value: renewalsCount, icon: 'history', trend: '+1 this cycle', trendUp: true, onclick: "window.SCMemberships.setSection('memberships')" })}
          ${UI.kpiCard({ title: 'Membership Rev.', value: D.formatCurrency(membershipRev), icon: 'payments', tone: 'success', trend: '+18% vs prev', trendUp: true, onclick: "window.location.hash='#billing-payments'" })}
        </div>

        <!-- 5 Charts -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Membership Distribution</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Breakdown across all 6 lifecycle statuses</p>
            ${C.donutChart({ centerLabel: 'Total', centerValue: totalMems, segments: statusSegs })}
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Membership Plan Popularity</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Active &amp; upcoming enrollments per plan</p>
            ${C.barChart({ labels: planLabels, series: [{ name: 'Members', color: '#5B21B6', data: planCounts }] })}
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Membership Growth Trend</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">New memberships started per month</p>
            ${C.lineChart({ labels: months.map((m) => m.label), series: [{ name: 'New Memberships', color: '#5B21B6', data: growthData }] })}
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Renewal Trend</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Monthly membership renewals processed</p>
            ${C.barChart({ labels: months.map((m) => m.label), series: [{ name: 'Renewals', color: '#10B981', data: renewalTrendData }] })}
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Membership Revenue</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Successful membership &amp; stay transactions</p>
            ${C.lineChart({ labels: months.map((m) => m.label), yFormatter: (v) => '₹' + Number(v).toLocaleString('en-IN'), series: [{ name: 'Revenue', color: '#047857', data: revTrendData }] })}
          </div>
        </div>
      </section>
    `;
  }

  /* =========================================================
   * SECTION 9: MEMBERSHIP ALERTS & NOTIFICATIONS
   * ========================================================= */
  function buildMembershipAlerts() {
    const D = window.SCData;
    const today = D.TODAY;
    const alerts = [];

    D.memberships.forEach((m) => {
      if (m.membershipStatus === 'Active' || m.membershipStatus === 'Expiring Soon') {
        const left = daysBetween(today, m.endDate);
        if (left >= 0 && left <= 7) {
          alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Expiring in 7 days', detail: `Expires in ${left} day(s) on ${m.endDate}`, badge: 'Expiring Soon', severity: 'danger' });
        } else if (left > 7 && left <= 15) {
          alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Expiring in 15 days', detail: `Expires in ${left} days on ${m.endDate}`, badge: 'Expiring Soon', severity: 'warning' });
        } else if (left > 15 && left <= 30) {
          alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Expiring in 30 days', detail: `Expires in ${left} days on ${m.endDate}`, badge: 'Renewal', severity: 'info' });
        }
      }
      if (m.membershipStatus === 'Expired') {
        alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Expired Membership', detail: `Expired on ${m.endDate} — requires renewal`, badge: 'Expired', severity: 'danger' });
      }
      if (m.paymentStatus === 'Overdue') {
        alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Overdue Payment', detail: `Outstanding ${D.formatCurrency(m.outstandingAmount)} overdue`, badge: 'Overdue', severity: 'danger' });
      } else if (m.paymentStatus === 'Pending' || m.paymentStatus === 'Partial') {
        alerts.push({ id: m.membershipId, contactId: m.contactId, memberName: m.memberName, planName: m.planName, bucket: 'Pending Payment', detail: `Balance ${D.formatCurrency(m.outstandingAmount)} awaiting collection`, badge: m.paymentStatus, severity: 'warning' });
      }
    });

    return alerts;
  }

  function renderAlertsPanel(alerts) {
    const UI = window.SCUI;
    return `
      <section aria-label="Membership Alerts and Notifications" class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-title text-title-md text-light-on-surface">Membership Alerts &amp; Renewal Reminders</h2>
            <p class="font-body text-label-sm text-light-on-surface-variant">7 / 15 / 30 day expiries, expired plans, and pending or overdue payments</p>
          </div>
          <button type="button" onclick="window.SCMemberships.toggleAlertsPanel()" class="text-label-sm text-light-on-surface-variant hover:text-light-on-surface">Dismiss</button>
        </div>
        ${alerts.length ? `
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-sm">
            ${alerts.map((al) => `
              <div class="rounded border border-light-outline-variant bg-light-surface-container-low/60 p-3 flex flex-col justify-between gap-2">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-label text-[11px] uppercase text-light-on-surface-variant">${UI.esc(al.bucket)}</div>
                    <div class="font-body text-body-sm font-semibold text-light-on-surface">${UI.esc(al.memberName)}</div>
                    <div class="font-body text-label-sm text-light-on-surface-variant">${UI.esc(al.planName)} · ${UI.esc(al.detail)}</div>
                  </div>
                  ${UI.statusBadge(al.badge)}
                </div>
                <div class="flex items-center justify-end gap-2 pt-1 border-t border-light-outline-variant/60">
                  <button type="button" onclick="window.SCMemberships.openNotificationModal('${UI.esc(al.id)}', '${UI.esc(al.bucket)}')"
                    class="inline-flex items-center gap-1 rounded bg-light-success-container text-light-on-success-container px-2 py-1 font-label text-[11px] font-medium hover:opacity-90">
                    <span class="material-symbols-outlined text-[13px]">send</span>Notify Family
                  </button>
                  <button type="button" onclick="window.SCMemberships.openRenewModal('${UI.esc(al.id)}')"
                    class="rounded border border-light-outline-variant bg-white px-2 py-1 font-label text-[11px] text-light-primary hover:bg-light-primary-container">Renew</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : UI.emptyState({ title: 'No active membership alerts' })}
      </section>
    `;
  }

  function openNotificationModal(memId, reason = 'Renewal Reminder') {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    const fam = D.familyContacts.find((f) => f.contactId === m.contactId && f.isPrimary);
    const tpl = D.whatsappTemplates.find((t) => t.name === 'membership_renewal_reminder') || D.whatsappTemplates[0];
    const msgPreview = `Dear ${fam?.contactName || 'Family'}, the Senior Care membership (${m.planName}) for ${m.memberName} (${m.membershipId}) expires on ${m.endDate}. Amount: ${D.formatCurrency(m.netAmount)}.`;

    UI.openModal({
      title: `Send Notification — ${m.memberName}`,
      subtitle: `Reuses Ping Communications (${tpl.name}) · Contact ID: ${m.contactId}`,
      bodyHtml: `
        <form id="notify-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'nf-channel', label: 'Communication Channel', options: ['WhatsApp (Ping Template)', 'SMS', 'Email'] })}
          ${UI.formInput({ id: 'nf-to', label: 'Recipient', value: fam ? `${fam.contactName} (${fam.relationship}) — ${fam.mobile}` : m.memberName, readonly: true })}
          ${UI.textArea({ id: 'nf-msg', label: `Message (${reason})`, value: msgPreview, rows: 3, required: true })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Send Notification', icon: 'send', onclick: `window.SCMemberships.confirmSendNotification('${UI.esc(memId)}')` })}
      `
    });
  }

  function confirmSendNotification(memId) {
    const m = window.SCData.memberships.find((x) => x.membershipId === memId);
    const ch = document.getElementById('nf-channel').value;
    if (m) {
      m.activityLog.unshift({
        timestamp: `${window.SCData.TODAY} 15:16`,
        action: 'Notification Sent',
        details: `Sent ${ch} reminder to family contact`,
        actor: window.SCData.currentUser.fullName
      });
    }
    window.SCUI.closeModal();
    window.SCUI.toast(`Dispatched ${ch} notification for ${m ? m.memberName : memId}`);
  }

  /* =========================================================
   * SECTION 2: MEMBERSHIP PLANS
   * ========================================================= */
  function renderPlansSection() {
    const D = window.SCData;
    const UI = window.SCUI;

    let filtered = D.plans.filter((p) => {
      const q = state.planSearch.trim().toLowerCase();
      const matchQ = !q || `${p.planName} ${p.planCode} ${p.description}`.toLowerCase().includes(q);
      const matchType = !state.planTypeFilter || p.membershipType === state.planTypeFilter;
      const matchDur = !state.planDurationFilter || p.planType === state.planDurationFilter;
      const matchSt = !state.planStatusFilter || p.status === state.planStatusFilter;
      return matchQ && matchType && matchDur && matchSt;
    });

    filtered = [...filtered].sort((a, b) => {
      if (state.planSort === 'priceAsc') return a.price - b.price;
      if (state.planSort === 'priceDesc') return b.price - a.price;
      if (state.planSort === 'durAsc') return (a.durationDays || 0) - (b.durationDays || 0);
      if (state.planSort === 'durDesc') return (b.durationDays || 0) - (a.durationDays || 0);
      return String(b.createdDate || '').localeCompare(String(a.createdDate || ''));
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.planPageSize));
    if (state.planPage > totalPages) state.planPage = totalPages;
    const pageRows = filtered.slice((state.planPage - 1) * state.planPageSize, state.planPage * state.planPageSize);

    const viewToggle = `
      <div class="inline-flex items-center rounded bg-light-surface-container-lowest border border-light-outline-variant p-0.5">
        <button type="button" onclick="window.SCMemberships.setPlanView('table')" class="px-2.5 py-1 rounded text-label-sm ${state.planView === 'table' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Table</button>
        <button type="button" onclick="window.SCMemberships.setPlanView('cards')" class="px-2.5 py-1 rounded text-label-sm ${state.planView === 'cards' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Cards</button>
      </div>
    `;

    const columns = [
      { label: 'Plan Name', render: (r) => `<div class="font-medium text-light-on-surface">${UI.esc(r.planName)}</div><div class="text-label-sm text-light-on-surface-variant truncate max-w-[220px]">${UI.esc(r.description)}</div>` },
      { label: 'Plan Code', render: (r) => `<span class="font-mono text-mono-sm">${UI.esc(r.planCode)}</span>` },
      { label: 'Membership Type', render: (r) => UI.statusBadge(r.membershipType) },
      { label: 'Duration', render: (r) => `<div>${UI.esc(r.planType)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.duration)}</div>` },
      { label: 'Plan Price', render: (r) => `<div class="font-medium tabular-nums">${D.formatCurrency(r.price)}</div>${r.securityDeposit ? `<div class="text-[11px] text-light-on-surface-variant">+ ${D.formatCurrency(r.securityDeposit)} dep.</div>` : ''}` },
      { label: 'Included Services', render: (r) => `<div class="flex flex-wrap gap-1 max-w-[220px]">${r.includedServices.slice(0, 3).map((s) => `<span class="rounded bg-light-surface-container px-1.5 py-0.5 text-[11px]">${UI.esc(s)}</span>`).join('')}${r.includedServices.length > 3 ? `<span class="text-[11px] text-light-primary">+${r.includedServices.length - 3}</span>` : ''}</div>` },
      { label: 'Additional Benefits', render: (r) => `<span class="text-label-sm text-light-on-surface-variant">${UI.esc((r.additionalBenefits || []).join(', ') || '—')}</span>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      { label: 'Created Date', render: (r) => `<span class="tabular-nums text-label-sm">${UI.esc(r.createdDate || '—')}</span>` },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCMemberships.viewPlanModal('${UI.esc(r.planId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
            <button type="button" onclick="window.SCMemberships.openPlanModal('${UI.esc(r.planId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
            <select aria-label="More plan actions" onchange="window.SCMemberships.handlePlanAction('${UI.esc(r.planId)}', this.value); this.value='';"
              class="rounded border border-light-outline-variant bg-light-surface-container-lowest py-1 pl-2 pr-6 text-label-sm">
              <option value="">More…</option>
              <option value="duplicate">Duplicate</option>
              <option value="toggle">${r.status === 'Active' ? 'Deactivate' : 'Activate'}</option>
              <option value="delete">Delete</option>
            </select>
          </div>
        `
      }
    ];

    const cardsHtml = pageRows.length ? `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
        ${pageRows.map((p) => `
          <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div class="flex flex-col gap-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(p.planCode)} · ${UI.esc(p.membershipType)}</span>
                  <h3 class="font-headline text-headline-sm text-light-on-surface mt-0.5">${UI.esc(p.planName)}</h3>
                </div>
                ${UI.statusBadge(p.status)}
              </div>
              <div class="flex items-baseline gap-1.5">
                <span class="font-headline text-headline-lg text-light-primary tabular-nums">${D.formatCurrency(p.price)}</span>
                <span class="font-body text-body-sm text-light-on-surface-variant">/ ${UI.esc(p.duration)} (${UI.esc(p.planType)})</span>
              </div>
              <p class="font-body text-body-sm text-light-on-surface-variant">${UI.esc(p.description)}</p>
              <div class="flex flex-wrap gap-1 pt-1">
                ${p.includedServices.map((s) => `<span class="rounded bg-light-surface-container px-2 py-0.5 font-label text-[11px] text-light-on-secondary-container">${UI.esc(s)}</span>`).join('')}
              </div>
              <div class="text-label-sm text-light-on-surface-variant pt-1">
                Benefits: ${UI.esc((p.additionalBenefits || []).join(', ') || 'Standard')} · Created ${UI.esc(p.createdDate)}
              </div>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant gap-2">
              <div class="flex items-center gap-2">
                <button type="button" onclick="window.SCMemberships.handlePlanAction('${UI.esc(p.planId)}', 'toggle')" class="text-label-sm text-light-on-surface-variant hover:text-light-on-surface">${p.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                <button type="button" onclick="window.SCMemberships.handlePlanAction('${UI.esc(p.planId)}', 'duplicate')" class="text-label-sm text-light-on-surface-variant hover:text-light-on-surface">Duplicate</button>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="window.SCMemberships.viewPlanModal('${UI.esc(p.planId)}')" class="rounded border border-light-outline-variant px-2.5 py-1 text-label-sm hover:bg-light-surface-container-low">View</button>
                <button type="button" onclick="window.SCMemberships.openPlanModal('${UI.esc(p.planId)}')" class="rounded bg-light-primary-container text-light-primary px-2.5 py-1 text-label-sm font-medium">Edit</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
      <div class="rounded-md border border-light-outline-variant overflow-hidden">
        ${UI.pagination({ page: state.planPage, pageSize: state.planPageSize, total: filtered.length, onPageChange: 'window.SCMemberships.setPlanPage' })}
      </div>
    ` : UI.emptyState({ title: 'No membership plans match your filters' });

    const tableHtml = pageRows.length ? `
      <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        ${UI.dataTable({ columns, rows: pageRows, showPagination: false })}
        ${UI.pagination({ page: state.planPage, pageSize: state.planPageSize, total: filtered.length, onPageChange: 'window.SCMemberships.setPlanPage' })}
      </div>
    ` : UI.emptyState({ title: 'No membership plans match your filters', actionHtml: UI.btnPrimary({ label: 'Create Plan', icon: 'add', onclick: 'window.SCMemberships.openPlanModal()' }) });

    return `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex-1 min-w-[260px]">
          ${UI.searchFilterBar({
      id: 'mm-plans-filter',
      searchId: 'mm-plan-search',
      placeholder: 'Search by plan name, code or description...',
      searchValue: state.planSearch,
      rightLabel: `${filtered.length} plans`,
      filters: [
        { id: 'mm-plan-type', label: 'Type', value: state.planTypeFilter, options: [{ value: '', label: 'All types' }, 'Day Care', 'Residential', 'Custom'] },
        { id: 'mm-plan-dur', label: 'Duration', value: state.planDurationFilter, options: [{ value: '', label: 'All durations' }, 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Custom'] },
        { id: 'mm-plan-st', label: 'Status', value: state.planStatusFilter, options: [{ value: '', label: 'All statuses' }, 'Active', 'Inactive'] },
        {
          id: 'mm-plan-sort',
          label: 'Sort',
          value: state.planSort,
          options: [
            { value: 'createdDesc', label: 'Newest created' },
            { value: 'priceAsc', label: 'Price: Low to High' },
            { value: 'priceDesc', label: 'Price: High to Low' },
            { value: 'durAsc', label: 'Duration: Shortest' },
            { value: 'durDesc', label: 'Duration: Longest' }
          ]
        }
      ]
    })}
        </div>
        ${viewToggle}
      </div>

      ${state.planView === 'cards' ? cardsHtml : tableHtml}
    `;
  }

  function bindEvents() {
    // Plans filter events
    document.getElementById('mm-plan-search')?.addEventListener('input', (e) => { state.planSearch = e.target.value; state.planPage = 1; window.SCApp.refresh({ focusId: 'mm-plan-search' }); });
    document.getElementById('mm-plan-type')?.addEventListener('change', (e) => { state.planTypeFilter = e.target.value; state.planPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-plan-dur')?.addEventListener('change', (e) => { state.planDurationFilter = e.target.value; state.planPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-plan-st')?.addEventListener('change', (e) => { state.planStatusFilter = e.target.value; state.planPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-plan-sort')?.addEventListener('change', (e) => { state.planSort = e.target.value; window.SCApp.refresh(); });

    // Memberships filter events
    document.getElementById('mm-mem-search')?.addEventListener('input', (e) => { state.memSearch = e.target.value; state.memPage = 1; window.SCApp.refresh({ focusId: 'mm-mem-search' }); });
    document.getElementById('mm-mem-plan')?.addEventListener('change', (e) => { state.memPlanFilter = e.target.value; state.memPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-mem-type')?.addEventListener('change', (e) => { state.memTypeFilter = e.target.value; state.memPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-mem-pay')?.addEventListener('change', (e) => { state.memPayFilter = e.target.value; state.memPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-mem-start')?.addEventListener('change', (e) => { state.memStartFilter = e.target.value; state.memPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-mem-end')?.addEventListener('change', (e) => { state.memEndFilter = e.target.value; state.memPage = 1; window.SCApp.refresh(); });
    document.getElementById('mm-mem-sort')?.addEventListener('change', (e) => { state.memSort = e.target.value; window.SCApp.refresh(); });
  }

  function viewPlanModal(planId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const p = D.plans.find((x) => x.planId === planId);
    if (!p) return;
    const enrolledCount = D.memberships.filter((m) => m.planId === p.planId && !['Cancelled', 'Expired'].includes(m.membershipStatus)).length;

    UI.openModal({
      title: `${p.planName} (${p.planCode})`,
      subtitle: `${p.membershipType} · ${p.planType} (${p.duration})`,
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          <div class="flex items-center justify-between">
            ${UI.statusBadge(p.status)}
            <span class="text-light-on-surface-variant">Active Citizens Enrolled: <strong class="text-light-on-surface">${enrolledCount}</strong></span>
          </div>
          <p class="text-light-on-surface-variant">${UI.esc(p.description)}</p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Base Price</span><strong>${D.formatCurrency(p.basePrice ?? p.price)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Reg. Fee</span><strong>${D.formatCurrency(p.registrationFee || 0)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Discount</span><strong>${p.discountType === 'Percentage' ? `${p.discountValue}%` : D.formatCurrency(p.discountValue || 0)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Final Price</span><strong class="text-light-primary">${D.formatCurrency(p.price)}</strong></div>
          </div>
          <div>
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant mb-1">Included Services</div>
            <div class="flex flex-wrap gap-1.5">${p.includedServices.map((s) => `<span class="rounded-full bg-light-primary-container text-light-primary px-2.5 py-0.5 text-label-sm">${UI.esc(s)}</span>`).join('')}</div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div><span class="text-[11px] text-light-on-surface-variant block">Allowed Days</span>${UI.esc(p.allowedDays || 'Mon–Sat')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Max Visits</span>${p.maxVisits || 'Unlimited'}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Accommodation</span>${UI.esc(p.accommodationType || 'N/A')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Room Sharing</span>${UI.esc(p.roomSharingType || 'None')}</div>
          </div>
          <div><span class="text-[11px] text-light-on-surface-variant block">Terms &amp; Conditions</span>${UI.esc(p.terms || 'Standard facility terms apply.')}</div>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Edit Plan', icon: 'edit', onclick: `window.SCUI.closeModal(); window.SCMemberships.openPlanModal('${UI.esc(p.planId)}')` })}
      `
    });
  }

  function handlePlanAction(planId, action) {
    if (!action) return;
    const D = window.SCData;
    const UI = window.SCUI;
    const p = D.plans.find((x) => x.planId === planId);
    if (!p) return;

    if (action === 'toggle') {
      p.status = p.status === 'Active' ? 'Inactive' : 'Active';
      UI.toast(`${p.planName} is now ${p.status}. Existing memberships remain unaffected.`);
      window.SCApp.refresh();
    } else if (action === 'duplicate') {
      const copy = JSON.parse(JSON.stringify(p));
      copy.planId = 'PLN-' + (D.plans.length + 1);
      copy.planCode = p.planCode + '-COPY';
      copy.planName = p.planName + ' (Copy)';
      copy.createdDate = D.TODAY;
      D.plans.unshift(copy);
      UI.toast(`Duplicated ${p.planName}`);
      window.SCApp.refresh();
    } else if (action === 'delete') {
      const blockers = window.SCDeletions ? window.SCDeletions.checkMembershipPlanDependencies(planId) : [];
      window.SCDeletions.confirmDeleteWithReason({
        entityType: 'Membership Plan',
        entityLabel: 'membership plan',
        recordName: p.planName,
        subInfo: `${p.planCode} · ${D.formatCurrency(p.price)}`,
        recordId: p.planId,
        blockers,
        onDeactivate: () => handlePlanAction(planId, 'toggle'),
        onDelete: () => {
          const idx = D.plans.findIndex((x) => x.planId === planId);
          if (idx === -1) return false;
          D.plans.splice(idx, 1);
        }
      });
    }
  }

  function openPlanModal(planId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = planId ? D.plans.find((p) => p.planId === planId) : null;
    const allExistingServices = existing?.includedServices || ['Day Care Access', 'Meals and Refreshments'];
    state.tempCustomServices = allExistingServices.filter((s) => !STANDARD_SERVICES.includes(s));

    UI.openModal({
      title: existing ? `Edit Membership Plan — ${existing.planName}` : 'Create Membership Plan',
      subtitle: 'Changing a plan price does not affect already-assigned historical memberships.',
      size: 'xl',
      bodyHtml: `
        <form id="mm-plan-form" class="flex flex-col gap-gutter-lg">
          <!-- Basic Information -->
          <div>
            <h3 class="font-title text-title-md text-light-on-surface mb-2">1. Basic Information</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              ${UI.formInput({ id: 'mpf-name', label: 'Plan Name', value: existing?.planName || '', required: true })}
              <div class="flex items-end gap-2">
                <div class="flex-1">${UI.formInput({ id: 'mpf-code', label: 'Plan Code', value: existing?.planCode || '', required: true, placeholder: 'SC-MO-NEW' })}</div>
                <button type="button" onclick="window.SCMemberships._genPlanCode()" class="mb-0.5 rounded border border-light-outline-variant px-2.5 py-2 text-label-sm hover:bg-light-surface-container-low">Auto</button>
              </div>
              ${UI.selectInput({ id: 'mpf-mtype', label: 'Membership Type', value: existing?.membershipType || 'Day Care', options: ['Day Care', 'Residential', 'Custom'] })}
              ${UI.selectInput({ id: 'mpf-durtype', label: 'Duration Category', value: existing?.planType || 'Monthly', options: ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Custom'], onchange: 'window.SCMemberships._syncPlanDuration()' })}
              <div id="mpf-custom-dur-wrap" class="sm:col-span-2 grid grid-cols-2 gap-gutter-md ${(existing?.planType || 'Monthly') === 'Custom' ? '' : 'hidden'}">
                ${UI.formInput({ id: 'mpf-dur-val', label: 'Custom Duration Value', type: 'number', min: 1, value: existing?.durationDays || 15 })}
                ${UI.selectInput({ id: 'mpf-dur-unit', label: 'Duration Unit', value: 'Days', options: ['Days', 'Months'] })}
              </div>
              <div class="sm:col-span-2">${UI.textArea({ id: 'mpf-desc', label: 'Description', value: existing?.description || '', rows: 2 })}</div>
            </div>
          </div>

          <!-- Pricing Details -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">2. Pricing Details</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
              ${UI.formInput({ id: 'mpf-base', label: 'Base Price (INR)', type: 'number', min: 0, value: existing?.basePrice ?? existing?.price ?? 12000, required: true })}
              ${UI.formInput({ id: 'mpf-reg', label: 'Registration Fee', type: 'number', min: 0, value: existing?.registrationFee ?? 0 })}
              ${UI.formInput({ id: 'mpf-dep', label: 'Security Deposit (Opt.)', type: 'number', min: 0, value: existing?.securityDeposit ?? 0 })}
              ${UI.selectInput({ id: 'mpf-disctype', label: 'Discount Type', value: existing?.discountType || 'Fixed', options: ['Fixed', 'Percentage'], onchange: 'window.SCMemberships._calcPlanFinal()' })}
              ${UI.formInput({ id: 'mpf-discval', label: 'Discount Value', type: 'number', min: 0, value: existing?.discountValue ?? 0 })}
              ${UI.formInput({ id: 'mpf-tax', label: 'Tax (%)', type: 'number', min: 0, max: 30, value: existing?.taxPercent ?? 0 })}
              <div class="col-span-2 sm:col-span-3 rounded bg-light-primary-container/60 border border-violet-200 px-3 py-2 flex items-center justify-between">
                <span class="font-body text-body-sm font-medium">Calculated Final Plan Price (Excl. refundable deposit):</span>
                <strong id="mpf-final-preview" class="font-headline text-headline-sm text-light-primary tabular-nums">${D.formatCurrency(existing?.price ?? 12000)}</strong>
              </div>
            </div>
          </div>

          <!-- Included Services (Multi-select + Add/Remove Custom Service) -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">3. Included Services</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
              ${STANDARD_SERVICES.map((svc) => `
                <label class="inline-flex items-center gap-2 text-body-sm rounded border border-light-outline-variant px-2.5 py-1.5 cursor-pointer hover:bg-light-surface-container-low">
                  <input type="checkbox" name="mpf-services" value="${UI.esc(svc)}" ${allExistingServices.includes(svc) ? 'checked' : ''} class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  <span>${UI.esc(svc)}</span>
                </label>
              `).join('')}
            </div>
            <div class="flex items-center gap-2">
              <input id="mpf-custom-svc-input" type="text" placeholder="Add custom service (e.g., Memory Therapy)..."
                class="flex-1 rounded border border-light-outline-variant px-3 py-1.5 text-body-sm" />
              <button type="button" onclick="window.SCMemberships._addCustomService()" class="rounded border border-light-outline-variant px-3 py-1.5 font-label text-label-sm hover:bg-light-surface-container-low">+ Add Service</button>
            </div>
            <div id="mpf-custom-svc-list" class="flex flex-wrap gap-1.5 mt-2"></div>
          </div>

          <!-- Additional Configuration -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">4. Additional Configuration</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              ${UI.formInput({ id: 'mpf-maxv', label: 'Maximum Visits (Optional)', type: 'number', min: 1, value: existing?.maxVisits || '', placeholder: 'Blank for unlimited' })}
              ${UI.formInput({ id: 'mpf-days', label: 'Allowed Attendance Days', value: existing?.allowedDays || 'Mon–Sat' })}
              ${UI.selectInput({ id: 'mpf-accomm', label: 'Accommodation Type', value: existing?.accommodationType || 'Not Applicable', options: ['Not Applicable', 'Day Resting Bed', 'Permanent / Short Stay', 'Permanent Assisted Suite', 'Transitional Recovery'] })}
              ${UI.selectInput({ id: 'mpf-sharing', label: 'Room Sharing Type', value: existing?.roomSharingType || 'None', options: ['None', 'Shared Lounge', 'Double Sharing', 'Single Private'] })}
              ${UI.formInput({ id: 'mpf-benefits', label: 'Additional Benefits (comma-separated)', value: (existing?.additionalBenefits || []).join(', ') })}
              ${UI.selectInput({ id: 'mpf-status', label: 'Plan Status', value: existing?.status || 'Active', options: ['Active', 'Inactive'] })}
              <div class="sm:col-span-2">${UI.textArea({ id: 'mpf-terms', label: 'Plan Terms & Conditions', value: existing?.terms || '', rows: 2 })}</div>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Save Plan Changes' : 'Create Plan', icon: 'save', onclick: `window.SCMemberships.savePlan('${UI.esc(planId)}')` })}
      `
    });

    ['mpf-base', 'mpf-reg', 'mpf-discval', 'mpf-tax'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', _calcPlanFinal);
    });
    _renderCustomServicesChips();
    _calcPlanFinal();
  }

  function _genPlanCode() {
    const name = document.getElementById('mpf-name').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'PLAN';
    document.getElementById('mpf-code').value = `SC-${name}-${Math.floor(10 + Math.random() * 89)}`;
  }

  function _syncPlanDuration() {
    const dt = document.getElementById('mpf-durtype').value;
    document.getElementById('mpf-custom-dur-wrap')?.classList.toggle('hidden', dt !== 'Custom');
  }

  function _calcPlanFinal() {
    const base = Number(document.getElementById('mpf-base')?.value || 0);
    const reg = Number(document.getElementById('mpf-reg')?.value || 0);
    const dtype = document.getElementById('mpf-disctype')?.value || 'Fixed';
    const dval = Number(document.getElementById('mpf-discval')?.value || 0);
    const taxPct = Number(document.getElementById('mpf-tax')?.value || 0);
    const discount = dtype === 'Percentage' ? Math.round((base * dval) / 100) : dval;
    const subtotal = Math.max(0, base + reg - discount);
    const finalAmt = Math.round(subtotal + (subtotal * taxPct) / 100);
    const el = document.getElementById('mpf-final-preview');
    if (el) el.textContent = window.SCData.formatCurrency(finalAmt);
    return finalAmt;
  }

  function _renderCustomServicesChips() {
    const wrap = document.getElementById('mpf-custom-svc-list');
    if (!wrap) return;
    wrap.innerHTML = state.tempCustomServices.map((s, idx) => `
      <span class="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-primary px-2.5 py-0.5 text-label-sm">
        ${window.SCUI.esc(s)}
        <button type="button" onclick="window.SCMemberships._removeCustomService(${idx})" class="hover:text-light-error font-bold">×</button>
      </span>
    `).join('');
  }

  function _addCustomService() {
    const inp = document.getElementById('mpf-custom-svc-input');
    const val = inp?.value.trim();
    if (!val) return;
    if (!state.tempCustomServices.includes(val)) state.tempCustomServices.push(val);
    inp.value = '';
    _renderCustomServicesChips();
  }

  function _removeCustomService(idx) {
    state.tempCustomServices.splice(idx, 1);
    _renderCustomServicesChips();
  }

  function savePlan(planId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('mm-plan-form');
    if (!form.reportValidity()) return;

    const durType = document.getElementById('mpf-durtype').value;
    const presetDays = { Daily: 1, Weekly: 7, Monthly: 30, Quarterly: 90, 'Half-Yearly': 180, Annual: 365 };
    let durationDays = presetDays[durType] || 30;
    let duration = `${durationDays} Day${durationDays > 1 ? 's' : ''}`;
    if (durType === 'Custom') {
      const val = Number(document.getElementById('mpf-dur-val').value || 15);
      const unit = document.getElementById('mpf-dur-unit').value;
      durationDays = unit === 'Months' ? val * 30 : val;
      duration = `${val} ${unit}`;
    }

    const checkedServices = Array.from(document.querySelectorAll('input[name="mpf-services"]:checked')).map((el) => el.value);
    const includedServices = [...checkedServices, ...state.tempCustomServices];
    const finalPrice = _calcPlanFinal();

    const payload = {
      planName: document.getElementById('mpf-name').value.trim(),
      planCode: document.getElementById('mpf-code').value.trim(),
      membershipType: document.getElementById('mpf-mtype').value,
      planType: durType,
      duration,
      durationDays,
      basePrice: Number(document.getElementById('mpf-base').value || 0),
      registrationFee: Number(document.getElementById('mpf-reg').value || 0),
      securityDeposit: Number(document.getElementById('mpf-dep').value || 0),
      discountType: document.getElementById('mpf-disctype').value,
      discountValue: Number(document.getElementById('mpf-discval').value || 0),
      taxPercent: Number(document.getElementById('mpf-tax').value || 0),
      price: finalPrice,
      description: document.getElementById('mpf-desc').value.trim(),
      includedServices,
      additionalBenefits: document.getElementById('mpf-benefits').value.split(',').map((s) => s.trim()).filter(Boolean),
      maxVisits: document.getElementById('mpf-maxv').value ? Number(document.getElementById('mpf-maxv').value) : null,
      allowedDays: document.getElementById('mpf-days').value.trim(),
      accommodationType: document.getElementById('mpf-accomm').value,
      roomSharingType: document.getElementById('mpf-sharing').value,
      terms: document.getElementById('mpf-terms').value.trim(),
      status: document.getElementById('mpf-status').value,
      category: document.getElementById('mpf-mtype').value === 'Residential' ? 'Residential' : 'Day Care'
    };

    if (planId) {
      const target = D.plans.find((x) => x.planId === planId);
      if (target) Object.assign(target, payload);
      UI.toast(`Updated plan ${payload.planName} (existing assignments unaffected)`);
    } else {
      D.plans.unshift({ planId: 'PLN-' + (D.plans.length + 1), createdDate: D.TODAY, ...payload });
      UI.toast(`Created plan ${payload.planName}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * SECTION 3: ACTIVE MEMBERSHIPS LISTING
   * ========================================================= */
  function renderMembershipsSection() {
    const D = window.SCData;
    const UI = window.SCUI;

    const statuses = ['Upcoming', 'Active', 'Expiring Soon', 'Expired', 'Suspended', 'Cancelled'];

    let filtered = D.memberships.filter((m) => {
      const q = state.memSearch.trim().toLowerCase();
      const matchQ = !q || `${m.membershipId} ${m.memberName} ${m.contactId} ${m.planName}`.toLowerCase().includes(q);
      const matchPlan = !state.memPlanFilter || m.planId === state.memPlanFilter;
      const matchType = !state.memTypeFilter || m.membershipType === state.memTypeFilter;
      const matchStatus = !state.memStatusFilter || m.membershipStatus === state.memStatusFilter;
      const matchPay = !state.memPayFilter || m.paymentStatus === state.memPayFilter;
      const matchStart = !state.memStartFilter || m.startDate >= state.memStartFilter;
      const matchEnd = !state.memEndFilter || m.endDate <= state.memEndFilter;
      return matchQ && matchPlan && matchType && matchStatus && matchPay && matchStart && matchEnd;
    });

    filtered = [...filtered].sort((a, b) => {
      if (state.memSort === 'endAsc') return a.endDate.localeCompare(b.endDate);
      if (state.memSort === 'amtDesc') return b.netAmount - a.netAmount;
      return b.startDate.localeCompare(a.startDate);
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.memPageSize));
    if (state.memPage > totalPages) state.memPage = totalPages;
    const pageRows = filtered.slice((state.memPage - 1) * state.memPageSize, state.memPage * state.memPageSize);

    const columns = [
      { label: 'Membership ID', render: (r) => `<button type="button" onclick="window.SCMemberships.openDetailsDrawer('${UI.esc(r.membershipId)}')" class="font-mono text-mono-sm font-semibold text-light-primary hover:underline">${UI.esc(r.membershipId)}</button>` },
      { label: 'Citizen Name', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-on-surface hover:text-light-primary text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Contact ID', render: (r) => `<span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(r.contactId)}</span>` },
      { label: 'Membership Plan', key: 'planName' },
      { label: 'Type', render: (r) => UI.statusBadge(r.membershipType) },
      { label: 'Start Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.startDate)}</span>` },
      { label: 'End Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.endDate)}</span>` },
      { label: 'Duration', key: 'durationLabel' },
      { label: 'Amount', render: (r) => `<div class="tabular-nums font-medium">${D.formatCurrency(r.netAmount)}</div>${r.outstandingAmount > 0 ? `<div class="text-[11px] text-light-error tabular-nums">Due ${D.formatCurrency(r.outstandingAmount)}</div>` : ''}` },
      { label: 'Payment', render: (r) => UI.statusBadge(r.paymentStatus) },
      { label: 'Status', render: (r) => UI.statusBadge(r.membershipStatus) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCMemberships.openDetailsDrawer('${UI.esc(r.membershipId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">View</button>
            <select aria-label="Membership actions for ${UI.esc(r.membershipId)}" onchange="window.SCMemberships.handleMembershipAction('${UI.esc(r.membershipId)}', this.value); this.value='';"
              class="rounded border border-light-outline-variant bg-light-surface-container-lowest py-1 pl-2 pr-6 text-label-sm">
              <option value="">Actions…</option>
              <option value="renew">Renew</option>
              <option value="changePlan">Upgrade / Downgrade</option>
              ${r.membershipStatus === 'Suspended' ? '<option value="reactivate">Reactivate</option>' : '<option value="suspend">Suspend</option>'}
              ${r.membershipStatus !== 'Cancelled' ? '<option value="cancel">Cancel</option>' : ''}
              <option value="notify">Send Reminder</option>
            </select>
          </div>
        `
      }
    ];

    return `
      <!-- Status Filter Pills -->
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="window.SCMemberships.filterByStatus('')"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${!state.memStatusFilter ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'}">
          <span class="tabular-nums font-bold">${D.memberships.length}</span> All
        </button>
        ${statuses.map((st) => {
      const cnt = D.memberships.filter((m) => m.membershipStatus === st).length;
      const active = state.memStatusFilter === st;
      return `
            <button type="button" onclick="window.SCMemberships.filterByStatus('${st}')"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${active ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'}">
              <span class="tabular-nums font-semibold text-light-on-surface">${cnt}</span>
              <span>${st}</span>
            </button>
          `;
    }).join('')}
      </div>

      ${UI.searchFilterBar({
      id: 'mm-mems-filter',
      searchId: 'mm-mem-search',
      placeholder: 'Search Membership ID, Citizen Name, Contact ID or Plan...',
      searchValue: state.memSearch,
      rightLabel: `${filtered.length} memberships`,
      filters: [
        { id: 'mm-mem-plan', label: 'Plan', value: state.memPlanFilter, options: [{ value: '', label: 'All plans' }, ...D.plans.map((p) => ({ value: p.planId, label: p.planName }))] },
        { id: 'mm-mem-type', label: 'Type', value: state.memTypeFilter, options: [{ value: '', label: 'All types' }, 'Day Care', 'Residential', 'Custom'] },
        { id: 'mm-mem-pay', label: 'Payment', value: state.memPayFilter, options: [{ value: '', label: 'All payments' }, 'Paid', 'Partial', 'Pending', 'Overdue'] },
        { id: 'mm-mem-start', type: 'date', label: 'From Start Date', value: state.memStartFilter },
        { id: 'mm-mem-end', type: 'date', label: 'To End Date', value: state.memEndFilter },
        {
          id: 'mm-mem-sort',
          label: 'Sort',
          value: state.memSort,
          options: [
            { value: 'startDesc', label: 'Newest start' },
            { value: 'endAsc', label: 'Expiring soonest' },
            { value: 'amtDesc', label: 'Amount: High to Low' }
          ]
        }
      ]
    })}

      ${pageRows.length ? `
        <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
          ${UI.dataTable({ columns, rows: pageRows, showPagination: false })}
          ${UI.pagination({ page: state.memPage, pageSize: state.memPageSize, total: filtered.length, onPageChange: 'window.SCMemberships.setMemPage' })}
        </div>
      ` : UI.emptyState({ title: 'No memberships match your filters', actionHtml: UI.btnPrimary({ label: 'Assign Membership', icon: 'card_membership', onclick: 'window.SCMemberships.openAssignModal()' }) })}
    `;
  }

  /* =========================================================
   * SECTION 4: ASSIGN MEMBERSHIP TO CITIZEN
   * ========================================================= */
  function openAssignModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    const activePlans = D.plans.filter((p) => p.status === 'Active');
    const firstPlan = activePlans[0];
    const firstEnd = addDays(D.TODAY, firstPlan.durationDays || 30);

    UI.openModal({
      title: 'Assign Membership to Citizen',
      subtitle: 'Links directly to centralized Ping Contact ID and synchronizes Billing & Payments.',
      size: 'xl',
      bodyHtml: `
        <form id="mm-assign-form" class="flex flex-col gap-gutter-lg">
          <!-- Citizen Details -->
          <div>
            <h3 class="font-title text-title-md text-light-on-surface mb-2">1. Citizen Details</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div class="sm:col-span-2">
                ${UI.selectInput({
        id: 'as-contact',
        label: 'Select Existing Citizen (Ping Contacts)',
        options: D.contacts.map((c) => ({ value: c.contactId, label: `${c.contactId} — ${c.name} (${c.mobile})` })),
        required: true,
        onchange: 'window.SCMemberships._syncAssignCitizen()'
      })}
              </div>
              <div id="as-citizen-preview" class="sm:col-span-2 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-body-sm"></div>
            </div>
          </div>

          <!-- Membership Details -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">2. Membership Details (Active Plans Only)</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div class="sm:col-span-2">
                ${UI.selectInput({
        id: 'as-plan',
        label: 'Select Membership Plan',
        value: firstPlan.planId,
        options: activePlans.map((p) => ({ value: p.planId, label: `${p.planName} (${p.membershipType} · ${p.duration} · ${D.formatCurrency(p.price)})` })),
        required: true,
        onchange: 'window.SCMemberships._syncAssignPlan()'
      })}
              </div>
              ${UI.datePicker({ id: 'as-start', label: 'Start Date', value: D.TODAY, required: true })}
              ${UI.datePicker({ id: 'as-end', label: 'End Date (Auto-calculated / Adjustable)', value: firstEnd, required: true })}
              <div id="as-plan-services" class="sm:col-span-2 text-label-sm text-light-on-surface-variant"></div>
            </div>
          </div>

          <!-- Pricing & Payment -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">3. Pricing &amp; Payment</h3>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              ${UI.formInput({ id: 'as-price', label: 'Plan Price', type: 'number', min: 0, value: firstPlan.basePrice ?? firstPlan.price, readonly: !isAdminRole() })}
              ${UI.formInput({ id: 'as-reg', label: 'Reg. Fee', type: 'number', min: 0, value: firstPlan.registrationFee || 0 })}
              ${UI.formInput({ id: 'as-dep', label: 'Security Deposit', type: 'number', min: 0, value: firstPlan.securityDeposit || 0 })}
              ${UI.formInput({ id: 'as-disc', label: 'Discount', type: 'number', min: 0, value: 0 })}
              ${UI.formInput({ id: 'as-tax', label: 'Tax Amount', type: 'number', min: 0, value: 0 })}
              ${UI.formInput({ id: 'as-paid', label: 'Amount Paid Now', type: 'number', min: 0, value: firstPlan.price })}
              ${UI.selectInput({ id: 'as-mode', label: 'Payment Mode', options: ['UPI', 'Card', 'Bank Transfer', 'NEFT', 'Cash'] })}
              ${UI.formInput({ id: 'as-ref', label: 'Transaction Ref', placeholder: 'e.g., UTR881234' })}
              <div class="col-span-2 sm:col-span-4 rounded bg-light-primary-container/60 border border-violet-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                <span>Final Payable: <strong id="as-final-lbl" class="text-light-primary tabular-nums"></strong></span>
                <span>Outstanding Balance: <strong id="as-out-lbl" class="text-light-error tabular-nums"></strong></span>
                <span>Payment Status: <strong id="as-pstat-lbl"></strong></span>
              </div>
            </div>
          </div>

          <!-- Additional Information -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">4. Additional Information</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              ${UI.formInput({ id: 'as-by', label: 'Assigned By', value: D.currentUser.fullName, required: true })}
              ${UI.formInput({ id: 'as-inst', label: 'Special Instructions', placeholder: 'Care, diet or pickup notes...' })}
              <div class="sm:col-span-2">${UI.textArea({ id: 'as-notes', label: 'Internal Notes', rows: 2 })}</div>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Assign Membership', icon: 'check', onclick: 'window.SCMemberships.confirmAssign()' })}
      `
    });

    ['as-price', 'as-reg', 'as-disc', 'as-tax', 'as-paid'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', _calcAssignTotals);
    });
    document.getElementById('as-start')?.addEventListener('change', _syncAssignDates);
    _syncAssignCitizen();
    _syncAssignPlan();
  }

  function _syncAssignCitizen() {
    const D = window.SCData;
    const cid = document.getElementById('as-contact')?.value;
    const c = D.contacts.find((x) => x.contactId === cid);
    const activeExisting = D.memberships.find((m) => m.contactId === cid && ['Active', 'Expiring Soon'].includes(m.membershipStatus));
    const el = document.getElementById('as-citizen-preview');
    if (!el || !c) return;
    el.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span><strong>${window.SCUI.esc(c.name)}</strong> · Contact ID: <span class="font-mono text-light-primary">${window.SCUI.esc(c.contactId)}</span> · ${window.SCUI.esc(c.mobile)}</span>
        ${activeExisting
        ? `<span class="rounded bg-light-warning-container text-light-on-warning-container px-2 py-0.5 text-[11px] font-semibold">Warning: Already has active ${window.SCUI.esc(activeExisting.planName)} (${activeExisting.membershipId})</span>`
        : `<span class="rounded bg-light-success-container text-light-on-success-container px-2 py-0.5 text-[11px]">Eligible for enrollment</span>`
      }
      </div>
    `;
  }

  function _syncAssignPlan() {
    const D = window.SCData;
    const pid = document.getElementById('as-plan')?.value;
    const plan = D.plans.find((p) => p.planId === pid);
    if (!plan) return;
    document.getElementById('as-price').value = plan.basePrice ?? plan.price;
    document.getElementById('as-reg').value = plan.registrationFee || 0;
    document.getElementById('as-dep').value = plan.securityDeposit || 0;
    document.getElementById('as-paid').value = plan.price;
    const svcEl = document.getElementById('as-plan-services');
    if (svcEl) svcEl.textContent = `Type: ${plan.membershipType} · Duration: ${plan.duration} · Included: ${plan.includedServices.join(', ')}`;
    _syncAssignDates();
    _calcAssignTotals();
  }

  function _syncAssignDates() {
    const pid = document.getElementById('as-plan')?.value;
    const plan = window.SCData.plans.find((p) => p.planId === pid);
    const start = document.getElementById('as-start')?.value;
    if (plan && start) {
      document.getElementById('as-end').value = addDays(start, plan.durationDays || 30);
    }
  }

  function _calcAssignTotals() {
    const D = window.SCData;
    const price = Number(document.getElementById('as-price')?.value || 0);
    const reg = Number(document.getElementById('as-reg')?.value || 0);
    const disc = Number(document.getElementById('as-disc')?.value || 0);
    const tax = Number(document.getElementById('as-tax')?.value || 0);
    const paid = Number(document.getElementById('as-paid')?.value || 0);
    const finalAmt = Math.max(0, price + reg - disc + tax);
    const out = Math.max(0, finalAmt - paid);
    const pstat = out === 0 ? 'Paid' : (paid > 0 ? 'Partial' : 'Pending');

    const fl = document.getElementById('as-final-lbl');
    const ol = document.getElementById('as-out-lbl');
    const sl = document.getElementById('as-pstat-lbl');
    if (fl) fl.textContent = D.formatCurrency(finalAmt);
    if (ol) ol.textContent = D.formatCurrency(out);
    if (sl) sl.textContent = pstat;
    return { price, reg, disc, tax, finalAmt, paid, out, pstat };
  }

  function confirmAssign() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('mm-assign-form');
    if (!form.reportValidity()) return;

    const cid = document.getElementById('as-contact').value;
    const startDate = document.getElementById('as-start').value;
    const endDate = document.getElementById('as-end').value;
    if (endDate < startDate) {
      return UI.toast('Invalid date range: End Date cannot be earlier than Start Date.', 'error');
    }

    const dup = D.memberships.find((m) => m.contactId === cid && ['Active', 'Expiring Soon'].includes(m.membershipStatus) && startDate <= m.endDate);
    if (dup) {
      return UI.toast(`Duplicate active membership blocked: ${dup.memberName} already has ${dup.membershipId} until ${dup.endDate}. Use Renew or Upgrade instead.`, 'error');
    }

    const contact = D.contacts.find((c) => c.contactId === cid);
    const pid = document.getElementById('as-plan').value;
    const plan = D.plans.find((p) => p.planId === pid);
    const totals = _calcAssignTotals();
    const dep = Number(document.getElementById('as-dep').value || 0);
    const mode = document.getElementById('as-mode').value;
    const assignedBy = document.getElementById('as-by').value.trim();

    const memId = 'MEM-' + (2001 + D.memberships.length);
    const newMem = {
      membershipId: memId,
      contactId: cid,
      memberName: contact.name,
      planId: plan.planId,
      planName: plan.planName,
      membershipType: plan.membershipType,
      durationLabel: plan.duration,
      durationDays: plan.durationDays,
      startDate,
      endDate,
      basePrice: totals.price,
      registrationFee: totals.reg,
      securityDeposit: dep,
      discount: totals.disc,
      taxAmount: totals.tax,
      amount: totals.price + totals.reg,
      netAmount: totals.finalAmt,
      paidAmount: totals.paid,
      outstandingAmount: totals.out,
      paymentStatus: totals.pstat,
      membershipStatus: startDate > D.TODAY ? 'Upcoming' : 'Active',
      assignedBy,
      includedServicesSnapshot: [...plan.includedServices],
      additionalServices: [],
      usageLimits: plan.maxVisits ? `${plan.maxVisits} visits` : 'Unlimited',
      termsSnapshot: plan.terms || '',
      specialInstructions: document.getElementById('as-inst').value.trim(),
      internalNotes: document.getElementById('as-notes').value.trim(),
      remarks: document.getElementById('as-inst').value.trim(),
      renewalHistory: [],
      planChangeHistory: [],
      suspensionHistory: [],
      cancellationHistory: null,
      activityLog: [
        { timestamp: `${D.TODAY} 15:18`, action: 'Membership Created', details: `Assigned ${plan.planName} (${startDate} → ${endDate})`, actor: assignedBy }
      ]
    };
    D.memberships.unshift(newMem);

    // Ensure citizen exists in Member Directory and update plan details
    let member = D.getMemberByContactId(cid);
    if (!member) {
      const initials = contact.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      D.members.unshift({
        memberId: 'SCM-' + (101 + D.members.length),
        contactId: cid,
        name: contact.name,
        mobile: contact.mobile,
        email: contact.email,
        age: contact.age,
        gender: contact.gender,
        bloodGroup: 'O+',
        memberType: plan.membershipType === 'Residential' ? 'Residential' : 'Day Care',
        planName: plan.planName,
        membershipStatus: newMem.membershipStatus,
        joinDate: D.TODAY,
        specialAttention: false,
        allergies: ['None known'],
        conditions: ['Standard wellness'],
        medications: [],
        careRequirements: [],
        dietPlan: 'Regular Senior Nutrition',
        doctorName: 'Dr. Meera Deshmukh',
        doctorPhone: '+91 98201 11201',
        emergencyHospital: 'Deenanath Mangeshkar Hospital',
        avatarBg: 'bg-light-primary-container text-light-primary',
        initials
      });
    } else {
      member.planName = plan.planName;
      member.membershipStatus = newMem.membershipStatus;
    }

    // Create linked Billing Invoice & Transaction if paid > 0
    const invNo = 'INV-2026-' + (100 + D.invoices.length);
    D.invoices.unshift({
      invoiceNo: invNo,
      contactId: cid,
      memberName: contact.name,
      invoiceDate: D.TODAY,
      dueDate: addDays(D.TODAY, 7),
      category: plan.membershipType === 'Residential' ? 'Accommodation Charges' : 'Membership Fee',
      amount: totals.finalAmt,
      paidAmount: totals.paid,
      outstandingAmount: totals.out,
      paymentStatus: totals.pstat,
      paymentMethod: totals.paid > 0 ? mode : 'Pending',
      type: 'Invoice',
      lineItems: [{ label: `${plan.planName} (${memId})`, category: 'Membership Fee', amount: totals.finalAmt }]
    });

    if (totals.paid > 0) {
      D.paymentTransactions.unshift({
        txId: 'TXN-' + (901 + D.paymentTransactions.length),
        invoiceNo: invNo,
        contactId: cid,
        memberName: contact.name,
        date: D.TODAY,
        time: '15:18',
        amount: totals.paid,
        type: 'Payment',
        status: 'Success',
        method: mode,
        serviceCategory: plan.membershipType === 'Residential' ? 'Residential Accommodation' : 'Day Care Membership'
      });
    }

    UI.closeModal();
    UI.toast(`Assigned ${plan.planName} (${memId}) & created ${invNo}`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * SECTION 5: 5-TAB MEMBERSHIP DETAILS DRAWER
   * ========================================================= */
  function openDetailsDrawer(memId, tab = '') {
    state.drawerMemId = memId;
    if (tab) state.drawerTab = tab;
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;

    const tabs = ['Overview', 'Plan & Services', 'Payment History', 'Renewal History', 'Activity Log'];
    const remaining = Math.max(0, daysBetween(D.TODAY, m.endDate));
    const linkedInvoices = D.invoices.filter((i) => i.contactId === m.contactId);
    const linkedTxns = D.paymentTransactions.filter((t) => t.contactId === m.contactId);

    let tabHtml = '';
    if (state.drawerTab === 'Overview') {
      tabHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-body-sm">
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Membership ID</span><strong class="font-mono">${UI.esc(m.membershipId)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Citizen &amp; Contact ID</span><strong>${UI.esc(m.memberName)}</strong> (<span class="font-mono text-light-primary">${UI.esc(m.contactId)}</span>)</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Membership Plan &amp; Type</span><strong>${UI.esc(m.planName)}</strong> · ${UI.statusBadge(m.membershipType)}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Membership Status</span>${UI.statusBadge(m.membershipStatus)}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Validity Period</span>${UI.esc(m.startDate)} → ${UI.esc(m.endDate)}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Remaining Validity</span><strong>${m.membershipStatus === 'Expired' ? '0 days (Expired)' : `${remaining} days remaining`}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Total Membership Amount</span><strong>${D.formatCurrency(m.netAmount)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Paid / Outstanding</span><span class="text-light-success font-semibold">${D.formatCurrency(m.paidAmount)}</span> / <span class="${m.outstandingAmount > 0 ? 'text-light-error font-semibold' : ''}">${D.formatCurrency(m.outstandingAmount)}</span></div>
          <div class="sm:col-span-2 rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Special Instructions &amp; Notes</span>${UI.esc(m.specialInstructions || m.remarks || '—')}</div>
        </div>
      `;
    } else if (state.drawerTab === 'Plan & Services') {
      tabHtml = `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          <div class="rounded border border-light-outline-variant p-3">
            <div class="text-label-sm text-light-on-surface-variant uppercase mb-1">Assigned Plan Snapshot</div>
            <strong>${UI.esc(m.planName)}</strong> (${UI.esc(m.durationLabel)} · Base: ${D.formatCurrency(m.basePrice)})
          </div>
          <div class="rounded border border-light-outline-variant p-3">
            <div class="text-label-sm text-light-on-surface-variant uppercase mb-1.5">Included Services</div>
            <div class="flex flex-wrap gap-1.5">${(m.includedServicesSnapshot || []).map((s) => `<span class="rounded-full bg-light-primary-container text-light-primary px-2.5 py-0.5 text-label-sm">${UI.esc(s)}</span>`).join('')}</div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Additional Services</span>${UI.esc((m.additionalServices || []).join(', ') || 'None')}</div>
            <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Usage Limits</span>${UI.esc(m.usageLimits || 'Unlimited')}</div>
          </div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Terms &amp; Conditions</span>${UI.esc(m.termsSnapshot || 'Standard facility terms.')}</div>
        </div>
      `;
    } else if (state.drawerTab === 'Payment History') {
      tabHtml = `
        <div class="flex flex-col gap-gutter-md">
          ${UI.dataTable({
        showPagination: false,
        rows: linkedInvoices,
        columns: [
          { label: 'Invoice #', key: 'invoiceNo' },
          { label: 'Date', key: 'invoiceDate' },
          { label: 'Amount', render: (r) => D.formatCurrency(r.amount) },
          { label: 'Paid', render: (r) => D.formatCurrency(r.paidAmount) },
          { label: 'Balance', render: (r) => D.formatCurrency(r.outstandingAmount) },
          { label: 'Status', render: (r) => UI.statusBadge(r.paymentStatus) },
          { label: 'Receipt', render: (r) => `<button type="button" onclick="window.SCSales.openReceiptModal('${UI.esc(r.invoiceNo)}')" class="text-label-sm text-light-primary hover:underline">Receipt</button>` }
        ]
      })}
          <div class="font-title text-title-md text-light-on-surface pt-2">Successful Payment Transactions</div>
          ${UI.dataTable({
        showPagination: false,
        rows: linkedTxns,
        columns: [
          { label: 'Transaction ID', key: 'txId' },
          { label: 'Invoice #', key: 'invoiceNo' },
          { label: 'Date & Time', render: (r) => `${r.date} ${r.time}` },
          { label: 'Amount', render: (r) => D.formatCurrency(r.amount) },
          { label: 'Mode', key: 'method' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status === 'Success' ? 'Paid' : 'Cancelled').replace('Paid', 'Success') }
        ]
      })}
        </div>
      `;
    } else if (state.drawerTab === 'Renewal History') {
      const renewals = m.renewalHistory || [];
      const changes = m.planChangeHistory || [];
      tabHtml = `
        <div class="flex flex-col gap-gutter-md">
          <div class="font-title text-title-md text-light-on-surface">Renewals</div>
          ${UI.dataTable({
        showPagination: false,
        rows: renewals,
        emptyOptions: { icon: 'history', title: 'No renewals recorded yet' },
        columns: [
          { label: 'Prev ID', key: 'prevMembershipId' },
          { label: 'Renewal Date', key: 'renewalDate' },
          { label: 'Prev Expiry', key: 'prevExpiryDate' },
          { label: 'New Period', render: (r) => `${r.newStartDate} → ${r.newEndDate}` },
          { label: 'Renewed Plan', key: 'renewedPlan' },
          { label: 'Amount', render: (r) => D.formatCurrency(r.renewalAmount) }
        ]
      })}
          <div class="font-title text-title-md text-light-on-surface pt-2">Plan Upgrades &amp; Downgrades</div>
          ${UI.dataTable({
        showPagination: false,
        rows: changes,
        emptyOptions: { icon: 'swap_horiz', title: 'No plan upgrades or downgrades recorded' },
        columns: [
          { label: 'Date', key: 'date' },
          { label: 'Type', key: 'type' },
          { label: 'From → To', render: (r) => `${r.fromPlan} → ${r.toPlan}` },
          { label: 'Adjustment', render: (r) => D.formatCurrency(r.adjustmentAmount) },
          { label: 'Reason', key: 'reason' }
        ]
      })}
        </div>
      `;
    } else {
      const logs = m.activityLog || [];
      tabHtml = logs.length ? `
        <div class="divide-y divide-light-outline-variant border border-light-outline-variant rounded-md">
          ${logs.map((l) => `
            <div class="p-3 flex items-start justify-between gap-3 text-body-sm">
              <div>
                <div class="font-medium text-light-on-surface">${UI.esc(l.action)}</div>
                <div class="text-label-sm text-light-on-surface-variant">${UI.esc(l.details)} · By ${UI.esc(l.actor)}</div>
              </div>
              <span class="font-mono text-mono-sm text-light-on-surface-variant shrink-0">${UI.esc(l.timestamp)}</span>
            </div>
          `).join('')}
        </div>
      ` : UI.emptyState({ title: 'No activity logged' });
    }

    UI.openDrawer({
      title: `${m.membershipId} — ${m.memberName}`,
      subtitle: `${m.planName} · Contact ID: ${m.contactId}`,
      width: 'max-w-4xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">${UI.statusBadge(m.membershipStatus)} ${UI.statusBadge(m.paymentStatus)}</div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="window.SCUI.closeDrawer(); window.SCMemberships.openRenewModal('${UI.esc(m.membershipId)}')" class="px-2.5 py-1 rounded bg-light-primary text-light-on-primary text-label-sm">Renew</button>
              <button type="button" onclick="window.SCUI.closeDrawer(); window.SCMemberships.openChangePlanModal('${UI.esc(m.membershipId)}')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm">Upgrade / Downgrade</button>
              ${m.membershipStatus === 'Suspended'
          ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCMemberships.reactivateMembership('${UI.esc(m.membershipId)}')" class="px-2.5 py-1 rounded bg-light-success-container text-light-on-success-container text-label-sm">Reactivate</button>`
          : `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCMemberships.openSuspendModal('${UI.esc(m.membershipId)}')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm">Suspend</button>`}
              ${m.membershipStatus !== 'Cancelled'
          ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCMemberships.openCancelModal('${UI.esc(m.membershipId)}')" class="px-2.5 py-1 rounded border border-red-200 text-light-error text-label-sm">Cancel</button>` : ''}
            </div>
          </div>
          ${UI.tabs({ items: tabs.map((t) => ({ id: t, label: t })), activeId: state.drawerTab, onChange: 'window.SCMemberships._switchDrawerTab' })}
          <div>${tabHtml}</div>
        </div>
      `,
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })
    });
  }

  function _switchDrawerTab(tab) {
    openDetailsDrawer(state.drawerMemId, tab);
  }

  /* =========================================================
   * SECTION 6: RENEWAL MANAGEMENT
   * ========================================================= */
  function openRenewModal(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    const activePlans = D.plans.filter((p) => p.status === 'Active');
    const curPlan = activePlans.find((p) => p.planId === m.planId) || activePlans[0];
    const afterExpiryStart = addDays(m.endDate, 2); // day after m.endDate

    UI.openModal({
      title: `Renew Membership — ${m.memberName}`,
      subtitle: `Current: ${m.membershipId} (${m.planName}, ends ${m.endDate}) · Preserves full history`,
      bodyHtml: `
        <form id="mm-renew-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">
            ${UI.selectInput({ id: 'rn-plan', label: 'Renewal Plan', value: curPlan.planId, options: activePlans.map((p) => ({ value: p.planId, label: `${p.planName} (${D.formatCurrency(p.price)} / ${p.duration})` })), onchange: 'window.SCMemberships._syncRenewFields()' })}
          </div>
          <div class="sm:col-span-2">
            ${UI.selectInput({ id: 'rn-rule', label: 'Renewal Start Rule', value: 'after', options: [{ value: 'after', label: 'Start after existing membership expires' }, { value: 'immediate', label: 'Start immediately (Today)' }, { value: 'manual', label: 'Manual custom dates' }], onchange: 'window.SCMemberships._syncRenewFields()' })}
          </div>
          ${UI.datePicker({ id: 'rn-start', label: 'New Start Date', value: afterExpiryStart, required: true })}
          ${UI.datePicker({ id: 'rn-end', label: 'New End Date', value: addDays(afterExpiryStart, curPlan.durationDays || 30), required: true })}
          ${UI.formInput({ id: 'rn-price', label: 'Renewal Amount (INR)', type: 'number', value: curPlan.price, readonly: !isAdminRole() })}
          ${UI.formInput({ id: 'rn-disc', label: 'Renewal Discount (INR)', type: 'number', min: 0, value: 0 })}
          ${UI.formInput({ id: 'rn-paid', label: 'Amount Paid Now', type: 'number', min: 0, value: curPlan.price })}
          ${UI.selectInput({ id: 'rn-mode', label: 'Payment Mode', options: ['UPI', 'Card', 'Bank Transfer', 'NEFT', 'Cash'] })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Renewal', icon: 'autorenew', onclick: `window.SCMemberships.confirmRenew('${UI.esc(memId)}')` })}
      `
    });
    document.getElementById('rn-start')?.addEventListener('change', () => {
      const pid = document.getElementById('rn-plan').value;
      const plan = D.plans.find((p) => p.planId === pid);
      if (plan) document.getElementById('rn-end').value = addDays(document.getElementById('rn-start').value, plan.durationDays || 30);
    });
  }

  function _syncRenewFields() {
    const D = window.SCData;
    const pid = document.getElementById('rn-plan').value;
    const plan = D.plans.find((p) => p.planId === pid);
    const rule = document.getElementById('rn-rule').value;
    if (!plan) return;
    document.getElementById('rn-price').value = plan.price;
    document.getElementById('rn-paid').value = plan.price;
    const m = D.memberships.find((x) => x.membershipId === state.drawerMemId) || D.memberships[0];
    if (rule === 'immediate') {
      document.getElementById('rn-start').value = D.TODAY;
      document.getElementById('rn-end').value = addDays(D.TODAY, plan.durationDays || 30);
    } else if (rule === 'after' && m) {
      const s = addDays(m.endDate, 2);
      document.getElementById('rn-start').value = s;
      document.getElementById('rn-end').value = addDays(s, plan.durationDays || 30);
    }
  }

  function confirmRenew(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    const form = document.getElementById('mm-renew-form');
    if (!m || !form.reportValidity()) return;

    const newStart = document.getElementById('rn-start').value;
    const newEnd = document.getElementById('rn-end').value;
    if (newEnd < newStart) return UI.toast('Invalid renewal dates: End Date must be after Start Date.', 'error');

    const pid = document.getElementById('rn-plan').value;
    const plan = D.plans.find((p) => p.planId === pid);
    const price = Number(document.getElementById('rn-price').value || 0);
    const disc = Number(document.getElementById('rn-disc').value || 0);
    const net = Math.max(0, price - disc);
    const paid = Number(document.getElementById('rn-paid').value || 0);
    const mode = document.getElementById('rn-mode').value;

    m.renewalHistory = m.renewalHistory || [];
    m.renewalHistory.unshift({
      prevMembershipId: m.membershipId,
      renewalDate: D.TODAY,
      prevExpiryDate: m.endDate,
      newStartDate: newStart,
      newEndDate: newEnd,
      renewedPlan: plan.planName,
      renewalAmount: net
    });

    m.planId = plan.planId;
    m.planName = plan.planName;
    m.membershipType = plan.membershipType;
    m.durationLabel = plan.duration;
    m.startDate = newStart;
    m.endDate = newEnd;
    m.netAmount = net;
    m.paidAmount = paid;
    m.outstandingAmount = Math.max(0, net - paid);
    m.paymentStatus = m.outstandingAmount === 0 ? 'Paid' : (paid > 0 ? 'Partial' : 'Pending');
    m.membershipStatus = computeEffectiveStatus(m);
    m.activityLog.unshift({
      timestamp: `${D.TODAY} 15:20`,
      action: 'Membership Renewed',
      details: `Renewed ${plan.planName} (${newStart} → ${newEnd}) for ${D.formatCurrency(net)}`,
      actor: D.currentUser.fullName
    });

    const invNo = 'INV-2026-' + (100 + D.invoices.length);
    D.invoices.unshift({
      invoiceNo: invNo,
      contactId: m.contactId,
      memberName: m.memberName,
      invoiceDate: D.TODAY,
      dueDate: addDays(D.TODAY, 7),
      category: plan.membershipType === 'Residential' ? 'Accommodation Charges' : 'Membership Fee',
      amount: net,
      paidAmount: paid,
      outstandingAmount: m.outstandingAmount,
      paymentStatus: m.paymentStatus,
      paymentMethod: paid > 0 ? mode : 'Pending',
      type: 'Invoice',
      lineItems: [{ label: `Renewal: ${plan.planName} (${m.membershipId})`, category: 'Membership Fee', amount: net }]
    });
    if (paid > 0) {
      D.paymentTransactions.unshift({
        txId: 'TXN-' + (901 + D.paymentTransactions.length),
        invoiceNo: invNo,
        contactId: m.contactId,
        memberName: m.memberName,
        date: D.TODAY,
        time: '15:20',
        amount: paid,
        type: 'Payment',
        status: 'Success',
        method: mode,
        serviceCategory: plan.membershipType === 'Residential' ? 'Residential Accommodation' : 'Day Care Membership'
      });
    }

    UI.closeModal();
    UI.toast(`Renewed ${m.memberName} (${m.membershipId})`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * SECTION 7: UPGRADE & DOWNGRADE
   * ========================================================= */
  function openChangePlanModal(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    const activePlans = D.plans.filter((p) => p.status === 'Active' && p.planId !== m.planId);
    const defaultTarget = activePlans[0];

    UI.openModal({
      title: `Upgrade / Downgrade Plan — ${m.memberName}`,
      subtitle: `Membership ${m.membershipId} · Current: ${m.planName} (${D.formatCurrency(m.netAmount)})`,
      size: 'lg',
      bodyHtml: `
        <form id="mm-chg-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'cp-new', label: 'Select New Plan', options: activePlans.map((p) => ({ value: p.planId, label: `${p.planName} (${D.formatCurrency(p.price)} / ${p.duration})` })), onchange: `window.SCMemberships._syncChangePlan('${UI.esc(memId)}')` })}
          <div id="cp-compare" class="grid grid-cols-2 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3 text-body-sm"></div>
          <div class="grid grid-cols-2 gap-gutter-md">
            ${UI.datePicker({ id: 'cp-date', label: 'Effective Date', value: D.TODAY, required: true })}
            ${UI.formInput({ id: 'cp-adj', label: 'Prorated Adjustment (INR)', type: 'number', value: defaultTarget ? defaultTarget.price - m.netAmount : 0 })}
          </div>
          ${UI.textArea({ id: 'cp-reason', label: 'Reason for Plan Change', required: true, rows: 2, placeholder: 'e.g., Added physiotherapy & personal care support...' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Apply Plan Change', icon: 'swap_horiz', onclick: `window.SCMemberships.confirmChangePlan('${UI.esc(memId)}')` })}
      `
    });
    _syncChangePlan(memId);
  }

  function _syncChangePlan(memId) {
    const D = window.SCData;
    const m = D.memberships.find((x) => x.membershipId === memId);
    const pid = document.getElementById('cp-new')?.value;
    const np = D.plans.find((p) => p.planId === pid);
    if (!m || !np) return;
    const diff = np.price - m.netAmount;
    const remaining = Math.max(1, daysBetween(D.TODAY, m.endDate));
    const prorated = Math.round((diff * remaining) / Math.max(1, m.durationDays || 30));
    document.getElementById('cp-adj').value = prorated;
    const comp = document.getElementById('cp-compare');
    if (comp) {
      comp.innerHTML = `
        <div><span class="text-[11px] uppercase text-light-on-surface-variant block">Current Plan</span><strong>${window.SCUI.esc(m.planName)}</strong><div>${D.formatCurrency(m.netAmount)}</div></div>
        <div><span class="text-[11px] uppercase text-light-on-surface-variant block">New Plan (${diff >= 0 ? 'Upgrade' : 'Downgrade'})</span><strong class="text-light-primary">${window.SCUI.esc(np.planName)}</strong><div>${D.formatCurrency(np.price)} (${diff >= 0 ? '+' : ''}${D.formatCurrency(diff)})</div></div>
      `;
    }
  }

  function confirmChangePlan(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    const form = document.getElementById('mm-chg-form');
    if (!m || !form.reportValidity()) return;

    const pid = document.getElementById('cp-new').value;
    const np = D.plans.find((p) => p.planId === pid);
    const adj = Number(document.getElementById('cp-adj').value || 0);
    const effDate = document.getElementById('cp-date').value;
    const reason = document.getElementById('cp-reason').value.trim();
    const changeType = np.price >= m.netAmount ? 'Upgrade' : 'Downgrade';

    m.planChangeHistory = m.planChangeHistory || [];
    m.planChangeHistory.unshift({
      date: D.TODAY,
      type: changeType,
      fromPlan: m.planName,
      toPlan: np.planName,
      priceDiff: np.price - m.netAmount,
      adjustmentAmount: adj,
      effectiveDate: effDate,
      reason
    });

    m.planId = np.planId;
    m.planName = np.planName;
    m.membershipType = np.membershipType;
    m.includedServicesSnapshot = [...np.includedServices];
    m.netAmount = Math.max(0, m.netAmount + adj);
    if (adj > 0) {
      m.outstandingAmount += adj;
      m.paymentStatus = 'Partial';
    }
    m.activityLog.unshift({
      timestamp: `${D.TODAY} 15:22`,
      action: `Plan ${changeType}d`,
      details: `${m.planChangeHistory[0].fromPlan} → ${np.planName} (Adjustment ${D.formatCurrency(adj)}). Reason: ${reason}`,
      actor: D.currentUser.fullName
    });

    UI.closeModal();
    UI.toast(`${changeType}d ${m.memberName} to ${np.planName}`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * SECTION 8: SUSPENSION & CANCELLATION (Role-checked + Confirm)
   * ========================================================= */
  function openSuspendModal(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    UI.openModal({
      title: `Suspend Membership — ${m.memberName}`,
      subtitle: `Temporarily pause ${m.membershipId} (${m.planName})`,
      bodyHtml: `
        <form id="mm-susp-form" class="flex flex-col gap-gutter-md">
          <div class="grid grid-cols-2 gap-gutter-md">
            ${UI.datePicker({ id: 'sp-start', label: 'Suspension Start Date', value: D.TODAY, required: true })}
            ${UI.datePicker({ id: 'sp-react', label: 'Expected Reactivation Date', value: addDays(D.TODAY, 15), required: true })}
          </div>
          ${UI.textArea({ id: 'sp-reason', label: 'Reason for Suspension', required: true, rows: 2 })}
          <label class="inline-flex items-center gap-2 text-body-sm">
            <input id="sp-extend" type="checkbox" checked class="rounded border-light-outline text-light-primary" />
            Extend membership end date by paused duration upon reactivation
          </label>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Suspend Membership', icon: 'pause_circle', onclick: `window.SCMemberships.confirmSuspend('${UI.esc(memId)}')` })}
      `
    });
  }

  function confirmSuspend(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    const form = document.getElementById('mm-susp-form');
    if (!m || !form.reportValidity()) return;

    const startDate = document.getElementById('sp-start').value;
    const expectedReactivationDate = document.getElementById('sp-react').value;
    const reason = document.getElementById('sp-reason').value.trim();
    const extendValidity = document.getElementById('sp-extend').checked;

    UI.confirmDialog({
      title: `Confirm Suspension (${memId})`,
      message: `Pause ${m.memberName}'s membership starting ${startDate}?`,
      confirmLabel: 'Confirm Suspend',
      onConfirm: () => {
        m.membershipStatus = 'Suspended';
        m.suspensionHistory = m.suspensionHistory || [];
        m.suspensionHistory.unshift({ startDate, expectedReactivationDate, extendValidity, reason });
        m.activityLog.unshift({
          timestamp: `${D.TODAY} 15:24`,
          action: 'Membership Suspended',
          details: `Paused from ${startDate} to ${expectedReactivationDate}. Extend validity: ${extendValidity ? 'Yes' : 'No'}. Reason: ${reason}`,
          actor: D.currentUser.fullName
        });
        UI.closeModal();
        UI.toast(`Suspended ${m.memberName}'s membership`, 'warning');
        window.SCApp.refresh();
      }
    });
  }

  function reactivateMembership(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    UI.confirmDialog({
      title: `Reactivate Membership (${memId})`,
      message: `Resume ${m.memberName}'s "${m.planName}" today?`,
      confirmLabel: 'Reactivate',
      onConfirm: () => {
        const lastSusp = (m.suspensionHistory || [])[0];
        if (lastSusp && lastSusp.extendValidity) {
          const pausedDays = Math.max(1, daysBetween(lastSusp.startDate, D.TODAY));
          m.endDate = addDays(m.endDate, pausedDays + 1);
        }
        m.membershipStatus = 'Active';
        m.membershipStatus = computeEffectiveStatus(m);
        m.activityLog.unshift({
          timestamp: `${D.TODAY} 15:25`,
          action: 'Membership Reactivated',
          details: `Resumed membership; current end date ${m.endDate}`,
          actor: D.currentUser.fullName
        });
        UI.toast(`Reactivated ${m.memberName}'s membership`);
        window.SCApp.refresh();
      }
    });
  }

  function openCancelModal(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    if (!isAdminRole()) {
      return UI.toast('Role-based Access Control: Only Owner / Admin can cancel memberships or issue refunds.', 'error');
    }
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;

    const remDays = Math.max(0, daysBetween(D.TODAY, m.endDate));
    const estRefund = m.paidAmount > 0 ? Math.round((m.paidAmount * remDays) / Math.max(1, m.durationDays || 30)) : 0;

    UI.openModal({
      title: `Cancel Membership — ${m.memberName}`,
      subtitle: `${m.membershipId} · Paid: ${D.formatCurrency(m.paidAmount)} · Estimated prorated refund eligibility: ${D.formatCurrency(estRefund)}`,
      bodyHtml: `
        <form id="mm-cancel-form" class="flex flex-col gap-gutter-md">
          ${UI.datePicker({ id: 'cn-date', label: 'Cancellation Date', value: D.TODAY, required: true })}
          ${UI.textArea({ id: 'cn-reason', label: 'Cancellation Reason', required: true, rows: 2 })}
          <div class="grid grid-cols-2 gap-gutter-md">
            ${UI.formInput({ id: 'cn-refund', label: 'Refund Amount (INR)', type: 'number', min: 0, max: m.paidAmount, value: estRefund })}
            ${UI.selectInput({ id: 'cn-refstat', label: 'Refund Status', options: estRefund > 0 ? ['Processed', 'Pending Refund', 'Not Applicable'] : ['Not Applicable', 'Pending Refund'] })}
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Back', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Cancel Membership', icon: 'cancel', onclick: `window.SCMemberships.confirmCancel('${UI.esc(memId)}')` })}
      `
    });
  }

  function confirmCancel(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    const form = document.getElementById('mm-cancel-form');
    if (!m || !form.reportValidity()) return;

    const cancellationDate = document.getElementById('cn-date').value;
    const reason = document.getElementById('cn-reason').value.trim();
    const refundAmount = Number(document.getElementById('cn-refund').value || 0);
    const refundStatus = document.getElementById('cn-refstat').value;

    UI.confirmDialog({
      title: `Terminate Membership (${memId})?`,
      message: `This will permanently mark ${m.memberName}'s membership as Cancelled${refundAmount > 0 ? ` and log a ${D.formatCurrency(refundAmount)} refund` : ''}.`,
      confirmLabel: 'Confirm Cancellation',
      tone: 'danger',
      onConfirm: () => {
        m.membershipStatus = 'Cancelled';
        m.cancellationHistory = { cancellationDate, reason, refundEligible: refundAmount > 0, refundAmount, refundStatus };
        m.activityLog.unshift({
          timestamp: `${D.TODAY} 15:26`,
          action: 'Membership Cancelled',
          details: `Cancelled on ${cancellationDate}. Refund: ${D.formatCurrency(refundAmount)} (${refundStatus}). Reason: ${reason}`,
          actor: D.currentUser.fullName
        });
        if (refundAmount > 0) {
          D.paymentTransactions.unshift({
            txId: 'TXN-' + (901 + D.paymentTransactions.length),
            invoiceNo: 'REF-' + m.membershipId,
            contactId: m.contactId,
            memberName: m.memberName,
            date: D.TODAY,
            time: '15:26',
            amount: refundAmount,
            type: 'Refund',
            status: 'Refunded',
            method: 'Bank Transfer',
            serviceCategory: 'Other Charges'
          });
        }
        UI.closeModal();
        UI.toast(`Cancelled ${m.membershipId}`, 'warning');
        window.SCApp.refresh();
      }
    });
  }

  function handleMembershipAction(memId, action) {
    if (!action) return;
    state.drawerMemId = memId;
    if (action === 'renew') return openRenewModal(memId);
    if (action === 'changePlan') return openChangePlanModal(memId);
    if (action === 'suspend') return openSuspendModal(memId);
    if (action === 'reactivate') return reactivateMembership(memId);
    if (action === 'cancel') return openCancelModal(memId);
    if (action === 'notify') return openNotificationModal(memId, 'Membership Reminder');
  }

  /* Navigation & State Setters */
  function setSectionState(s) { state.mainSection = s; }
  function setSection(s) {
    state.mainSection = s;
    const targetHash = s === 'plans' ? '#membership-plans' : '#memberships';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      window.SCApp.refresh();
    }
  }
  function setRole(r) { state.role = r; window.SCApp.refresh(); }
  function setExpiringThreshold(d) { state.expiringThresholdDays = Number(d); window.SCApp.refresh(); }
  function setDatePreset(p) { state.datePreset = p; window.SCApp.refresh(); }
  function toggleAnalytics() { state.showAnalytics = !state.showAnalytics; window.SCApp.refresh(); }
  function toggleAlertsPanel() { state.showAlertsPanel = !state.showAlertsPanel; window.SCApp.refresh(); }
  function setPlanView(v) { state.planView = v; window.SCApp.refresh(); }
  function setPlanPage(p) { state.planPage = p; window.SCApp.refresh(); }
  function setMemPage(p) { state.memPage = p; window.SCApp.refresh(); }
  function filterByStatus(st) {
    state.mainSection = 'memberships';
    state.memStatusFilter = st;
    state.memPage = 1;
    if (window.location.hash !== '#memberships') {
      window.location.hash = '#memberships';
    } else {
      window.SCApp.refresh();
    }
  }
  function navigateToSection(section, status = '') {
    state.mainSection = section;
    if (status === 'Upcoming Renewals') state.memStatusFilter = 'Expiring Soon';
    else state.memStatusFilter = status === 'All' ? '' : status;
    const targetHash = section === 'plans' ? '#membership-plans' : '#memberships';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      window.SCApp.refresh();
    }
  }

  return {
    render,
    bindEvents,
    setSectionState,
    setSection,
    setRole,
    setExpiringThreshold,
    setDatePreset,
    toggleAnalytics,
    toggleAlertsPanel,
    setPlanView,
    setPlanPage,
    setMemPage,
    filterByStatus,
    navigateToSection,
    viewPlanModal,
    openPlanModal,
    savePlan,
    handlePlanAction,
    _genPlanCode,
    _syncPlanDuration,
    _calcPlanFinal,
    _addCustomService,
    _removeCustomService,
    openAssignModal,
    _syncAssignCitizen,
    _syncAssignPlan,
    _syncAssignDates,
    confirmAssign,
    openDetailsDrawer,
    _switchDrawerTab,
    openRenewModal,
    _syncRenewFields,
    confirmRenew,
    openChangePlanModal,
    _syncChangePlan,
    confirmChangePlan,
    openSuspendModal,
    confirmSuspend,
    reactivateMembership,
    openCancelModal,
    confirmCancel,
    handleMembershipAction,
    openNotificationModal,
    confirmSendNotification
  };
})();
