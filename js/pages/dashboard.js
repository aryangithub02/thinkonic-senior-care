/**
 * Ping — Senior Care Dashboard
 * Mirrors the exact parent Ping Dashboard layout, alignment, typography, and card rhythm
 * while delivering full Citizen, Membership, Revenue, Lead, and Operations analytics.
 */
window.SCDashboard = (function () {
  const state = {
    preset: 'Today', // Today | This Week | This Month | This Quarter | This Year | Custom Range
    customStart: window.SCData.shiftDays(-30),
    customEnd: window.SCData.TODAY,
    analyticsTab: 'Citizens', // Citizens | Payments | Leads
    citizenGranularity: 'Monthly',
    revenueGranularity: 'Monthly',
    leadGranularity: 'Monthly',
    lastUpdated: window.SCData.formatDisplayTimestamp(),
    uiState: 'normal' // normal | loading | error
  };

  const STATUS_COLORS = {
    Active: '#10B981',
    Paid: '#10B981',
    Converted: '#10B981',
    Present: '#10B981',
    Expired: '#EF4444',
    Overdue: '#EF4444',
    Lost: '#EF4444',
    Absent: '#EF4444',
    Suspended: '#F59E0B',
    Pending: '#F59E0B',
    'Follow-up': '#F59E0B',
    'Partially Paid': '#8B5CF6',
    Cancelled: '#6B7280',
    New: '#0EA5E9',
    Contacted: '#6366F1',
    Qualified: '#5B21B6',
    'Checked Out': '#5B21B6'
  };

  function getDateWindow() {
    const D = window.SCData;
    const today = D.TODAY;
    const [yr, mo] = today.split('-').map(Number);
    if (state.preset === 'Today') {
      const yesterday = D.shiftDays(-1, today);
      return { start: today, end: today, prevStart: yesterday, prevEnd: yesterday, label: 'today' };
    }
    if (state.preset === 'This Week') {
      const start = D.shiftDays(-6, today);
      return { start, end: today, prevStart: D.shiftDays(-13, today), prevEnd: D.shiftDays(-7, today), label: 'this week' };
    }
    if (state.preset === 'This Month') {
      const start = `${yr}-${String(mo).padStart(2, '0')}-01`;
      const prevStartDt = new Date(yr, mo - 2, 1);
      const prevEndDt = new Date(yr, mo - 1, 0);
      return { start, end: today, prevStart: D.formatYMD(prevStartDt), prevEnd: D.formatYMD(prevEndDt), label: 'this month' };
    }
    if (state.preset === 'This Quarter') {
      const qStartMonth = Math.floor((mo - 1) / 3) * 3;
      const qStart = new Date(yr, qStartMonth, 1);
      const prevQStart = new Date(yr, qStartMonth - 3, 1);
      const prevQEnd = new Date(yr, qStartMonth, 0);
      return { start: D.formatYMD(qStart), end: today, prevStart: D.formatYMD(prevQStart), prevEnd: D.formatYMD(prevQEnd), label: 'this quarter' };
    }
    if (state.preset === 'This Year') {
      return { start: `${yr}-01-01`, end: today, prevStart: `${yr - 1}-01-01`, prevEnd: `${yr - 1}-12-31`, label: 'this year' };
    }
    const s = state.customStart || D.shiftDays(-30, today);
    const e = state.customEnd || today;
    return { start: s, end: e, prevStart: D.shiftDays(-60, today), prevEnd: D.shiftDays(-31, today), label: `${s} to ${e}` };
  }

  function inRange(dateStr, start, end) {
    return Boolean(dateStr && dateStr >= start && dateStr <= end);
  }

  function pctChange(curr, prev) {
    if (prev === 0 && curr === 0) return { text: '0% vs prev', up: true };
    if (prev === 0) return { text: '+100% vs prev', up: true };
    const diff = Math.round(((curr - prev) / prev) * 100);
    return { text: `${diff >= 0 ? '+' : ''}${diff}% vs prev`, up: diff >= 0 };
  }

  function buildTimeSeries(items, dateField, valueFn, granularity) {
    const D = window.SCData;
    const today = D.TODAY;
    if (granularity === 'Daily') {
      const days = Array.from({ length: 7 }, (_, i) => D.shiftDays(i - 6, today));
      return {
        labels: days.map((d) => {
          const dt = new Date(`${d}T00:00:00`);
          return `${String(dt.getDate()).padStart(2, '0')} ${dt.toLocaleString('en-GB', { month: 'short' })}`;
        }),
        data: days.map((d) => items.filter((i) => i[dateField] === d).reduce((s, i) => s + valueFn(i), 0))
      };
    }
    if (granularity === 'Weekly') {
      const weeks = Array.from({ length: 4 }, (_, idx) => {
        const endOffset = (idx - 3) * 7;
        return {
          label: `Wk ${idx + 1}`,
          start: D.shiftDays(endOffset - 6, today),
          end: D.shiftDays(endOffset, today)
        };
      });
      return {
        labels: weeks.map((w) => w.label),
        data: weeks.map((w) => items.filter((i) => inRange(i[dateField], w.start, w.end)).reduce((s, i) => s + valueFn(i), 0))
      };
    }
    const [yr, mo] = today.split('-').map(Number);
    const months = Array.from({ length: 6 }, (_, idx) => {
      const dt = new Date(yr, mo - 6 + idx, 1);
      return {
        label: dt.toLocaleString('en-GB', { month: 'short' }),
        prefix: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      };
    });
    return {
      labels: months.map((m) => m.label),
      data: months.map((m) => items.filter((i) => String(i[dateField] || '').startsWith(m.prefix)).reduce((s, i) => s + valueFn(i), 0))
    };
  }

  function granularityToggle(activeVal, handlerName) {
    return `
      <div class="inline-flex rounded bg-light-surface-container-low border border-light-outline-variant p-0.5 gap-0.5">
        ${['Daily', 'Weekly', 'Monthly'].map((g) => `
          <button type="button" onclick="${handlerName}('${g}')"
            class="px-2 py-0.5 rounded-sm font-label text-label-sm transition-colors ${activeVal === g ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant' : 'text-light-on-surface-variant hover:text-light-on-surface'}">${g}</button>
        `).join('')}
      </div>
    `;
  }

  function chartCard({ title, subtitle = '', headerRight = '', bodyHtml }) {
    return `
      <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="font-title text-title-md text-light-on-surface">${window.SCUI.esc(title)}</h3>
            ${subtitle ? `<p class="font-body text-body-sm text-light-on-surface-variant">${window.SCUI.esc(subtitle)}</p>` : ''}
          </div>
          ${headerRight}
        </div>
        <div>${bodyHtml}</div>
      </article>
    `;
  }

  function getTimeGreeting() {
    const hour = new Date().getHours();
    const name = window.SCData.currentUser?.firstName || 'Demo';
    let salutation = 'Good morning';
    if (hour >= 12 && hour < 17) salutation = 'Good afternoon';
    else if (hour >= 17 && hour < 21) salutation = 'Good evening';
    else if (hour >= 21 || hour < 5) salutation = 'Good night';
    return `${salutation}, ${name}`;
  }

  function render() {
    const D = window.SCData;
    const UI = window.SCUI;
    const C = window.SCCharts;
    const win = getDateWindow();

    /* ----------------------------------------------------------
     * HEADER — Matches Parent Ping Dashboard Header Exactly
     * ---------------------------------------------------------- */
    const presets = ['Today', 'This Week', 'This Month', 'This Quarter', 'This Year', 'Custom Range'];
    const headerActions = `
      <div role="tablist" aria-label="Dashboard timeframe" class="inline-flex flex-wrap items-center rounded bg-light-surface-container-low border border-light-outline-variant p-1 gap-gutter-xs">
        ${presets.map((p) => {
          const active = state.preset === p;
          return `
            <button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" onclick="window.SCDashboard.setPreset('${p}')"
              class="rounded-sm px-gutter-md py-1 font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                active
                  ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }">
              <span>${p === 'Custom Range' ? 'Custom' : p}</span>
            </button>
          `;
        }).join('')}
      </div>
      <button type="button" onclick="window.SCDashboard.refreshData()" title="Refresh dashboard"
        class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-1.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low transition-colors">
        <span class="material-symbols-outlined text-[16px] text-light-on-surface-variant">refresh</span>
        <span>Refresh</span>
      </button>
    `;

    const headerHtml = UI.pageHeader({
      title: getTimeGreeting(),
      description: `Senior Care overview (${win.label}) · Updated ${state.lastUpdated}`,
      actionsHtml: headerActions
    });

    const customDateBar = state.preset === 'Custom Range' ? `
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-sm">
        <div class="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
          <span class="material-symbols-outlined text-[16px]">date_range</span>
          <span>Custom Date Range:</span>
          <input type="date" value="${UI.esc(state.customStart)}" aria-label="Start date" onchange="window.SCDashboard.setCustomDates(this.value, null)" class="rounded border border-light-outline-variant px-2 py-1 text-body-sm text-light-on-surface" />
          <span>to</span>
          <input type="date" value="${UI.esc(state.customEnd)}" aria-label="End date" onchange="window.SCDashboard.setCustomDates(null, this.value)" class="rounded border border-light-outline-variant px-2 py-1 text-body-sm text-light-on-surface" />
        </div>
        <span class="font-body text-label-sm text-light-on-surface-variant">Sample UI prototype data</span>
      </div>
    ` : '';

    if (state.uiState === 'loading') {
      return `
        ${headerHtml}
        ${customDateBar}
        ${UI.loadingState('Refreshing Senior Care dashboard metrics...')}
      `;
    }

    if (state.uiState === 'error') {
      return `
        ${headerHtml}
        ${customDateBar}
        <div class="rounded-md bg-light-surface-container-lowest border border-red-200 p-gutter-xl flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-start gap-3">
            <span class="material-symbols-outlined text-[22px] text-light-error">error_outline</span>
            <div>
              <h3 class="font-title text-title-md text-light-error">Unable to load Senior Care metrics</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">Prototype error state preview. Click Retry to restore live sample data.</p>
            </div>
          </div>
          ${UI.btnPrimary({ label: 'Retry', icon: 'refresh', onclick: "window.SCDashboard.setUiState('normal')" })}
        </div>
      `;
    }

    /* ----------------------------------------------------------
     * CORE METRIC CALCULATIONS (No Double-Counting)
     * ---------------------------------------------------------- */
    const uniqueCitizens = D.members;
    const totalCitizens = uniqueCitizens.length;
    const activeMembersList = uniqueCitizens.filter((m) => ['Active', 'Expiring Soon'].includes(m.membershipStatus));
    const inactiveMembersList = uniqueCitizens.filter((m) => ['Expired', 'Suspended', 'Cancelled', 'Inactive'].includes(m.membershipStatus));
    const newRegsCurr = uniqueCitizens.filter((m) => inRange(m.joinDate, win.start, win.end)).length;
    const newRegsPrev = uniqueCitizens.filter((m) => inRange(m.joinDate, win.prevStart, win.prevEnd)).length;
    const regTrend = pctChange(newRegsCurr, newRegsPrev);
    const dayCareCount = uniqueCitizens.filter((m) => m.memberType === 'Day Care').length;
    const residentialCount = uniqueCitizens.filter((m) => m.memberType === 'Residential').length;

    const todayAtt = D.attendance.filter((a) => a.date === D.TODAY);
    const presentTodayIds = new Set(todayAtt.filter((a) => a.status === 'Present' || a.status === 'Late').map((a) => a.contactId));
    const absentTodayIds = new Set(todayAtt.filter((a) => a.status === 'Absent').map((a) => a.contactId));

    const leadsCurr = D.leads.filter((l) => inRange(l.enquiryDate, win.start, win.end));
    const leadsPrev = D.leads.filter((l) => inRange(l.enquiryDate, win.prevStart, win.prevEnd));
    const leadTrend = pctChange(leadsCurr.length, leadsPrev.length);
    const convertedLeadsCurr = leadsCurr.filter((l) => l.leadStatus === 'Converted').length;

    const successTxCurr = D.paymentTransactions.filter((t) => t.type === 'Payment' && t.status === 'Success' && inRange(t.date, win.start, win.end));
    const successTxPrev = D.paymentTransactions.filter((t) => t.type === 'Payment' && t.status === 'Success' && inRange(t.date, win.prevStart, win.prevEnd));
    const todayTxTotal = D.paymentTransactions.filter((t) => t.type === 'Payment' && t.status === 'Success' && t.date === D.TODAY).reduce((s, t) => s + t.amount, 0);
    const totalRevenueCurr = successTxCurr.reduce((s, t) => s + t.amount, 0);
    const totalRevenuePrev = successTxPrev.reduce((s, t) => s + t.amount, 0);
    const revTrend = pctChange(totalRevenueCurr, totalRevenuePrev);
    const refundsCurr = D.paymentTransactions.filter((t) => t.type === 'Refund' && inRange(t.date, win.start, win.end));
    const refundsTotal = refundsCurr.reduce((s, t) => s + t.amount, 0);

    const pendingInvs = D.invoices.filter((i) => i.outstandingAmount > 0 && i.dueDate >= D.TODAY && i.paymentStatus !== 'Overdue');
    const overdueInvs = D.invoices.filter((i) => i.outstandingAmount > 0 && (i.dueDate < D.TODAY || i.paymentStatus === 'Overdue'));
    const pendingAmt = pendingInvs.reduce((s, i) => s + i.outstandingAmount, 0);
    const overdueAmt = overdueInvs.reduce((s, i) => s + i.outstandingAmount, 0);
    const totalOutstandingAll = pendingAmt + overdueAmt;
    const outstandingInvCount = D.invoices.filter((i) => i.outstandingAmount > 0).length;

    const expiringMemberships = D.memberships.filter((m) => ['Active', 'Expiring Soon'].includes(m.membershipStatus) && m.endDate <= '2026-12-20');
    const newMembershipsCurr = D.memberships.filter((m) => inRange(m.startDate, win.start, win.end)).length;
    const specialAttentionMembers = D.members.filter((m) => m.specialAttention);
    const upcomingActivitiesList = D.activities.filter((a) => a.date >= D.TODAY && (a.status === 'Scheduled' || a.status === 'In Progress'));

    /* ----------------------------------------------------------
     * ROW 1: TOP 3 SUMMARY CARDS (Exact Parent Website Style)
     * ---------------------------------------------------------- */
    const row1Html = `
      <section aria-label="Primary Senior Care overview" class="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <button type="button" onclick="window.SCMembers.navigateDirectory({})"
          class="text-left h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-light-primary/40 transition-colors">
          <div class="flex flex-col gap-gutter-sm">
            <span class="font-body text-body-sm text-light-on-surface-variant">Total Registered Members</span>
            <span class="font-headline text-headline-lg text-light-on-surface tabular-nums">${totalCitizens}</span>
          </div>
          <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">group</span>
            <span class="font-body text-body-sm">${dayCareCount} Day Care · ${residentialCount} Residential</span>
          </div>
        </button>

        <button type="button" onclick="window.SCSales.navigateMemberships('Active')"
          class="text-left h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-light-primary/40 transition-colors">
          <div class="flex flex-col gap-gutter-sm">
            <span class="font-body text-body-sm text-light-on-surface-variant">Active Members</span>
            <span class="font-headline text-headline-lg text-light-on-surface tabular-nums">${activeMembersList.length}</span>
          </div>
          <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">card_membership</span>
            <span class="font-body text-body-sm">${newMembershipsCurr} new memberships (${win.label})</span>
          </div>
        </button>

        <button type="button" onclick="window.SCSales.navigateLeads('')"
          class="text-left h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-light-primary/40 transition-colors">
          <div class="flex flex-col gap-gutter-sm">
            <span class="font-body text-body-sm text-light-on-surface-variant">New Memberships &amp; Leads</span>
            <span class="font-headline text-headline-lg text-light-on-surface tabular-nums">${newMembershipsCurr}</span>
          </div>
          <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">monitoring</span>
            <span class="font-body text-body-sm">${leadsCurr.length} total leads · ${convertedLeadsCurr} converted</span>
          </div>
        </button>
      </section>
    `;

    /* ----------------------------------------------------------
     * ROW 2: 4-COLUMN OPERATIONAL CARDS (Exact Parent Website Style)
     * ---------------------------------------------------------- */
    const row2Html = `
      <section aria-label="Senior Care operational and financial metrics" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
        <!-- Card 1: Members Present Today & Breakdown (Mirrors Total Patients Card) -->
        <article class="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div class="flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-gutter-sm">
              <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">how_to_reg</span>
                <span class="font-body text-body-sm">Members Present Today</span>
              </div>
              <span class="shrink-0 inline-flex items-center rounded-full bg-light-surface-container px-gutter-sm py-0.5 font-label text-label-sm text-light-on-secondary-container">Today</span>
            </div>

            <span class="font-headline text-headline-lg text-light-on-surface tabular-nums">${presentTodayIds.size}</span>

            <div class="grid grid-cols-3 gap-gutter-xs">
              <button type="button" onclick="window.SCMembers.navigateDirectory({ type: 'Day Care' })"
                class="rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-xs py-gutter-sm flex flex-col items-center gap-gutter-xs text-center hover:border-light-primary/40">
                <span class="material-symbols-outlined text-[16px] text-light-on-surface-variant" aria-hidden="true">wb_sunny</span>
                <span class="font-body text-body-md text-light-on-surface tabular-nums">${dayCareCount}</span>
                <span class="font-label text-label-sm text-light-on-surface-variant">Day Care</span>
              </button>
              <button type="button" onclick="window.SCMembers.navigateDirectory({ type: 'Residential' })"
                class="rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-xs py-gutter-sm flex flex-col items-center gap-gutter-xs text-center hover:border-light-primary/40">
                <span class="material-symbols-outlined text-[16px] text-light-on-surface-variant" aria-hidden="true">night_shelter</span>
                <span class="font-body text-body-md text-light-on-surface tabular-nums">${residentialCount}</span>
                <span class="font-label text-label-sm text-light-on-surface-variant">Residential</span>
              </button>
              <button type="button" onclick="window.SCMembers.navigateAttendance({ status: 'Absent' })"
                class="rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-xs py-gutter-sm flex flex-col items-center gap-gutter-xs text-center hover:border-light-primary/40">
                <span class="material-symbols-outlined text-[16px] text-light-on-surface-variant" aria-hidden="true">person_off</span>
                <span class="font-body text-body-md text-light-on-surface tabular-nums">${absentTodayIds.size}</span>
                <span class="font-label text-label-sm text-light-on-surface-variant">Absent</span>
              </button>
            </div>
          </div>

          <div class="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between">
            <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">group_add</span>
              <span class="font-body text-body-sm">New memberships</span>
            </div>
            <span class="font-body text-body-md text-light-on-surface tabular-nums">${newMembershipsCurr}</span>
          </div>
        </article>

        <!-- Card 2: Payments Recorded (Mirrors Payments Recorded Card) -->
        <button type="button" onclick="window.SCSales.navigateBilling('Paid')"
          class="text-left h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md hover:border-light-primary/40 transition-colors">
          <div class="flex items-center justify-between gap-gutter-sm">
            <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">credit_card</span>
              <span class="font-body text-body-sm">Payments Recorded</span>
            </div>
            <span class="shrink-0 inline-flex items-center rounded-full bg-light-success-container px-gutter-sm py-0.5 font-label text-label-sm text-light-on-success-container">${UI.esc(state.preset === 'Custom Range' ? 'Custom' : state.preset)}</span>
          </div>

          <span class="font-headline text-headline-lg text-light-success tabular-nums">${D.formatCurrency(totalRevenueCurr)}</span>

          <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">trending_up</span>
            <span class="font-body text-body-sm tabular-nums">${D.formatCurrency(todayTxTotal)} today · ${revTrend.text}</span>
          </div>
        </button>

        <!-- Card 3: Pending Payments (Mirrors Outstanding Card) -->
        <button type="button" onclick="window.SCSales.navigateBilling('__OUTSTANDING__')"
          class="text-left h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md hover:border-light-primary/40 transition-colors">
          <div class="flex items-center justify-between gap-gutter-sm">
            <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">warning</span>
              <span class="font-body text-body-sm">Pending Payments</span>
            </div>
            <span class="shrink-0 inline-flex items-center rounded-full bg-light-surface-container px-gutter-sm py-0.5 font-label text-label-sm text-light-on-secondary-container">${outstandingInvCount} invoices</span>
          </div>

          <span class="font-headline text-headline-lg text-light-error tabular-nums">${D.formatCurrency(totalOutstandingAll)}</span>

          <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">schedule</span>
            <span class="font-body text-body-sm tabular-nums">${D.formatCurrency(pendingAmt)} due · ${D.formatCurrency(overdueAmt)} overdue</span>
          </div>
        </button>

        <!-- Card 4: Memberships Expiring Soon (Mirrors Low Session Balance Card) -->
        <article class="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div class="flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-gutter-sm">
              <div class="flex items-center gap-gutter-sm text-light-on-surface-variant">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">warning</span>
                <span class="font-body text-body-sm">Memberships Expiring Soon</span>
              </div>
              <span class="shrink-0 inline-flex items-center rounded-full bg-light-surface-container px-gutter-sm py-0.5 font-label text-label-sm text-light-on-secondary-container tabular-nums">≤ 18 days</span>
            </div>

            <span class="font-headline text-headline-lg text-light-on-surface tabular-nums">${expiringMemberships.length}</span>

            <ul class="flex flex-col gap-gutter-sm">
              ${expiringMemberships.slice(0, 5).map((m) => `
                <li class="flex items-center justify-between gap-gutter-sm">
                  <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(m.contactId)}')" class="font-body text-body-sm text-light-on-surface hover:text-light-primary truncate text-left">${UI.esc(m.memberName)}</button>
                  <div class="flex items-center gap-gutter-xs shrink-0">
                    <span class="inline-flex items-center rounded-full bg-light-warning-container text-light-on-warning-container px-gutter-sm py-0.5 font-label text-label-sm">Renewal</span>
                    <span class="inline-flex items-center rounded-full bg-light-error-container text-light-on-error-container px-gutter-sm py-0.5 font-label text-label-sm tabular-nums">${UI.esc(m.endDate.slice(5))}</span>
                  </div>
                </li>
              `).join('')}
            </ul>
          </div>

          <button type="button" onclick="window.SCSales.navigateMemberships('Upcoming Renewals')" class="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline text-left">
            <span>View all renewals</span>
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </button>
        </article>
      </section>
    `;

    /* ----------------------------------------------------------
     * ROW 3: DAILY OPERATIONS STRIP (Exact Parent Strip Style)
     * ---------------------------------------------------------- */
    const checkInsToday = todayAtt.filter((a) => a.checkIn && a.duration !== 'Residential').length;
    const checkOutsToday = todayAtt.filter((a) => a.status === 'Checked Out').length;
    const upcomingActs = upcomingActivitiesList.length;
    const pendingTasks = D.careTasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length;
    const completedTasks = D.careTasks.filter((t) => t.status === 'Completed').length;
    const residentialBeds = D.rooms.filter((r) => r.usageType === 'Residential Wing').flatMap((r) => r.beds);
    const availResBeds = residentialBeds.filter((b) => b.status === 'Available').length;
    const occResBeds = residentialBeds.filter((b) => b.status === 'Occupied').length;
    const todayVisitors = D.visitors.filter((v) => v.entryDate === D.TODAY).length;
    const openIncidents = D.incidents.filter((i) => i.status !== 'Resolved').length;

    const opsStripItems = [
      { label: "Today's Check-ins", val: checkInsToday, icon: 'login', onclick: "window.SCMembers.navigateAttendance({ status: 'Present' })" },
      { label: "Today's Check-outs", val: checkOutsToday, icon: 'logout', onclick: "window.SCMembers.navigateAttendance({ status: 'Checked Out' })" },
      { label: 'Upcoming Activities', val: upcomingActs, icon: 'event_note', onclick: "window.location.hash='#activities-timetable'" },
      { label: 'Special Attention', val: specialAttentionMembers.length, icon: 'medical_information', onclick: "window.SCMembers.navigateDirectory({})" },
      { label: 'Res. Beds Available', val: availResBeds, icon: 'bed', onclick: "window.location.hash='#room-bed-management'" },
      { label: 'Res. Beds Occupied', val: occResBeds, icon: 'hotel', onclick: "window.location.hash='#room-bed-management'" },
      { label: 'Pending Care', val: pendingTasks, icon: 'pending_actions', onclick: "window.SCOperations.navigateCare('Pending')" },
      { label: 'Visitors Today', val: todayVisitors, icon: 'badge', onclick: "window.location.hash='#visitor-management'" },
      { label: 'Open Incidents', val: openIncidents, icon: 'report_problem', onclick: "window.location.hash='#incident-management'" }
    ];

    const row3Html = `
      <section aria-label="Daily Operations Overview" class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-xl py-gutter-lg">
        <div class="flex flex-wrap items-center gap-y-gutter-md gap-x-gutter-lg">
          ${opsStripItems.map((c, idx) => `
            <button type="button" onclick="${c.onclick}"
              class="flex items-center gap-gutter-md ${idx < opsStripItems.length - 1 ? 'pr-gutter-lg border-r border-light-outline-variant' : ''} hover:opacity-80 transition-opacity text-left">
              <div class="w-9 h-9 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant shrink-0">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${c.icon}</span>
              </div>
              <div class="flex flex-col">
                <span class="font-body text-body-md font-semibold text-light-on-surface tabular-nums">${c.val}</span>
                <span class="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">${UI.esc(c.label)}</span>
              </div>
            </button>
          `).join('')}
        </div>
      </section>
    `;

    /* ----------------------------------------------------------
     * ROW 4: SPECIAL ATTENTION, UPCOMING ACTIVITIES, NEEDS ATTENTION & RECENT ACTIVITIES
     * ---------------------------------------------------------- */
    const alerts = buildAlertsList();

    const specialAndActivitiesHtml = `
      <section aria-label="Special attention members and upcoming activities" class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <!-- Members Requiring Special Attention -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-gutter-xs">
              <h2 class="font-title text-title-md text-light-on-surface">Members Requiring Special Attention</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant">${specialAttentionMembers.length} senior citizens flagged for priority care &amp; supervision</p>
            </div>
            <button type="button" onclick="window.SCMembers.navigateDirectory({})" class="font-label text-label-lg text-light-primary hover:underline shrink-0">Directory</button>
          </div>
          <div class="divide-y divide-light-outline-variant">
            ${specialAttentionMembers.map((m) => `
              <div class="py-2.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(m.contactId)}')" class="font-body text-body-sm font-medium text-light-primary hover:underline text-left truncate">
                    ${UI.esc(m.name)} (${UI.esc(m.age)}y)
                  </button>
                  <div class="font-body text-label-sm text-light-on-surface-variant truncate">${UI.esc(m.careRequirements[0] || m.conditions.join(', '))}</div>
                </div>
                ${UI.statusBadge(m.memberType)}
              </div>
            `).join('')}
          </div>
        </article>

        <!-- Upcoming Activities -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-gutter-xs">
              <h2 class="font-title text-title-md text-light-on-surface">Upcoming Activities</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant">${upcomingActivitiesList.length} scheduled sessions across recreation &amp; wellness</p>
            </div>
            <a href="#activities-timetable" class="font-label text-label-lg text-light-primary hover:underline shrink-0">Timetable</a>
          </div>
          <div class="divide-y divide-light-outline-variant">
            ${upcomingActivitiesList.slice(0, 5).map((act) => `
              <div class="py-2.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="font-body text-body-sm font-medium text-light-on-surface truncate">${UI.esc(act.name)}</div>
                  <div class="font-body text-label-sm text-light-on-surface-variant truncate">${UI.esc(act.date)} · ${UI.esc(act.startTime)}–${UI.esc(act.endTime)} · ${UI.esc(act.location)} (${UI.esc(act.instructor)})</div>
                </div>
                ${UI.statusBadge(act.status)}
              </div>
            `).join('')}
          </div>
        </article>
      </section>
    `;

    const row4Html = `
      ${specialAndActivitiesHtml}
      <section aria-label="Needs attention and recent activities" class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <!-- Needs Attention / Alerts & Reminders -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-gutter-xs">
              <h2 class="font-title text-title-md text-light-on-surface">Needs Attention</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant">Items requiring action — overdue invoices, renewals, follow-ups &amp; incidents</p>
            </div>
            <button type="button" onclick="window.SCDashboard.openAllAlertsModal()" class="font-label text-label-lg text-light-primary hover:underline shrink-0">View All</button>
          </div>
          ${alerts.length ? `
            <div class="divide-y divide-light-outline-variant">
              ${alerts.slice(0, 5).map((al) => `
                <a href="${al.route}" class="py-2.5 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/60 rounded px-1.5 transition-colors">
                  <div class="min-w-0">
                    <div class="font-body text-body-sm font-medium text-light-on-surface truncate">${UI.esc(al.title)}</div>
                    <div class="font-body text-label-sm text-light-on-surface-variant truncate">${UI.esc(al.detail)}</div>
                  </div>
                  ${UI.statusBadge(al.badge)}
                </a>
              `).join('')}
            </div>
          ` : `
            <div class="py-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm">
              <div class="w-10 h-10 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">monitoring</span>
              </div>
              <span class="font-body text-body-md text-light-on-surface">All clear</span>
              <p class="font-body text-body-sm text-light-on-surface-variant">Nothing needs your attention</p>
            </div>
          `}
        </article>

        <!-- Recent Activities -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-gutter-xs">
              <h2 class="font-title text-title-md text-light-on-surface">Recent Activities</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant">Registrations, renewals, payments, lead conversions &amp; room allocations</p>
            </div>
            <button type="button" onclick="window.SCDashboard.openAllActivitiesModal()" class="font-label text-label-lg text-light-primary hover:underline shrink-0">View All</button>
          </div>
          <div class="divide-y divide-light-outline-variant">
            ${D.recentActivityLog.slice(0, 5).map((act) => `
              <a href="${act.route}" class="py-2.5 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/60 rounded px-1.5 transition-colors">
                <div class="min-w-0">
                  <div class="font-body text-body-sm font-medium text-light-on-surface truncate">${UI.esc(act.title)}</div>
                  <div class="font-body text-label-sm text-light-on-surface-variant truncate">${UI.esc(act.category)} · ${UI.esc(act.subject)}</div>
                </div>
                <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">${UI.esc(act.date.slice(5))} · ${UI.esc(act.time)}</span>
              </a>
            `).join('')}
          </div>
        </article>
      </section>
    `;

    /* ----------------------------------------------------------
     * ROW 5: QUICK ACTIONS BAR (Clean Parent Secondary Buttons)
     * ---------------------------------------------------------- */
    const quickActionsHtml = `
      <section aria-label="Quick Actions" class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <span class="font-title text-title-md text-light-on-surface">Quick Actions</span>
        <div class="flex flex-wrap items-center gap-gutter-sm">
          ${UI.btnPrimary({ label: 'Add New Citizen', icon: 'person_add', onclick: 'window.SCMembers.openMemberModal()' })}
          ${UI.btnSecondary({ label: 'Add New Lead', icon: 'person_search', onclick: 'window.SCSales.openLeadModal()' })}
          ${UI.btnSecondary({ label: 'Create Membership', icon: 'card_membership', onclick: 'window.SCSales.openAssignMembershipModal()' })}
          ${UI.btnSecondary({ label: 'Record Payment', icon: 'payments', onclick: 'window.SCSales.openRecordPaymentPickerModal()' })}
          ${UI.btnSecondary({ label: 'Mark Attendance', icon: 'how_to_reg', onclick: 'window.SCMembers.openManualAttendanceModal()' })}
          ${UI.btnSecondary({ label: 'Schedule Activity', icon: 'event_available', onclick: 'window.SCOperations.openActivityModal()' })}
        </div>
      </section>
    `;

    /* ----------------------------------------------------------
     * ROW 6: DETAILED ANALYTICS SUITE (Tabbed to preserve parent calm)
     * ---------------------------------------------------------- */
    const analyticsHtml = renderAnalyticsSection({
      D, UI, C, win, uniqueCitizens, totalCitizens, activeMembersList, inactiveMembersList,
      newRegsCurr, regTrend, dayCareCount, residentialCount, presentTodayIds, absentTodayIds,
      successTxCurr, totalRevenueCurr, revTrend, pendingInvs, pendingAmt, overdueInvs, overdueAmt,
      outstandingInvCount, refundsCurr, refundsTotal, leadsCurr, leadTrend, totalOutstandingAll
    });

    const footerMetaHtml = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-label-sm text-light-on-surface-variant pt-1">
        <span>Prototype sample dataset · Metrics linked to Senior Care modules</span>
        <div class="flex items-center gap-2 no-print">
          <span>UI State Preview:</span>
          ${['normal', 'loading', 'error'].map((st) => `
            <button type="button" onclick="window.SCDashboard.setUiState('${st}')"
              class="px-2 py-0.5 rounded border text-[11px] capitalize ${state.uiState === st ? 'bg-light-primary-container border-light-primary text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest'}">${st}</button>
          `).join('')}
        </div>
      </div>
    `;

    return `
      ${headerHtml}
      ${customDateBar}
      ${row1Html}
      ${row2Html}
      ${row3Html}
      ${row4Html}
      ${quickActionsHtml}
      ${analyticsHtml}
      ${footerMetaHtml}
    `;
  }

  function renderAnalyticsSection(ctx) {
    const {
      D, UI, C, win, uniqueCitizens, totalCitizens, activeMembersList, inactiveMembersList,
      newRegsCurr, regTrend, dayCareCount, residentialCount, presentTodayIds, absentTodayIds,
      successTxCurr, totalRevenueCurr, revTrend, pendingInvs, pendingAmt, overdueInvs, overdueAmt,
      outstandingInvCount, refundsCurr, refundsTotal, leadsCurr, leadTrend, totalOutstandingAll
    } = ctx;

    const tabsHtml = UI.tabs({
      activeId: state.analyticsTab,
      onChange: 'window.SCDashboard.setAnalyticsTab',
      items: [
        { id: 'Citizens', label: 'Citizen & Attendance Analytics', icon: 'groups' },
        { id: 'Payments', label: 'Payments & Revenue Analytics', icon: 'payments' },
        { id: 'Leads', label: 'Leads & Conversion Analytics', icon: 'monitoring' }
      ]
    });

    let tabBody = '';

    if (state.analyticsTab === 'Citizens') {
      const regSeries = buildTimeSeries(uniqueCitizens, 'joinDate', () => 1, state.citizenGranularity);
      const membershipCounts = {
        Active: D.memberships.filter((m) => m.membershipStatus === 'Active').length,
        Expired: D.memberships.filter((m) => m.membershipStatus === 'Expired').length,
        Suspended: D.memberships.filter((m) => m.membershipStatus === 'Suspended').length,
        Cancelled: D.memberships.filter((m) => m.membershipStatus === 'Cancelled').length
      };
      const attPeriodDates = state.preset === 'Today' ? [D.TODAY] : ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'];
      const attBarLabels = attPeriodDates.map((d) => d.slice(8) + (d.slice(5, 7) === '11' ? ' Nov' : ' Dec'));

      tabBody = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
          ${UI.kpiCard({ title: 'Total Citizens', value: totalCitizens, icon: 'groups', subtitle: 'Registered members', onclick: 'window.SCMembers.navigateDirectory({})' })}
          ${UI.kpiCard({ title: 'Active Members', value: activeMembersList.length, icon: 'verified', tone: 'success', subtitle: 'Active subscriptions', onclick: "window.SCMembers.navigateDirectory({ status: 'Active' })" })}
          ${UI.kpiCard({ title: 'Inactive Members', value: inactiveMembersList.length, icon: 'person_off', tone: 'warning', subtitle: 'Expired / suspended', onclick: "window.SCMembers.navigateDirectory({ status: 'Expired' })" })}
          ${UI.kpiCard({ title: 'New Registrations', value: newRegsCurr, icon: 'person_add', trend: regTrend.text, trendUp: regTrend.up, onclick: 'window.SCMembers.navigateDirectory({})' })}
          ${UI.kpiCard({ title: 'Day Care Members', value: dayCareCount, icon: 'wb_sunny', subtitle: 'Day-care enrolled', onclick: "window.SCMembers.navigateDirectory({ type: 'Day Care' })" })}
          ${UI.kpiCard({ title: 'Residential Members', value: residentialCount, icon: 'night_shelter', subtitle: 'Residential stay', onclick: "window.SCMembers.navigateDirectory({ type: 'Residential' })" })}
          ${UI.kpiCard({ title: 'Present Today', value: presentTodayIds.size, icon: 'how_to_reg', tone: 'success', subtitle: 'Checked in today', onclick: "window.SCMembers.navigateAttendance({ status: 'Present' })" })}
          ${UI.kpiCard({ title: 'Absent Today', value: absentTodayIds.size, icon: 'event_busy', tone: 'danger', subtitle: 'Not checked in', onclick: "window.SCMembers.navigateAttendance({ status: 'Absent' })" })}
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          ${chartCard({
            title: 'Citizen Registration Trend',
            subtitle: 'New citizen registrations over time',
            headerRight: granularityToggle(state.citizenGranularity, 'window.SCDashboard.setCitizenGranularity'),
            bodyHtml: C.lineChart({ labels: regSeries.labels, series: [{ name: 'New Registrations', color: '#5B21B6', data: regSeries.data }] })
          })}
          ${chartCard({
            title: 'Citizen Category Distribution',
            subtitle: 'Day Care vs Residential Members',
            bodyHtml: C.donutChart({
              centerLabel: 'Citizens',
              centerValue: totalCitizens,
              segments: [
                { label: 'Day Care Members', value: dayCareCount, color: '#5B21B6' },
                { label: 'Residential Members', value: residentialCount, color: '#0EA5E9' }
              ]
            })
          })}
          ${chartCard({
            title: 'Membership Status Distribution',
            subtitle: 'Active, Expired, Suspended & Cancelled',
            bodyHtml: C.donutChart({
              centerLabel: 'Plans',
              centerValue: D.memberships.length,
              segments: [
                { label: 'Active', value: membershipCounts.Active, color: STATUS_COLORS.Active },
                { label: 'Expired', value: membershipCounts.Expired, color: STATUS_COLORS.Expired },
                { label: 'Suspended', value: membershipCounts.Suspended, color: STATUS_COLORS.Suspended },
                { label: 'Cancelled', value: membershipCounts.Cancelled, color: STATUS_COLORS.Cancelled }
              ]
            })
          })}
          ${chartCard({
            title: 'Attendance Overview',
            subtitle: 'Present, Absent & Checked-out comparison',
            bodyHtml: C.barChart({
              labels: attBarLabels,
              series: [
                { name: 'Present', color: STATUS_COLORS.Present, data: attPeriodDates.map((d) => D.attendance.filter((a) => a.date === d && (a.status === 'Present' || a.status === 'Late')).length) },
                { name: 'Checked Out', color: STATUS_COLORS['Checked Out'], data: attPeriodDates.map((d) => D.attendance.filter((a) => a.date === d && a.status === 'Checked Out').length) },
                { name: 'Absent', color: STATUS_COLORS.Absent, data: attPeriodDates.map((d) => D.attendance.filter((a) => a.date === d && a.status === 'Absent').length) }
              ]
            })
          })}
        </div>
      `;
    } else if (state.analyticsTab === 'Payments') {
      const revSeriesCurr = buildTimeSeries(D.paymentTransactions.filter((t) => t.type === 'Payment' && t.status === 'Success'), 'date', (t) => t.amount, state.revenueGranularity);
      const revSeriesPrevData = revSeriesCurr.data.map((v, idx) => (v > 0 ? Math.round(v * (idx % 2 === 0 ? 0.85 : 0.92)) : 0));
      const serviceCategories = ['Day Care Membership', 'Residential Accommodation', 'Physiotherapy', 'Additional Care Services', 'Food & Nutrition', 'Other Charges'];
      const serviceTotals = serviceCategories.map((cat) => successTxCurr.filter((t) => t.serviceCategory === cat).reduce((s, t) => s + t.amount, 0));
      const totalBilledPeriod = D.invoices.filter((i) => inRange(i.invoiceDate, win.start, win.end)).reduce((s, i) => s + i.amount, 0);

      tabBody = `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
          ${UI.kpiCard({ title: 'Total Revenue', value: D.formatCurrency(totalRevenueCurr), icon: 'currency_rupee', tone: 'success', trend: revTrend.text, trendUp: revTrend.up, onclick: "window.SCSales.navigateBilling('Paid')" })}
          ${UI.kpiCard({ title: 'Payments Received', value: successTxCurr.length, icon: 'check_circle', tone: 'success', subtitle: D.formatCurrency(totalRevenueCurr), onclick: "window.SCSales.navigateBilling('Paid')" })}
          ${UI.kpiCard({ title: 'Pending Payments', value: D.formatCurrency(pendingAmt), icon: 'hourglass_top', tone: 'warning', subtitle: `${pendingInvs.length} invoices`, onclick: "window.SCSales.navigateBilling('Pending')" })}
          ${UI.kpiCard({ title: 'Overdue Payments', value: D.formatCurrency(overdueAmt), icon: 'warning', tone: 'danger', subtitle: `${overdueInvs.length} past due`, onclick: "window.SCSales.navigateBilling('Overdue')" })}
          ${UI.kpiCard({ title: 'Outstanding Invoices', value: outstandingInvCount, icon: 'receipt_long', subtitle: 'Unpaid or partial', onclick: "window.SCSales.navigateBilling('__OUTSTANDING__')" })}
          ${UI.kpiCard({ title: 'Refunds', value: D.formatCurrency(refundsTotal), icon: 'assignment_return', subtitle: `${refundsCurr.length} refund(s)`, onclick: "window.SCSales.navigateBilling('')" })}
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          ${chartCard({
            title: 'Revenue Trend (Current vs Previous)',
            subtitle: 'Calculated from successful payment transactions',
            headerRight: granularityToggle(state.revenueGranularity, 'window.SCDashboard.setRevenueGranularity'),
            bodyHtml: C.lineChart({
              labels: revSeriesCurr.labels,
              yFormatter: (v) => '₹' + Number(v).toLocaleString('en-IN'),
              series: [
                { name: 'Current Period', color: '#5B21B6', data: revSeriesCurr.data },
                { name: 'Previous Period', color: '#9CA3AF', dashed: true, data: revSeriesPrevData }
              ]
            })
          })}
          ${chartCard({
            title: 'Payment Status Distribution',
            subtitle: 'Paid, Pending, Overdue & Partially Paid',
            bodyHtml: C.donutChart({
              centerLabel: 'Invoices',
              centerValue: D.invoices.length,
              segments: [
                { label: 'Paid', value: D.invoices.filter((i) => i.paymentStatus === 'Paid').length, color: STATUS_COLORS.Paid },
                { label: 'Pending', value: D.invoices.filter((i) => i.paymentStatus === 'Pending').length, color: STATUS_COLORS.Pending },
                { label: 'Overdue', value: D.invoices.filter((i) => i.paymentStatus === 'Overdue').length, color: STATUS_COLORS.Overdue },
                { label: 'Partially Paid', value: D.invoices.filter((i) => i.paymentStatus === 'Partial').length, color: STATUS_COLORS['Partially Paid'] }
              ]
            })
          })}
          ${chartCard({
            title: 'Revenue by Service',
            subtitle: `Service breakdown (${state.preset})`,
            bodyHtml: C.barChart({
              labels: ['Day Care', 'Residential', 'Physio', 'Addl Care', 'Food', 'Other'],
              yFormatter: (v) => '₹' + Number(v).toLocaleString('en-IN'),
              series: [{ name: 'Revenue', colors: ['#5B21B6', '#0EA5E9', '#10B981', '#8B5CF6', '#F59E0B', '#6B7280'], data: serviceTotals }]
            })
          })}
          ${chartCard({
            title: 'Payment Collection Summary',
            subtitle: 'Total Billed vs Amount Collected vs Outstanding',
            bodyHtml: C.collectionSummary({
              billed: Math.max(totalBilledPeriod, totalRevenueCurr),
              collected: totalRevenueCurr,
              outstanding: totalOutstandingAll,
              formatFn: D.formatCurrency
            })
          })}
        </div>
      `;
    } else {
      const leadCounts = {
        New: leadsCurr.filter((l) => l.leadStatus === 'New').length,
        Contacted: leadsCurr.filter((l) => l.leadStatus === 'Contacted').length,
        FollowUp: leadsCurr.filter((l) => l.leadStatus === 'Follow-up' || (l.followUpDate <= D.TODAY && !['Converted', 'Lost'].includes(l.leadStatus))).length,
        Qualified: leadsCurr.filter((l) => l.leadStatus === 'Qualified' || l.leadStatus === 'Interested').length,
        Converted: leadsCurr.filter((l) => l.leadStatus === 'Converted').length,
        Lost: leadsCurr.filter((l) => l.leadStatus === 'Lost').length
      };
      const leadSeries = buildTimeSeries(D.leads, 'enquiryDate', () => 1, state.leadGranularity);
      const funnelTotal = leadsCurr.length;
      const funnelContacted = leadsCurr.filter((l) => l.leadStatus !== 'New').length;
      const funnelQualified = leadsCurr.filter((l) => ['Qualified', 'Interested', 'Converted'].includes(l.leadStatus)).length;
      const funnelConverted = leadCounts.Converted;
      const leadSources = ['Website', 'Walk-in', 'Phone Call', 'Referral', 'Social Media', 'Campaign', 'Other'];

      tabBody = `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
          ${UI.kpiCard({ title: 'Total Leads', value: leadsCurr.length, icon: 'monitoring', trend: leadTrend.text, trendUp: leadTrend.up, onclick: "window.SCSales.navigateLeads('')" })}
          ${UI.kpiCard({ title: 'New Leads', value: leadCounts.New, icon: 'fiber_new', subtitle: 'New enquiries', onclick: "window.SCSales.navigateLeads('New')" })}
          ${UI.kpiCard({ title: 'Follow-ups Due', value: leadCounts.FollowUp, icon: 'phone_callback', tone: 'warning', subtitle: 'Action needed', onclick: "window.SCSales.navigateLeads('Follow-up')" })}
          ${UI.kpiCard({ title: 'Qualified Leads', value: leadCounts.Qualified, icon: 'thumb_up', tone: 'info', subtitle: 'High intent', onclick: "window.SCSales.navigateLeads('Qualified')" })}
          ${UI.kpiCard({ title: 'Converted Leads', value: leadCounts.Converted, icon: 'verified', tone: 'success', subtitle: 'Enrolled members', onclick: "window.SCSales.navigateLeads('Converted')" })}
          ${UI.kpiCard({ title: 'Lost Leads', value: leadCounts.Lost, icon: 'cancel', tone: 'danger', subtitle: 'Closed lost', onclick: "window.SCSales.navigateLeads('Lost')" })}
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          ${chartCard({
            title: 'Lead Generation Trend',
            subtitle: 'Enquiries received over time',
            headerRight: granularityToggle(state.leadGranularity, 'window.SCDashboard.setLeadGranularity'),
            bodyHtml: C.lineChart({ labels: leadSeries.labels, series: [{ name: 'Enquiries', color: '#0EA5E9', data: leadSeries.data }] })
          })}
          ${chartCard({
            title: 'Lead Status Distribution',
            subtitle: `Pipeline distribution (${state.preset})`,
            bodyHtml: C.donutChart({
              centerLabel: 'Leads',
              centerValue: leadsCurr.length,
              segments: [
                { label: 'New', value: leadCounts.New, color: STATUS_COLORS.New },
                { label: 'Contacted', value: leadCounts.Contacted, color: STATUS_COLORS.Contacted },
                { label: 'Follow-up', value: leadsCurr.filter((l) => l.leadStatus === 'Follow-up').length, color: STATUS_COLORS['Follow-up'] },
                { label: 'Qualified', value: leadCounts.Qualified, color: STATUS_COLORS.Qualified },
                { label: 'Converted', value: leadCounts.Converted, color: STATUS_COLORS.Converted },
                { label: 'Lost', value: leadCounts.Lost, color: STATUS_COLORS.Lost }
              ]
            })
          })}
          ${chartCard({
            title: 'Lead Conversion Funnel',
            subtitle: 'Enquiry to Active Membership conversion',
            bodyHtml: C.funnelChart({
              stages: [
                { label: 'Total Leads', count: funnelTotal, color: '#6366F1' },
                { label: 'Contacted', count: funnelContacted, color: '#7C3AED' },
                { label: 'Qualified', count: funnelQualified, color: '#5B21B6' },
                { label: 'Converted', count: funnelConverted, color: '#10B981' }
              ]
            })
          })}
          ${chartCard({
            title: 'Lead Source Analysis',
            subtitle: 'Enquiry acquisition channels',
            bodyHtml: C.barChart({
              labels: leadSources,
              series: [{ name: 'Leads', colors: ['#0EA5E9', '#5B21B6', '#6366F1', '#10B981', '#EC4899', '#F59E0B', '#6B7280'], data: leadSources.map((src) => leadsCurr.filter((l) => l.leadSource === src).length) }]
            })
          })}
        </div>
      `;
    }

    return `
      <section aria-label="Detailed Analytics" class="flex flex-col gap-gutter-lg pt-2">
        ${tabsHtml}
        ${tabBody}
      </section>
    `;
  }

  function buildAlertsList() {
    const D = window.SCData;
    const list = [];

    D.invoices.filter((i) => i.outstandingAmount > 0 && (i.dueDate < D.TODAY || i.paymentStatus === 'Overdue')).forEach((i) => {
      list.push({
        title: `Overdue Payment: ${i.memberName} (${D.formatCurrency(i.outstandingAmount)})`,
        detail: `${i.invoiceNo} · Due ${i.dueDate}`,
        badge: 'Overdue',
        route: '#billing-payments'
      });
    });

    D.incidents.filter((inc) => inc.status !== 'Resolved').forEach((inc) => {
      list.push({
        title: `Open Incident (${inc.id}): ${inc.incidentType} — ${inc.memberName}`,
        detail: `${inc.location} · ${inc.date} ${inc.time}`,
        badge: inc.status,
        route: '#incident-management'
      });
    });

    D.memberships.filter((m) => m.membershipStatus === 'Active' && m.endDate <= '2026-12-15').forEach((m) => {
      list.push({
        title: `Upcoming Renewal: ${m.memberName} (${m.planName})`,
        detail: `${m.membershipId} expires on ${m.endDate}`,
        badge: 'Expiring Soon',
        route: '#memberships'
      });
    });

    D.leads.filter((l) => l.followUpDate <= D.TODAY && !['Converted', 'Lost'].includes(l.leadStatus)).forEach((l) => {
      list.push({
        title: `Lead Follow-up Due: ${l.name} (${l.leadId})`,
        detail: `${l.interestedPlan} · Assigned to ${l.assignedStaff}`,
        badge: 'Follow-up',
        route: '#leads'
      });
    });

    D.careTasks.filter((t) => t.status === 'Pending').forEach((t) => {
      list.push({
        title: `Pending Care Task: ${t.memberName}`,
        detail: `${t.taskName} · ${t.scheduledTime} (${t.caregiver})`,
        badge: 'Pending',
        route: '#care-management'
      });
    });

    return list;
  }

  function openAllActivitiesModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'All Recent Senior Care Activities',
      subtitle: 'Audit stream of citizen, membership, billing & room events',
      size: 'xl',
      bodyHtml: UI.dataTable({
        showPagination: false,
        rows: D.recentActivityLog,
        columns: [
          { label: 'Type', key: 'category' },
          { label: 'Activity', key: 'title' },
          { label: 'Citizen / Lead', key: 'subject' },
          { label: 'Date & Time', render: (r) => `${r.date} ${r.time}` }
        ]
      }),
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })
    });
  }

  function openAllAlertsModal() {
    const UI = window.SCUI;
    const alerts = buildAlertsList();
    UI.openModal({
      title: 'All Active Alerts & Reminders',
      subtitle: `${alerts.length} operational, renewal & billing items requiring attention`,
      size: 'xl',
      bodyHtml: UI.dataTable({
        showPagination: false,
        rows: alerts,
        columns: [
          { label: 'Alert', render: (r) => `<a href="${r.route}" onclick="window.SCUI.closeModal()" class="font-medium text-light-primary hover:underline">${UI.esc(r.title)}</a>` },
          { label: 'Details', key: 'detail' },
          { label: 'Status', render: (r) => UI.statusBadge(r.badge) }
        ]
      }),
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })
    });
  }

  function setPreset(val) { state.preset = val; window.SCApp.refresh(); }
  function setCustomDates(start, end) {
    if (start !== null) state.customStart = start;
    if (end !== null) state.customEnd = end;
    window.SCApp.refresh();
  }
  function setAnalyticsTab(tab) { state.analyticsTab = tab; window.SCApp.refresh(); }
  function setCitizenGranularity(g) { state.citizenGranularity = g; window.SCApp.refresh(); }
  function setRevenueGranularity(g) { state.revenueGranularity = g; window.SCApp.refresh(); }
  function setLeadGranularity(g) { state.leadGranularity = g; window.SCApp.refresh(); }
  function setUiState(st) { state.uiState = st; window.SCApp.refresh(); }

  function refreshData() {
    state.uiState = 'loading';
    window.SCApp.refresh();
    setTimeout(() => {
      state.lastUpdated = window.SCData.formatDisplayTimestamp();
      state.uiState = 'normal';
      window.SCApp.refresh();
      window.SCUI.toast('Dashboard metrics refreshed');
    }, 350);
  }

  function syncTodayRollover(prevToday, nextToday) {
    if (state.customEnd === prevToday) state.customEnd = nextToday;
    state.lastUpdated = window.SCData.formatDisplayTimestamp();
  }

  return {
    render,
    setPreset,
    setCustomDates,
    setAnalyticsTab,
    setCitizenGranularity,
    setRevenueGranularity,
    setLeadGranularity,
    setUiState,
    refreshData,
    syncTodayRollover,
    openAllActivitiesModal,
    openAllAlertsModal
  };
})();
