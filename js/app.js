/**
 * Main Application Shell, Navigation Architecture & Hash Router
 * Implements the exact 16-entry SENIOR CARE navigation architecture inside Ping.
 */
window.SCApp = (function () {
  const collapsedGroups = {
    sales: false,
    members: false,
    operations: false,
    engagement: false,
    pingCore: true
  };
  let isSidebarCollapsed = false;

  // Exact 16 Navigation Entries for SENIOR CARE:
  // 1 Dashboard + 4 Sales + 4 Members + 6 Operations + 1 Reports = 16
  const SENIOR_CARE_NAV = {
    dashboard: { route: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    groups: [
      {
        key: 'sales',
        label: 'Sales',
        items: [
          { route: 'leads', label: 'Leads', icon: 'monitoring' },
          { route: 'contacts', label: 'Contacts', icon: 'contacts' },
          { route: 'membership-plans', label: 'Membership Plans', icon: 'inventory_2' },
          { route: 'memberships', label: 'Memberships', icon: 'card_membership' },
          { route: 'billing-payments', label: 'Billing & Payments', icon: 'receipt_long' }
        ]
      },
      {
        key: 'members',
        label: 'Members',
        items: [
          { route: 'member-directory', label: 'Member Directory', icon: 'contacts' },
          { route: 'health-records', label: 'Health Records', icon: 'monitor_heart' },
          { route: 'family-contacts', label: 'Family & Emergency Contacts', icon: 'family_restroom' }
        ]
      },
      {
        key: 'operations',
        label: 'Operations',
        items: [
          { route: 'attendance', label: 'Attendance', icon: 'schedule' },
          { route: 'activities-timetable', label: 'Activities & Timetable', icon: 'event_note' },
          { route: 'care-management', label: 'Care Management', icon: 'volunteer_activism' },
          { route: 'diet-nutrition', label: 'Diet & Nutrition', icon: 'restaurant' },
          { route: 'room-bed-management', label: 'Room & Bed Management', icon: 'bed' },
          { route: 'visitor-management', label: 'Visitor Management', icon: 'badge' },
          { route: 'incident-management', label: 'Incident Management', icon: 'report_problem' },
          { route: 'consultations', label: 'Consultations', icon: 'stethoscope' },
          { route: 'sessions', label: 'Sessions', icon: 'confirmation_number' },
          { route: 'documents', label: 'Documents', icon: 'folder_managed' },
          { route: 'expenses', label: 'Expenses', icon: 'receipt_long' },
          { route: 'leaves', label: 'Leaves', icon: 'eco' },
          { route: 'users', label: 'Users', icon: 'manage_accounts' },
          { route: 'deletions', label: 'Deletions', icon: 'delete' },
          { route: 'settings', label: 'Settings', icon: 'settings' }
        ]
      },
      {
        key: 'engagement',
        label: 'Engagement',
        items: [
          { route: 'greetings', label: 'Greetings', icon: 'cake' },
          { route: 'campaigns', label: 'Campaigns', icon: 'campaign' },
          { route: 'whatsapp-templates', label: 'WhatsApp Templates', icon: 'view_quilt' },
          { route: 'conversations', label: 'Conversations', icon: 'forum' }
        ]
      }
    ],
    reports: { route: 'reports', label: 'Reports', icon: 'analytics' }
  };

  // Preserved Existing Ping Modules (Collapsible so SENIOR CARE stays primary)
  const PING_CORE_ITEMS = [
    { route: 'ping-contacts', label: 'Ping Contacts', icon: 'hub' },
    { route: 'ping-products', label: 'Products Catalogue', icon: 'storefront' },
    { route: 'ping-consultations', label: 'Consultations & Physio', icon: 'stethoscope' },
    { route: 'ping-whatsapp', label: 'WhatsApp Templates', icon: 'view_quilt' }
  ];

  const ROUTES = {
    'dashboard': { render: () => window.SCDashboard.render() },
    'leads': { render: () => window.SCSales.renderLeads(), bind: () => window.SCSales.bindLeadsEvents() },
    'contacts': { render: () => window.SCContacts.render(), bind: () => window.SCContacts.bindEvents() },
    'membership-plans': {
      onEnter: () => window.SCMemberships.setSectionState('plans'),
      render: () => window.SCMemberships.render(),
      bind: () => window.SCMemberships.bindEvents()
    },
    'memberships': {
      onEnter: () => window.SCMemberships.setSectionState('memberships'),
      render: () => window.SCMemberships.render(),
      bind: () => window.SCMemberships.bindEvents()
    },
    'billing-payments': { render: () => window.SCSales.renderBilling(), bind: () => window.SCSales.bindBillingEvents() },
    'member-directory': { render: () => window.SCMembers.renderDirectory(), bind: () => window.SCMembers.bindDirectoryEvents() },
    'attendance': { render: () => window.SCMembers.renderAttendance(), bind: () => window.SCMembers.bindAttendanceEvents() },
    'health-records': { render: () => window.SCMembers.renderHealthRecords() },
    'family-contacts': { render: () => window.SCMembers.renderFamilyContacts(), bind: () => window.SCMembers.bindFamilyEvents() },
    'activities-timetable': { render: () => window.SCOperations.renderActivities(), bind: () => window.SCOperations.bindActivitiesEvents() },
    'care-management': { render: () => window.SCOperations.renderCareManagement(), bind: () => window.SCOperations.bindCareEvents() },
    'diet-nutrition': { render: () => window.SCOperations.renderDiet() },
    'room-bed-management': { render: () => window.SCOperations.renderRooms() },
    'visitor-management': { render: () => window.SCOperations.renderVisitors(), bind: () => window.SCOperations.bindVisitorEvents() },
    'incident-management': { render: () => window.SCOperations.renderIncidents(), bind: () => window.SCOperations.bindIncidentEvents() },
    'consultations': { render: () => window.SCConsultations.render(), bind: () => window.SCConsultations.bindEvents() },
    'sessions': { render: () => window.SCSessions.render(), bind: () => window.SCSessions.bindEvents() },
    'documents': { render: () => window.SCDocuments.render(), bind: () => window.SCDocuments.bindEvents() },
    'expenses': { render: () => window.SCExpenses.render(), bind: () => window.SCExpenses.bindEvents() },
    'leaves': { render: () => window.SCLeaves.render(), bind: () => window.SCLeaves.bindEvents() },
    'users': { render: () => window.SCUsers.render(), bind: () => window.SCUsers.bindEvents() },
    'deletions': { render: () => window.SCDeletions.render(), bind: () => window.SCDeletions.bindEvents() },
    'settings': { render: () => window.SCUsers.renderSettings() },
    'greetings': { render: () => window.SCGreetings.render(), bind: () => window.SCGreetings.bindEvents() },
    'campaigns': { render: () => window.SCCampaigns.render(), bind: () => window.SCCampaigns.bindEvents() },
    'whatsapp-templates': { render: () => window.SCPingBridge.renderWhatsAppTemplates() },
    'conversations': {
      render: () => `
        ${window.SCUI.pageHeader({
          title: 'Conversations',
          description: 'Existing Ping Conversations workspace (preserved unchanged in this phase).',
          crumbs: [{ label: 'Ping Core' }, { label: 'Engagement' }, { label: 'Conversations' }]
        })}
        ${window.SCUI.emptyState({
          icon: 'forum',
          title: 'Ping Conversations Module',
          message: 'Existing Conversations functionality is preserved in this phase without modification. Use Greetings or Campaigns to manage engagement records.'
        })}
      `
    },
    'reports': { render: () => window.SCReports.render() },
    'ping-contacts': { render: () => window.SCContacts.render(), bind: () => window.SCContacts.bindEvents() },
    'ping-products': { render: () => window.SCPingBridge.renderProducts() },
    'ping-consultations': { render: () => window.SCConsultations.render(), bind: () => window.SCConsultations.bindEvents() },
    'ping-whatsapp': { render: () => window.SCPingBridge.renderWhatsAppTemplates() },
    'ping-profile': { render: () => window.SCPingBridge.renderProfile() },
    'help-support': { render: () => window.SCPingBridge.renderHelpSupport() }
  };

  function getCurrentRoute() {
    const hash = (window.location.hash || '#dashboard').replace(/^#/, '').trim();
    return ROUTES[hash] ? hash : 'dashboard';
  }

  function navLinkHtml(item, activeRoute) {
    const active = item.route === activeRoute;
    return `
      <a href="#${item.route}" title="${window.SCUI.esc(item.label)}"
        ${active ? 'aria-current="page"' : ''}
        onclick="window.SCApp.closeMobileSidebar()"
        class="nav-item-link flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded font-body transition-colors duration-state-change ease-state-change ${
          active
            ? 'bg-light-primary-container text-light-on-primary-container text-body-md font-semibold'
            : 'text-body-sm text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
        }">
        <span class="material-symbols-outlined text-[18px] shrink-0 ${active ? 'icon-filled' : ''}" aria-hidden="true">${item.icon}</span>
        <span class="sidebar-label truncate">${window.SCUI.esc(item.label)}</span>
      </a>
    `;
  }

  function hasModuleAccess(route) {
    return window.SCData.getModulePerm(route) !== 'none';
  }

  function canWrite(route) {
    return window.SCData.getModulePerm(route || getCurrentRoute()) === 'write';
  }

  function getFirstAllowedRoute() {
    const ordered = [SENIOR_CARE_NAV.dashboard.route, ...SENIOR_CARE_NAV.groups.flatMap((g) => g.items.map((i) => i.route)), SENIOR_CARE_NAV.reports.route];
    return ordered.find((r) => hasModuleAccess(r)) || 'dashboard';
  }

  function renderSidebarUserCard() {
    const card = document.querySelector('.user-account-card');
    if (!card || !window.SCData?.getActiveUser) return;
    const u = window.SCData.getActiveUser();
    const initChar = String(u.fullName || 'U').trim().charAt(0).toUpperCase();
    card.innerHTML = `
      <div class="w-8 h-8 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-title text-title-md">
        <span>${window.SCUI.esc(initChar)}</span>
      </div>
      <div class="sidebar-label min-w-0 flex flex-col">
        <span class="font-body text-body-md text-light-on-surface truncate">${window.SCUI.esc(u.fullName)}</span>
        <span class="font-body text-label-sm text-light-on-surface-variant truncate">${window.SCUI.esc(u.role)} · ${window.SCUI.esc(u.email)}</span>
      </div>
    `;
  }

  function renderSidebar(activeRoute) {
    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;

    renderSidebarUserCard();

    const groupsHtml = SENIOR_CARE_NAV.groups.map((grp) => {
      const visibleItems = grp.items.filter((item) => hasModuleAccess(item.route));
      if (!visibleItems.length) return '';
      const isClosed = collapsedGroups[grp.key];
      return `
        <div class="pt-gutter-sm">
          <button type="button" onclick="window.SCApp.toggleGroup('${grp.key}')"
            class="nav-group-header w-full flex items-center justify-between px-gutter-md py-1 text-left font-label text-label-sm uppercase text-light-on-surface-variant hover:text-light-on-surface">
            <span>${window.SCUI.esc(grp.label)}</span>
            <span class="material-symbols-outlined nav-chevron text-[15px] transition-transform ${isClosed ? '-rotate-90' : ''}">expand_more</span>
          </button>
          <div class="${isClosed ? 'hidden' : 'flex flex-col gap-gutter-xs mt-0.5'}">
            ${visibleItems.map((item) => navLinkHtml(item, activeRoute)).join('')}
          </div>
        </div>
      `;
    }).join('');

    const pingClosed = collapsedGroups.pingCore;
    const dashVisible = hasModuleAccess(SENIOR_CARE_NAV.dashboard.route);
    const reportsVisible = hasModuleAccess(SENIOR_CARE_NAV.reports.route);

    nav.innerHTML = `
      <!-- SENIOR CARE SECTION HEADER -->
      <div class="nav-group-header pt-1 pb-1 px-gutter-md flex items-center justify-between">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-primary font-bold">SENIOR CARE</span>
        <span class="w-2 h-2 rounded-full bg-brand-lime" title="Active Module"></span>
      </div>

      ${dashVisible ? navLinkHtml(SENIOR_CARE_NAV.dashboard, activeRoute) : ''}
      ${groupsHtml}
      ${reportsVisible ? `<div class="pt-gutter-sm">${navLinkHtml(SENIOR_CARE_NAV.reports, activeRoute)}</div>` : ''}

      <!-- PRESERVED PING PLATFORM LINKS -->
      <div class="pt-gutter-md mt-gutter-sm border-t border-light-outline-variant">
        <button type="button" onclick="window.SCApp.toggleGroup('pingCore')"
          class="nav-group-header w-full flex items-center justify-between px-gutter-md py-1 text-left font-label text-label-sm uppercase text-light-on-surface-variant hover:text-light-on-surface">
          <span>PING PLATFORM</span>
          <span class="material-symbols-outlined nav-chevron text-[15px] transition-transform ${pingClosed ? '-rotate-90' : ''}">expand_more</span>
        </button>
        <div class="${pingClosed ? 'hidden' : 'flex flex-col gap-gutter-xs mt-0.5'}">
          ${PING_CORE_ITEMS.map((item) => navLinkHtml(item, activeRoute)).join('')}
        </div>
      </div>
    `;
  }

  let activeRouteName = '';

  function applyReadOnlyGuard(mainEl, route) {
    const perm = window.SCData.getModulePerm(route);
    if (perm !== 'read') return;
    const u = window.SCData.getActiveUser();
    const banner = document.createElement('div');
    banner.className = 'rounded-md bg-sky-50 border border-sky-200 px-4 py-2.5 text-body-sm text-sky-900 flex items-center justify-between gap-2';
    banner.innerHTML = `
      <div><strong>Read-Only Module Access (${window.SCUI.esc(u.fullName)}):</strong> View, search, and filter enabled. Creating, editing, approving, and deleting actions are restricted.</div>
      ${u.role === 'Owner' ? '' : `<button type="button" onclick="window.SCData.setActiveUser('USR-00'); window.SCApp.refresh();" class="px-2.5 py-1 rounded bg-white border border-sky-300 text-label-sm font-medium shrink-0">Return to Owner Session</button>`}
    `;
    mainEl.prepend(banner);

    const writeWordRe = /\b(add|new|create|edit|save|delete|approve|reject|complete|check-?in|check-?out|cancel|reschedule|upload|replace|assign|collect|apply|book|record|mark|update|manage access|activate|deactivate|resend|reset)\b/i;
    mainEl.querySelectorAll('button').forEach((btn) => {
      if (banner.contains(btn)) return;
      const txt = (btn.textContent || '').trim();
      if (writeWordRe.test(txt)) {
        btn.disabled = true;
        btn.title = 'Read-Only permission: modification disabled';
        btn.classList.add('opacity-45', 'cursor-not-allowed');
      }
    });
  }

  function renderRoute(options = {}) {
    const route = getCurrentRoute();
    const routeChanged = route !== activeRouteName;
    activeRouteName = route;

    renderSidebar(route);
    window.SCAssistant?.mount?.();

    const main = document.getElementById('main-content');
    if (!hasModuleAccess(route)) {
      const u = window.SCData.getActiveUser();
      const fallback = getFirstAllowedRoute();
      main.innerHTML = `
        <div class="max-w-xl mx-auto mt-10 rounded-md bg-light-surface-container-lowest border border-red-200 p-gutter-xl text-center flex flex-col items-center gap-3">
          <span class="material-symbols-outlined text-[40px] text-light-error">lock</span>
          <h2 class="font-headline text-headline-sm text-light-on-surface">Access Restricted</h2>
          <p class="text-body-sm text-light-on-surface-variant">
            <strong>${window.SCUI.esc(u.fullName)}</strong> (${window.SCUI.esc(u.role)}) does not have permission to open <code>#${window.SCUI.esc(route)}</code>. Direct URL access is blocked.
          </p>
          <div class="flex gap-2 mt-2">
            <a href="#${window.SCUI.esc(fallback)}" class="px-4 py-2 rounded bg-light-primary text-white text-label-lg font-medium">Go to Permitted Module</a>
            <button type="button" onclick="window.SCData.setActiveUser('USR-00'); window.SCApp.refresh();" class="px-4 py-2 rounded border border-light-outline-variant text-label-lg">Switch Back to Owner</button>
          </div>
        </div>
      `;
      return;
    }

    const handler = ROUTES[route];
    if (routeChanged && typeof handler.onEnter === 'function') {
      handler.onEnter();
    }
    main.innerHTML = handler.render();
    if (typeof handler.bind === 'function') handler.bind();
    applyReadOnlyGuard(main, route);

    if (options.focusId) {
      const el = document.getElementById(options.focusId);
      if (el) {
        el.focus();
        if (typeof el.setSelectionRange === 'function') {
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      }
    }
  }

  function toggleGroup(key) {
    collapsedGroups[key] = !collapsedGroups[key];
    renderSidebar(getCurrentRoute());
  }

  function toggleSidebarCollapse() {
    const aside = document.getElementById('app-sidebar');
    const icon = document.getElementById('collapse-icon');
    isSidebarCollapsed = !isSidebarCollapsed;
    aside.classList.toggle('sidebar-collapsed', isSidebarCollapsed);
    aside.classList.toggle('sidebar-expanded', !isSidebarCollapsed);
    if (icon) icon.textContent = isSidebarCollapsed ? 'last_page' : 'first_page';
  }

  function openMobileSidebar() {
    document.getElementById('app-sidebar').classList.remove('-translate-x-full');
    document.getElementById('mobile-sidebar-backdrop').classList.remove('hidden');
  }

  function closeMobileSidebar() {
    document.getElementById('app-sidebar').classList.add('-translate-x-full');
    document.getElementById('mobile-sidebar-backdrop').classList.add('hidden');
  }

  function openNotifications() {
    const UI = window.SCUI;
    const alerts = [
      { title: 'Incident Follow-up Required', desc: 'INC-101 · Dattatraya Kulkarni (Room 201)', route: '#incident-management' },
      { title: 'Membership Expiring in 2 Days', desc: 'Kamala Iyer — Weekly Recreation Pass', route: '#memberships' },
      { title: 'Overdue Invoice Alert', desc: 'INV-2026-083 · Nalini Banerjee (₹49,500)', route: '#billing-payments' },
      { title: 'Pending Care Tasks', desc: '3 afternoon care tasks due today', route: '#care-management' }
    ];
    UI.openModal({
      title: 'Senior Care Notifications',
      subtitle: 'Live operational & renewal alerts',
      size: 'sm',
      bodyHtml: `
        <div class="divide-y divide-light-outline-variant">
          ${alerts.map((a) => `
            <a href="${a.route}" onclick="window.SCUI.closeModal()" class="block py-3 hover:bg-light-surface-container-low rounded px-2 transition-colors">
              <div class="font-body text-body-sm font-semibold text-light-on-surface">${UI.esc(a.title)}</div>
              <div class="font-body text-label-sm text-light-on-surface-variant">${UI.esc(a.desc)}</div>
            </a>
          `).join('')}
        </div>
      `,
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })
    });
  }

  let knownToday = window.SCData.TODAY;

  function syncTodayIfChanged() {
    const currentToday = window.SCData.TODAY;
    if (currentToday !== knownToday) {
      const prev = knownToday;
      knownToday = currentToday;
      window.SCDashboard?.syncTodayRollover?.(prev, currentToday);
      window.SCMembers?.syncTodayRollover?.(prev, currentToday);
      window.SCOperations?.syncTodayRollover?.(prev, currentToday);
      window.SCPaidServices?.syncTodayRollover?.(prev, currentToday);
      window.SCCampaigns?.syncScheduledCampaigns?.();
      renderRoute();
    }
  }

  function init() {
    window.addEventListener('hashchange', () => renderRoute());
    window.addEventListener('focus', syncTodayIfChanged);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncTodayIfChanged();
    });
    setInterval(syncTodayIfChanged, 30000);

    document.getElementById('btn-collapse-sidebar')?.addEventListener('click', toggleSidebarCollapse);
    document.getElementById('mobile-sidebar-open')?.addEventListener('click', openMobileSidebar);
    document.getElementById('mobile-sidebar-close')?.addEventListener('click', closeMobileSidebar);
    document.getElementById('mobile-sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);
    document.getElementById('btn-help-support')?.addEventListener('click', () => {
      closeMobileSidebar();
      window.location.hash = '#help-support';
    });
    document.getElementById('btn-sign-out')?.addEventListener('click', () => {
      window.SCUI.confirmDialog({
        title: 'Sign out of Ping?',
        message: 'You are in Demo Owner preview mode for Senior Care UI.',
        confirmLabel: 'Stay Signed In',
        onConfirm: () => window.SCUI.toast('Session active')
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        window.SCUI.closeConfirm();
        window.SCUI.closeModal();
        window.SCUI.closeDrawer();
        window.SCAssistant?.close?.();
      }
    });

    renderRoute();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    refresh: renderRoute,
    toggleGroup,
    openNotifications,
    closeMobileSidebar,
    hasModuleAccess,
    canWrite
  };
})();
