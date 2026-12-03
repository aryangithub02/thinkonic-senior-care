/**
 * CENTRALIZED CONTACTS MANAGEMENT MODULE — Ping Senior Care
 * Single source of truth for all individuals associated with Thinkonic Ping.
 * Every record carries a unique Contact ID (CNT-xxxx) referenced by all modules.
 */
window.SCContacts = (function () {
  const ALL_CATEGORIES = [
    'Senior Citizen',
    'Family Member',
    'Guardian',
    'Employee',
    'Caregiver',
    'Doctor / Medical Professional',
    'Visitor',
    'Vendor',
    'Lead / Prospective Customer',
    'Other'
  ];

  const state = {
    role: 'Owner / Admin', // 'Owner / Admin' | 'Staff (Restricted)'
    showDashboard: true,
    quickTab: 'All Contacts',
    search: '',
    catFilter: '',
    genderFilter: '',
    deptFilter: '',
    statusFilter: '',
    regDateFilter: '',
    sort: 'newest',
    page: 1,
    pageSize: 8,
    drawerContactId: '',
    drawerTab: 'Overview'
  };

  function isAdmin() {
    return state.role === 'Owner / Admin';
  }

  function getInitials(name) {
    return String(name || 'C').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  }

  function calcAge(dob) {
    if (!dob) return '';
    const b = new Date(dob + 'T00:00:00');
    if (Number.isNaN(b.getTime())) return '';
    const now = new Date('2026-12-02T00:00:00');
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age -= 1;
    return age >= 0 ? age : '';
  }

  function getContactCats(c) {
    return Array.isArray(c.categories) && c.categories.length ? c.categories : ['Senior Citizen'];
  }

  function getLinkedUser(contactId) {
    return (window.SCData.systemUsers || []).find((u) => u.contactId === contactId) || null;
  }

  /* =========================================================
   * MAIN RENDER
   * ========================================================= */
  function render() {
    const D = window.SCData;
    const UI = window.SCUI;

    const quickTabs = [
      { id: 'All Contacts', label: 'All Contacts', count: D.contacts.length },
      { id: 'Senior Citizens', label: 'Senior Citizens', count: D.contacts.filter((c) => getContactCats(c).includes('Senior Citizen')).length },
      { id: 'Family & Guardians', label: 'Family & Guardians', count: D.contacts.filter((c) => getContactCats(c).some((x) => x === 'Family Member' || x === 'Guardian')).length },
      { id: 'Employees & Caregivers', label: 'Employees & Caregivers', count: D.contacts.filter((c) => getContactCats(c).some((x) => x === 'Employee' || x === 'Caregiver')).length },
      { id: 'Doctors', label: 'Doctors', count: D.contacts.filter((c) => getContactCats(c).includes('Doctor / Medical Professional')).length },
      { id: 'Visitors', label: 'Visitors', count: D.contacts.filter((c) => getContactCats(c).includes('Visitor')).length },
      { id: 'Vendors', label: 'Vendors', count: D.contacts.filter((c) => getContactCats(c).includes('Vendor')).length },
      { id: 'Other Contacts', label: 'Other Contacts', count: D.contacts.filter((c) => getContactCats(c).some((x) => x === 'Lead / Prospective Customer' || x === 'Other')).length }
    ];

    let filtered = D.contacts.filter((c) => {
      const cats = getContactCats(c);
      if (state.quickTab === 'Senior Citizens' && !cats.includes('Senior Citizen')) return false;
      if (state.quickTab === 'Family & Guardians' && !cats.some((x) => x === 'Family Member' || x === 'Guardian')) return false;
      if (state.quickTab === 'Employees & Caregivers' && !cats.some((x) => x === 'Employee' || x === 'Caregiver')) return false;
      if (state.quickTab === 'Doctors' && !cats.includes('Doctor / Medical Professional')) return false;
      if (state.quickTab === 'Visitors' && !cats.includes('Visitor')) return false;
      if (state.quickTab === 'Vendors' && !cats.includes('Vendor')) return false;
      if (state.quickTab === 'Other Contacts' && !cats.some((x) => x === 'Lead / Prospective Customer' || x === 'Other')) return false;

      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${c.contactId} ${c.name} ${c.mobile} ${c.email || ''} ${cats.join(' ')}`.toLowerCase().includes(q);
      const matchCat = !state.catFilter || cats.includes(state.catFilter);
      const matchGender = !state.genderFilter || c.gender === state.genderFilter;
      const matchDept = !state.deptFilter || (c.department || '') === state.deptFilter;
      const matchStatus = !state.statusFilter || (c.status || 'Active') === state.statusFilter;
      const matchDate = !state.regDateFilter || c.createdAt === state.regDateFilter;
      return matchQ && matchCat && matchGender && matchDept && matchStatus && matchDate;
    });

    filtered = [...filtered].sort((a, b) => {
      if (state.sort === 'nameAsc') return a.name.localeCompare(b.name);
      if (state.sort === 'oldest') return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const pageRows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const departments = Array.from(new Set(D.contacts.map((c) => c.department).filter((d) => d && d !== '—')));

    const columns = [
      { label: 'Contact ID', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-mono text-mono-sm font-semibold text-light-primary hover:underline">${UI.esc(r.contactId)}</button>` },
      {
        label: 'Photo',
        render: (r) => r.photoUrl
          ? `<img src="${UI.esc(r.photoUrl)}" alt="${UI.esc(r.name)}" class="w-8 h-8 rounded-full object-cover border border-light-outline-variant" />`
          : `<div class="w-8 h-8 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center font-title text-label-sm font-semibold">${UI.esc(getInitials(r.name))}</div>`
      },
      {
        label: 'Full Name',
        render: (r) => {
          const usr = getLinkedUser(r.contactId);
          return `
            <button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-on-surface hover:text-light-primary text-left">${UI.esc(r.name)}</button>
            ${usr ? `<div class="text-[11px] text-light-primary font-mono">User: ${UI.esc(usr.userId)} (${UI.esc(usr.systemRole)})</div>` : ''}
          `;
        }
      },
      {
        label: 'Contact Category',
        render: (r) => `<div class="flex flex-wrap gap-1 max-w-[200px]">${getContactCats(r).map((cat) => `<span class="rounded-full bg-light-surface-container text-light-on-secondary-container px-2 py-0.5 font-label text-[11px] whitespace-nowrap">${UI.esc(cat)}</span>`).join('')}</div>`
      },
      { label: 'Primary Phone', render: (r) => `<span class="tabular-nums whitespace-nowrap">${UI.esc(D.getSensitivePerm('contacts_sensitive') === 'none' ? '••••••••••' : r.mobile)}</span>` },
      { label: 'Email Address', render: (r) => `<span class="text-label-sm text-light-on-surface-variant">${UI.esc(D.getSensitivePerm('contacts_sensitive') === 'none' ? '••••@masked' : (r.email || '—'))}</span>` },
      { label: 'Gender', render: (r) => UI.esc(r.gender || '—') },
      { label: 'Age / DOB', render: (r) => r.age ? `<div class="tabular-nums">${r.age} yrs</div><div class="text-[11px] text-light-on-surface-variant tabular-nums">${UI.esc(r.dob || '—')}</div>` : '—' },
      { label: 'Department', render: (r) => UI.esc(r.department || '—') },
      { label: 'Associated Member / Org', render: (r) => `<span class="text-label-sm">${UI.esc(r.associatedEntity || '—')}</span>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status || 'Active') },
      { label: 'Created Date', render: (r) => `<span class="tabular-nums text-label-sm">${UI.esc(r.createdAt || '—')}</span>` },
      {
        label: 'Actions',
        render: (r) => {
          const cats = getContactCats(r);
          const isEligibleMember = (cats.includes('Senior Citizen') || cats.includes('Lead / Prospective Customer')) && !D.getMemberByContactId(r.contactId);
          return `
            <div class="flex items-center gap-1 whitespace-nowrap">
              <button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">View</button>
              <button type="button" onclick="window.SCContacts.openContactModal('${UI.esc(r.contactId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
              <select aria-label="More contact actions" onchange="window.SCContacts.handleAction('${UI.esc(r.contactId)}', this.value); this.value='';"
                class="rounded border border-light-outline-variant bg-light-surface-container-lowest py-1 pl-2 pr-6 text-label-sm">
                <option value="">More…</option>
                <option value="addCat">Add Category</option>
                <option value="addRel">Add Relationship</option>
                <option value="createLead">Create Lead</option>
                ${isEligibleMember ? '<option value="convertMember">Convert to Member</option>' : ''}
                ${(cats.includes('Employee') || cats.includes('Caregiver') || cats.includes('Doctor / Medical Professional')) && !getLinkedUser(r.contactId) ? '<option value="linkUser">Link to User Account</option>' : ''}
                <option value="toggleStatus">${(r.status || 'Active') === 'Active' ? 'Deactivate Contact' : 'Reactivate Contact'}</option>
                ${isAdmin() ? '<option value="deleteContact">Delete Contact</option>' : ''}
              </select>
            </div>
          `;
        }
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Contacts',
        description: 'Centralized database for Senior Citizens, Families, Employees, Caregivers, Doctors, Visitors & Vendors.',
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Role permission preview" onchange="window.SCContacts.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-6 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Owner / Admin" ${state.role === 'Owner / Admin' ? 'selected' : ''}>Role: Owner / Admin</option>
              <option value="Staff (Restricted)" ${state.role === 'Staff (Restricted)' ? 'selected' : ''}>Role: Staff (Restricted)</option>
            </select>
          </div>
          ${UI.btnSecondary({ label: state.showDashboard ? 'Hide Summary' : 'Show Summary', icon: 'analytics', onclick: 'window.SCContacts.toggleDashboard()' })}
          ${UI.btnPrimary({ label: 'Add Contact', icon: 'person_add', onclick: 'window.SCContacts.openContactModal()' })}
        `
      })}

      ${state.showDashboard ? renderSummaryDashboard() : ''}

      <!-- Category Quick Filter Tabs -->
      <div class="flex flex-wrap items-center gap-1.5 border-b border-light-outline-variant pb-2">
        ${quickTabs.map((t) => {
          const active = state.quickTab === t.id;
          return `
            <button type="button" onclick="window.SCContacts.setQuickTab('${UI.esc(t.id)}')"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${active ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
              <span>${UI.esc(t.label)}</span>
              <span class="tabular-nums font-semibold">${t.count}</span>
            </button>
          `;
        }).join('')}
      </div>

      ${UI.searchFilterBar({
        id: 'cnt-filter-bar',
        searchId: 'cnt-search-input',
        placeholder: 'Search by Contact ID, name, mobile number or email...',
        searchValue: state.search,
        rightLabel: `${filtered.length} contacts`,
        filters: [
          { id: 'cnt-cat-filter', label: 'Category', value: state.catFilter, options: [{ value: '', label: 'All categories' }, ...ALL_CATEGORIES] },
          { id: 'cnt-gender-filter', label: 'Gender', value: state.genderFilter, options: [{ value: '', label: 'All genders' }, 'Male', 'Female', 'Other'] },
          { id: 'cnt-dept-filter', label: 'Department', value: state.deptFilter, options: [{ value: '', label: 'All departments' }, ...departments] },
          { id: 'cnt-status-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All statuses' }, 'Active', 'Inactive'] },
          { id: 'cnt-date-filter', type: 'date', label: 'Registration Date', value: state.regDateFilter },
          { id: 'cnt-sort', label: 'Sort', value: state.sort, options: [{ value: 'newest', label: 'Newest created' }, { value: 'oldest', label: 'Oldest first' }, { value: 'nameAsc', label: 'Name A–Z' }] }
        ]
      })}

      ${pageRows.length ? `
        <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
          ${UI.dataTable({ columns, rows: pageRows, showPagination: false })}
          ${UI.pagination({ page: state.page, pageSize: state.pageSize, total: filtered.length, onPageChange: 'window.SCContacts.setPage' })}
        </div>
      ` : UI.emptyState({ icon: 'contacts', title: 'No contacts match your criteria', actionHtml: UI.btnPrimary({ label: 'Add Contact', icon: 'person_add', onclick: 'window.SCContacts.openContactModal()' }) })}
    `;
  }

  /* =========================================================
   * SECTION 9: CONTACTS DASHBOARD SUMMARY (7 KPIs + 3 Charts)
   * ========================================================= */
  function renderSummaryDashboard() {
    const D = window.SCData;
    const UI = window.SCUI;
    const C = window.SCCharts;

    const total = D.contacts.length;
    const seniors = D.contacts.filter((c) => getContactCats(c).includes('Senior Citizen')).length;
    const employees = D.contacts.filter((c) => getContactCats(c).some((x) => x === 'Employee' || x === 'Caregiver')).length;
    const families = D.contacts.filter((c) => getContactCats(c).some((x) => x === 'Family Member' || x === 'Guardian')).length;
    const doctors = D.contacts.filter((c) => getContactCats(c).includes('Doctor / Medical Professional')).length;
    const vendors = D.contacts.filter((c) => getContactCats(c).includes('Vendor')).length;
    const newThisMonth = D.contacts.filter((c) => (c.createdAt || '') >= '2026-11-03').length;

    const catSegs = [
      { label: 'Senior Citizens', value: seniors, color: '#5B21B6' },
      { label: 'Family & Guardians', value: families, color: '#0EA5E9' },
      { label: 'Employees & Caregivers', value: employees, color: '#10B981' },
      { label: 'Doctors', value: doctors, color: '#6366F1' },
      { label: 'Vendors', value: vendors, color: '#F59E0B' },
      { label: 'Visitors / Leads / Other', value: D.contacts.filter((c) => getContactCats(c).some((x) => ['Visitor', 'Lead / Prospective Customer', 'Other'].includes(x))).length, color: '#6B7280' }
    ];

    const months = [
      { label: 'Jul', prefix: '2026-07' },
      { label: 'Aug', prefix: '2026-08' },
      { label: 'Sep', prefix: '2026-09' },
      { label: 'Oct', prefix: '2026-10' },
      { label: 'Nov', prefix: '2026-11' },
      { label: 'Dec', prefix: '2026-12' }
    ];
    const regData = months.map((m) => D.contacts.filter((c) => String(c.createdAt || '').startsWith(m.prefix)).length);

    return `
      <section aria-label="Contacts Summary" class="flex flex-col gap-gutter-md">
        <div class="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-gutter-sm">
          ${UI.kpiCard({ title: 'Total Contacts', value: total, icon: 'contacts', subtitle: 'Unique IDs', onclick: "window.SCContacts.setQuickTab('All Contacts')" })}
          ${UI.kpiCard({ title: 'Senior Citizens', value: seniors, icon: 'elderly', tone: 'info', onclick: "window.SCContacts.setQuickTab('Senior Citizens')" })}
          ${UI.kpiCard({ title: 'Employees', value: employees, icon: 'badge', tone: 'success', subtitle: 'Staff & Caregivers', onclick: "window.SCContacts.setQuickTab('Employees & Caregivers')" })}
          ${UI.kpiCard({ title: 'Family & Guardians', value: families, icon: 'family_restroom', onclick: "window.SCContacts.setQuickTab('Family & Guardians')" })}
          ${UI.kpiCard({ title: 'Doctors', value: doctors, icon: 'stethoscope', onclick: "window.SCContacts.setQuickTab('Doctors')" })}
          ${UI.kpiCard({ title: 'Vendors', value: vendors, icon: 'local_shipping', tone: 'warning', onclick: "window.SCContacts.setQuickTab('Vendors')" })}
          ${UI.kpiCard({ title: 'New This Month', value: newThisMonth, icon: 'person_add', trend: 'Last 30 days', trendUp: true })}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Contact Category Distribution</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Role counts across all contacts (multi-role inclusive)</p>
            ${C.donutChart({ centerLabel: 'Contacts', centerValue: total, segments: catSegs })}
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Contact Registration Trend</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Monthly additions to centralized directory</p>
            ${C.lineChart({ labels: months.map((m) => m.label), series: [{ name: 'Contacts Added', color: '#5B21B6', data: regData }] })}
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <h3 class="font-title text-title-md text-light-on-surface mb-1">Employee vs Non-Employee</h3>
            <p class="font-body text-label-sm text-light-on-surface-variant mb-3">Internal staff &amp; caregivers vs external contacts</p>
            ${C.donutChart({
              centerLabel: 'Ratio',
              centerValue: total,
              segments: [
                { label: 'Employees / Staff', value: employees, color: '#10B981' },
                { label: 'Non-Employee Contacts', value: Math.max(0, total - employees), color: '#5B21B6' }
              ]
            })}
          </div>
        </div>
      </section>
    `;
  }

  function bindEvents() {
    document.getElementById('cnt-search-input')?.addEventListener('input', (e) => { state.search = e.target.value; state.page = 1; window.SCApp.refresh({ focusId: 'cnt-search-input' }); });
    document.getElementById('cnt-cat-filter')?.addEventListener('change', (e) => { state.catFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    document.getElementById('cnt-gender-filter')?.addEventListener('change', (e) => { state.genderFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    document.getElementById('cnt-dept-filter')?.addEventListener('change', (e) => { state.deptFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    document.getElementById('cnt-status-filter')?.addEventListener('change', (e) => { state.statusFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    document.getElementById('cnt-date-filter')?.addEventListener('change', (e) => { state.regDateFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    document.getElementById('cnt-sort')?.addEventListener('change', (e) => { state.sort = e.target.value; window.SCApp.refresh(); });
  }

  /* =========================================================
   * SECTION 3 & 8: ADD / EDIT CONTACT + DUPLICATE PREVENTION
   * ========================================================= */
  function openContactModal(contactId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = contactId ? D.contacts.find((c) => c.contactId === contactId) : null;
    const cats = existing ? getContactCats(existing) : ['Senior Citizen'];
    const seniorsList = D.contacts.filter((c) => getContactCats(c).includes('Senior Citizen') && c.contactId !== contactId);

    UI.openModal({
      title: existing ? `Edit Contact — ${existing.contactId}` : 'Add New Centralized Contact',
      subtitle: existing ? `Changes propagate automatically to linked Senior Care, Leads & Billing records.` : 'Checks Mobile, Email & Contact ID automatically to prevent duplicates.',
      size: 'xl',
      bodyHtml: `
        <form id="cnt-form" class="flex flex-col gap-gutter-lg">
          <!-- Duplicate Warning Banner (populated dynamically) -->
          <div id="cnt-dup-banner" class="hidden rounded-md bg-light-warning-container border border-amber-300 p-3 text-body-sm text-light-on-warning-container"></div>

          <!-- A. Basic Information -->
          <div>
            <h3 class="font-title text-title-md text-light-on-surface mb-2">A. Basic Information</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              ${UI.formInput({ id: 'cf-first', label: 'First Name', value: existing?.firstName || (existing?.name?.split(' ')[0] || ''), required: true })}
              ${UI.formInput({ id: 'cf-mid', label: 'Middle Name (Optional)', value: existing?.middleName || '' })}
              ${UI.formInput({ id: 'cf-last', label: 'Last Name', value: existing?.lastName || (existing?.name?.split(' ').slice(1).join(' ') || ''), required: true })}
              ${UI.datePicker({ id: 'cf-dob', label: 'Date of Birth', value: existing?.dob || '' })}
              ${UI.formInput({ id: 'cf-age', label: 'Age (Auto-calculated)', type: 'number', value: existing?.age ?? '', readonly: true })}
              ${UI.selectInput({ id: 'cf-gender', label: 'Gender', value: existing?.gender || 'Male', options: ['Male', 'Female', 'Other'] })}
              ${UI.selectInput({ id: 'cf-blood', label: 'Blood Group (Opt.)', value: existing?.bloodGroup || '', options: [{ value: '', label: 'Not Specified' }, 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] })}
              ${UI.selectInput({ id: 'cf-status', label: 'Contact Status', value: existing?.status || 'Active', options: ['Active', 'Inactive'] })}
              ${UI.formInput({ id: 'cf-photo', label: 'Profile Photo URL (Opt.)', value: existing?.photoUrl || '', placeholder: 'https://...' })}
              <div class="sm:col-span-3">
                <span class="font-label text-label-lg text-light-on-surface block mb-1.5">Contact Category (Multi-select) <span class="text-light-error">*</span></span>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  ${ALL_CATEGORIES.map((cat) => `
                    <label class="inline-flex items-center gap-2 rounded border border-light-outline-variant px-2.5 py-1.5 text-body-sm cursor-pointer hover:bg-light-surface-container-low">
                      <input type="checkbox" name="cf-cats" value="${UI.esc(cat)}" ${cats.includes(cat) ? 'checked' : ''} onchange="window.SCContacts._toggleCategorySections()"
                        class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                      <span>${UI.esc(cat)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <!-- B. Contact Information -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">B. Contact Information</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              ${UI.formInput({ id: 'cf-mob', label: 'Primary Mobile Number', value: existing?.mobile || '', required: true, placeholder: '+91 98xxx xxxxx' })}
              ${UI.formInput({ id: 'cf-alt', label: 'Alternate Mobile Number', value: existing?.altMobile || '' })}
              ${UI.formInput({ id: 'cf-email', label: 'Email Address', type: 'email', value: existing?.email || '' })}
              <div class="sm:col-span-3">${UI.formInput({ id: 'cf-addr', label: 'Residential Address', value: existing?.address || '' })}</div>
              ${UI.formInput({ id: 'cf-city', label: 'City', value: existing?.city || 'Pune' })}
              ${UI.formInput({ id: 'cf-state', label: 'State', value: existing?.state || 'Maharashtra' })}
              <div class="grid grid-cols-2 gap-2">
                ${UI.formInput({ id: 'cf-country', label: 'Country', value: existing?.country || 'India' })}
                ${UI.formInput({ id: 'cf-pin', label: 'PIN Code', value: existing?.pinCode || '' })}
              </div>
            </div>
          </div>

          <!-- C. Dynamic Category-Specific Information -->
          <div id="cf-cat-sections" class="flex flex-col gap-gutter-md">
            <!-- Senior Citizen Section -->
            <div data-cat-sec="Senior Citizen" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C1. Senior Citizen Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                ${UI.selectInput({ id: 'cf-sc-type', label: 'Care Type', value: existing?.seniorMeta?.careType || 'Day Care', options: ['Day Care', 'Residential'] })}
                ${UI.formInput({ id: 'cf-sc-emg', label: 'Primary Emergency Contact', value: existing?.seniorMeta?.emergencyContact || '' })}
                <div class="sm:col-span-2">${UI.formInput({ id: 'cf-sc-notes', label: 'Special Care Notes', value: existing?.seniorMeta?.specialNotes || '' })}</div>
              </div>
            </div>

            <!-- Family Member / Guardian Section -->
            <div data-cat-sec="Family" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C2. Family Member / Guardian Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                ${UI.selectInput({ id: 'cf-fm-senior', label: 'Associated Senior Citizen', value: existing?.familyMeta?.seniorContactId || '', options: [{ value: '', label: 'Select Senior Citizen' }, ...seniorsList.map((s) => ({ value: s.contactId, label: `${s.contactId} — ${s.name}` }))] })}
                ${UI.formInput({ id: 'cf-fm-rel', label: 'Relationship with Senior Citizen', value: existing?.familyMeta?.relationship || '', placeholder: 'Son, Daughter, Guardian...' })}
                ${UI.selectInput({ id: 'cf-fm-prim', label: 'Primary Contact', value: existing?.familyMeta?.isPrimary ? 'Yes' : 'No', options: ['Yes', 'No'] })}
                ${UI.selectInput({ id: 'cf-fm-emg', label: 'Emergency Contact', value: existing?.familyMeta?.isEmergency ? 'Yes' : 'No', options: ['Yes', 'No'] })}
                <div class="sm:col-span-2">${UI.formInput({ id: 'cf-fm-consent', label: 'Authorization / Consent Details', value: existing?.familyMeta?.consentDetails || '' })}</div>
              </div>
            </div>

            <!-- Employee Section -->
            <div data-cat-sec="Employee" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C3. Employee Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                ${UI.formInput({ id: 'cf-emp-id', label: 'Employee ID', value: existing?.employeeMeta?.employeeId || `EMP-0${D.contacts.length}` })}
                ${UI.formInput({ id: 'cf-emp-desg', label: 'Designation', value: existing?.employeeMeta?.designation || '' })}
                ${UI.formInput({ id: 'cf-emp-dept', label: 'Department', value: existing?.employeeMeta?.department || 'Caregiving' })}
                ${UI.datePicker({ id: 'cf-emp-doj', label: 'Date of Joining', value: existing?.employeeMeta?.joiningDate || D.TODAY })}
                ${UI.selectInput({ id: 'cf-emp-type', label: 'Employment Type', value: existing?.employeeMeta?.employmentType || 'Full-time', options: ['Full-time', 'Part-time', 'Contract', 'Visiting'] })}
                ${UI.formInput({ id: 'cf-emp-mgr', label: 'Reporting Manager', value: existing?.employeeMeta?.reportingManager || 'Demo Owner' })}
                ${UI.formInput({ id: 'cf-emp-email', label: 'Work Email', value: existing?.employeeMeta?.workEmail || '' })}
                ${UI.formInput({ id: 'cf-emp-phone', label: 'Work Phone', value: existing?.employeeMeta?.workPhone || '' })}
                ${UI.selectInput({ id: 'cf-emp-stat', label: 'Employment Status', value: existing?.employeeMeta?.status || 'Active', options: ['Active', 'On Leave', 'Terminated'] })}
              </div>
            </div>

            <!-- Caregiver Section -->
            <div data-cat-sec="Caregiver" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C4. Caregiver Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                ${UI.formInput({ id: 'cf-cg-id', label: 'Caregiver ID', value: existing?.caregiverMeta?.caregiverId || `CG-0${D.contacts.length}` })}
                ${UI.formInput({ id: 'cf-cg-qual', label: 'Qualification', value: existing?.caregiverMeta?.qualification || '' })}
                ${UI.formInput({ id: 'cf-cg-exp', label: 'Experience', value: existing?.caregiverMeta?.experience || '' })}
                ${UI.formInput({ id: 'cf-cg-dept', label: 'Assigned Department', value: existing?.caregiverMeta?.department || 'Caregiving' })}
                ${UI.formInput({ id: 'cf-cg-shift', label: 'Assigned Shift', value: existing?.caregiverMeta?.shift || '07:00 - 15:00' })}
                ${UI.formInput({ id: 'cf-cg-sup', label: 'Reporting Supervisor', value: existing?.caregiverMeta?.supervisor || 'Anjali Kulkarni' })}
              </div>
            </div>

            <!-- Doctor Section -->
            <div data-cat-sec="Doctor" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C5. Doctor / Medical Professional Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                ${UI.formInput({ id: 'cf-doc-spec', label: 'Specialization', value: existing?.doctorMeta?.specialization || '' })}
                ${UI.formInput({ id: 'cf-doc-reg', label: 'Medical Registration Number', value: existing?.doctorMeta?.regNo || '' })}
                ${UI.formInput({ id: 'cf-doc-hosp', label: 'Hospital / Clinic', value: existing?.doctorMeta?.hospital || '' })}
                ${UI.formInput({ id: 'cf-doc-sen', label: 'Associated Senior Citizens', value: existing?.doctorMeta?.associatedSeniors || '' })}
              </div>
            </div>

            <!-- Visitor Section -->
            <div data-cat-sec="Visitor" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C6. Visitor Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                ${UI.selectInput({ id: 'cf-vis-cat', label: 'Visitor Category', value: existing?.visitorMeta?.visitorCategory || 'Family Visitor', options: ['Family Visitor', 'Official / Inspection', 'Volunteer', 'Guest'] })}
                ${UI.formInput({ id: 'cf-vis-org', label: 'Organization (Opt.)', value: existing?.visitorMeta?.organization || '' })}
                ${UI.selectInput({ id: 'cf-vis-sen', label: 'Associated Senior Citizen', value: existing?.visitorMeta?.seniorContactId || '', options: [{ value: '', label: 'Optional' }, ...seniorsList.map((s) => ({ value: s.contactId, label: `${s.contactId} — ${s.name}` }))] })}
              </div>
            </div>

            <!-- Vendor Section -->
            <div data-cat-sec="Vendor" class="hidden pt-3 border-t border-light-outline-variant">
              <h3 class="font-title text-title-md text-light-primary mb-2">C7. Vendor Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                ${UI.formInput({ id: 'cf-vnd-comp', label: 'Company Name', value: existing?.vendorMeta?.companyName || '' })}
                ${UI.formInput({ id: 'cf-vnd-cat', label: 'Vendor Category', value: existing?.vendorMeta?.vendorCategory || '', placeholder: 'Food, Medical Supplies, Maintenance' })}
                ${UI.formInput({ id: 'cf-vnd-person', label: 'Contact Person', value: existing?.vendorMeta?.contactPerson || '' })}
                ${UI.formInput({ id: 'cf-vnd-phone', label: 'Business Phone', value: existing?.vendorMeta?.businessPhone || '' })}
                ${UI.formInput({ id: 'cf-vnd-email', label: 'Business Email', value: existing?.vendorMeta?.businessEmail || '' })}
                ${UI.formInput({ id: 'cf-vnd-addr', label: 'Business Address', value: existing?.vendorMeta?.businessAddress || '' })}
              </div>
            </div>
          </div>

          <!-- D. Additional Information -->
          <div class="pt-3 border-t border-light-outline-variant">
            <h3 class="font-title text-title-md text-light-on-surface mb-2">D. Additional Information</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              ${UI.textArea({ id: 'cf-notes', label: 'Notes', value: existing?.notes || '', rows: 2 })}
              ${UI.textArea({ id: 'cf-remarks', label: 'Internal Remarks', value: existing?.internalRemarks || '', rows: 2 })}
              <div class="sm:col-span-2">${UI.fileUpload({ id: 'cf-doc', label: 'Upload Contact Document (Optional)' })}</div>
              ${UI.formInput({ id: 'cf-createdby', label: 'Created By', value: existing?.createdBy || D.currentUser.fullName, readonly: true })}
              ${UI.formInput({ id: 'cf-createdat', label: 'Created Date', value: existing?.createdAt || D.TODAY, readonly: true })}
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Save Contact' : 'Create Contact', icon: 'save', onclick: `window.SCContacts.saveContact('${UI.esc(contactId)}')` })}
      `
    });

    document.getElementById('cf-dob')?.addEventListener('change', (e) => {
      document.getElementById('cf-age').value = calcAge(e.target.value);
    });
    ['cf-mob', 'cf-email'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => _checkDuplicateContact(contactId));
    });
    _toggleCategorySections();
  }

  function _toggleCategorySections() {
    const selected = Array.from(document.querySelectorAll('input[name="cf-cats"]:checked')).map((el) => el.value);
    const showMap = {
      'Senior Citizen': selected.includes('Senior Citizen'),
      'Family': selected.includes('Family Member') || selected.includes('Guardian'),
      'Employee': selected.includes('Employee'),
      'Caregiver': selected.includes('Caregiver'),
      'Doctor': selected.includes('Doctor / Medical Professional'),
      'Visitor': selected.includes('Visitor'),
      'Vendor': selected.includes('Vendor')
    };
    Object.keys(showMap).forEach((key) => {
      const sec = document.querySelector(`[data-cat-sec="${key}"]`);
      if (sec) sec.classList.toggle('hidden', !showMap[key]);
    });
  }

  function _findDuplicate(mobile, email, excludeContactId = '') {
    const cleanMob = String(mobile || '').replace(/\D/g, '').slice(-10);
    const cleanEmail = String(email || '').trim().toLowerCase();
    return window.SCData.contacts.find((c) => {
      if (c.contactId === excludeContactId) return false;
      const cMob = String(c.mobile || '').replace(/\D/g, '').slice(-10);
      const cEmail = String(c.email || '').trim().toLowerCase();
      return (cleanMob.length >= 8 && cMob === cleanMob) || (cleanEmail && cEmail === cleanEmail);
    }) || null;
  }

  function _checkDuplicateContact(excludeId = '') {
    const mob = document.getElementById('cf-mob')?.value;
    const email = document.getElementById('cf-email')?.value;
    const match = _findDuplicate(mob, email, excludeId);
    const banner = document.getElementById('cnt-dup-banner');
    if (!banner) return match;
    if (match) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>Possible Duplicate Detected:</strong> Matches <strong>${window.SCUI.esc(match.name)}</strong> (<span class="font-mono">${window.SCUI.esc(match.contactId)}</span> · ${window.SCUI.esc(match.mobile)}).
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="window.SCUI.closeModal(); window.SCContacts.openDetails('${window.SCUI.esc(match.contactId)}')"
              class="rounded bg-white border border-amber-400 px-2.5 py-1 text-label-sm font-semibold text-light-on-surface hover:bg-amber-50">
              Use Existing Contact
            </button>
            ${isAdmin() ? `
              <button type="button" onclick="window.SCContacts.mergeIntoExisting('${window.SCUI.esc(match.contactId)}')"
                class="rounded bg-light-primary text-white px-2.5 py-1 text-label-sm font-semibold">
                Merge Into Existing
              </button>
            ` : ''}
          </div>
        </div>
      `;
    } else {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    }
    return match;
  }

  function mergeIntoExisting(targetContactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const target = D.contacts.find((c) => c.contactId === targetContactId);
    if (!target) return;
    const selectedCats = Array.from(document.querySelectorAll('input[name="cf-cats"]:checked')).map((el) => el.value);
    selectedCats.forEach((cat) => {
      if (!target.categories.includes(cat)) target.categories.push(cat);
    });
    const notes = document.getElementById('cf-notes')?.value.trim();
    if (notes) target.notes = target.notes ? `${target.notes}; ${notes}` : notes;
    target.activityLog = target.activityLog || [];
    target.activityLog.unshift({
      timestamp: `${D.TODAY} 15:32`,
      action: 'Contact Merged',
      details: `Merged duplicate intake fields into ${target.contactId} without creating duplicate record`
    });
    syncContactAcrossModules(target.contactId);
    UI.closeModal();
    UI.toast(`Merged roles & notes into existing ${target.contactId}`);
    openDetails(target.contactId);
  }

  function saveContact(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('cnt-form');
    if (!form.reportValidity()) return;

    const categories = Array.from(document.querySelectorAll('input[name="cf-cats"]:checked')).map((el) => el.value);
    if (!categories.length) {
      return UI.toast('Select at least one Contact Category.', 'error');
    }

    const mobile = document.getElementById('cf-mob').value.trim();
    const email = document.getElementById('cf-email').value.trim();
    if (!contactId) {
      const dup = _checkDuplicateContact('');
      if (dup) {
        return UI.toast(`Duplicate detected (${dup.contactId}). Use Existing Contact or Merge instead.`, 'error');
      }
    }

    const firstName = document.getElementById('cf-first').value.trim();
    const middleName = document.getElementById('cf-mid').value.trim();
    const lastName = document.getElementById('cf-last').value.trim();
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    const dob = document.getElementById('cf-dob').value;
    const age = dob ? calcAge(dob) : (document.getElementById('cf-age').value ? Number(document.getElementById('cf-age').value) : null);

    let department = '—';
    let associatedEntity = '—';
    if (categories.includes('Employee')) department = document.getElementById('cf-emp-dept').value.trim() || 'Operations';
    else if (categories.includes('Caregiver')) department = document.getElementById('cf-cg-dept').value.trim() || 'Caregiving';
    else if (categories.includes('Senior Citizen')) department = document.getElementById('cf-sc-type').value;
    else if (categories.includes('Vendor')) department = 'Procurement';

    if (categories.includes('Vendor')) associatedEntity = document.getElementById('cf-vnd-comp').value.trim() || fullName;
    else if (categories.includes('Family Member') || categories.includes('Guardian')) {
      const scId = document.getElementById('cf-fm-senior').value;
      const sc = D.contacts.find((c) => c.contactId === scId);
      if (sc) associatedEntity = `${sc.name} (${sc.contactId})`;
    } else if (categories.includes('Employee') || categories.includes('Caregiver')) {
      associatedEntity = 'Thinkonic Senior Care';
    }

    const payload = {
      firstName,
      middleName,
      lastName,
      name: fullName,
      photoUrl: document.getElementById('cf-photo').value.trim(),
      dob,
      age,
      gender: document.getElementById('cf-gender').value,
      bloodGroup: document.getElementById('cf-blood').value,
      categories,
      status: document.getElementById('cf-status').value,
      mobile,
      altMobile: document.getElementById('cf-alt').value.trim(),
      email,
      address: document.getElementById('cf-addr').value.trim(),
      city: document.getElementById('cf-city').value.trim(),
      state: document.getElementById('cf-state').value.trim(),
      country: document.getElementById('cf-country').value.trim(),
      pinCode: document.getElementById('cf-pin').value.trim(),
      department,
      associatedEntity,
      notes: document.getElementById('cf-notes').value.trim(),
      internalRemarks: document.getElementById('cf-remarks').value.trim(),
      seniorMeta: categories.includes('Senior Citizen') ? {
        careType: document.getElementById('cf-sc-type').value,
        emergencyContact: document.getElementById('cf-sc-emg').value.trim(),
        specialNotes: document.getElementById('cf-sc-notes').value.trim()
      } : undefined,
      familyMeta: (categories.includes('Family Member') || categories.includes('Guardian')) ? {
        seniorContactId: document.getElementById('cf-fm-senior').value,
        relationship: document.getElementById('cf-fm-rel').value.trim(),
        isPrimary: document.getElementById('cf-fm-prim').value === 'Yes',
        isEmergency: document.getElementById('cf-fm-emg').value === 'Yes',
        consentDetails: document.getElementById('cf-fm-consent').value.trim()
      } : undefined,
      employeeMeta: categories.includes('Employee') ? {
        employeeId: document.getElementById('cf-emp-id').value.trim(),
        designation: document.getElementById('cf-emp-desg').value.trim(),
        department: document.getElementById('cf-emp-dept').value.trim(),
        joiningDate: document.getElementById('cf-emp-doj').value,
        employmentType: document.getElementById('cf-emp-type').value,
        reportingManager: document.getElementById('cf-emp-mgr').value.trim(),
        workEmail: document.getElementById('cf-emp-email').value.trim(),
        workPhone: document.getElementById('cf-emp-phone').value.trim(),
        status: document.getElementById('cf-emp-stat').value
      } : undefined,
      caregiverMeta: categories.includes('Caregiver') ? {
        caregiverId: document.getElementById('cf-cg-id').value.trim(),
        qualification: document.getElementById('cf-cg-qual').value.trim(),
        experience: document.getElementById('cf-cg-exp').value.trim(),
        department: document.getElementById('cf-cg-dept').value.trim(),
        shift: document.getElementById('cf-cg-shift').value.trim(),
        supervisor: document.getElementById('cf-cg-sup').value.trim()
      } : undefined,
      doctorMeta: categories.includes('Doctor / Medical Professional') ? {
        specialization: document.getElementById('cf-doc-spec').value.trim(),
        regNo: document.getElementById('cf-doc-reg').value.trim(),
        hospital: document.getElementById('cf-doc-hosp').value.trim(),
        associatedSeniors: document.getElementById('cf-doc-sen').value.trim()
      } : undefined,
      visitorMeta: categories.includes('Visitor') ? {
        visitorCategory: document.getElementById('cf-vis-cat').value,
        organization: document.getElementById('cf-vis-org').value.trim(),
        seniorContactId: document.getElementById('cf-vis-sen').value
      } : undefined,
      vendorMeta: categories.includes('Vendor') ? {
        companyName: document.getElementById('cf-vnd-comp').value.trim(),
        vendorCategory: document.getElementById('cf-vnd-cat').value.trim(),
        contactPerson: document.getElementById('cf-vnd-person').value.trim(),
        businessPhone: document.getElementById('cf-vnd-phone').value.trim(),
        businessEmail: document.getElementById('cf-vnd-email').value.trim(),
        businessAddress: document.getElementById('cf-vnd-addr').value.trim()
      } : undefined
    };

    if (contactId) {
      const target = D.contacts.find((c) => c.contactId === contactId);
      if (target) {
        Object.assign(target, payload);
        target.activityLog = target.activityLog || [];
        target.activityLog.unshift({ timestamp: `${D.TODAY} 15:35`, action: 'Contact Updated', details: 'Shared contact details synced across modules' });
        syncContactAcrossModules(contactId);
      }
      UI.toast(`Updated ${fullName} (${contactId}) across all modules`);
    } else {
      const nextId = 'CNT-' + (1001 + D.contacts.length);
      D.contacts.unshift({
        contactId: nextId,
        ...payload,
        servicesUsed: ['Senior Care'],
        relationships: [],
        documents: [],
        createdBy: D.currentUser.fullName,
        createdAt: D.TODAY,
        activityLog: [{ timestamp: `${D.TODAY} 15:35`, action: 'Contact Created', details: `Created with categories: ${categories.join(', ')}` }]
      });
      UI.toast(`Created centralized contact ${fullName} (${nextId})`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  /* Propagate shared contact edits to Member Directory, Leads, Memberships, Billing, Family, Attendance */
  function syncContactAcrossModules(contactId) {
    const D = window.SCData;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    D.members.forEach((m) => { if (m.contactId === contactId) { m.name = c.name; m.mobile = c.mobile; m.email = c.email; if (c.age) m.age = c.age; } });
    D.memberships.forEach((m) => { if (m.contactId === contactId) m.memberName = c.name; });
    D.invoices.forEach((i) => { if (i.contactId === contactId) i.memberName = c.name; });
    D.paymentTransactions.forEach((t) => { if (t.contactId === contactId) t.memberName = c.name; });
    D.attendance.forEach((a) => { if (a.contactId === contactId) a.memberName = c.name; });
    D.leads.forEach((l) => { if (l.existingContactId === contactId) { l.name = c.name; l.mobile = c.mobile; l.email = c.email; } });
  }

  /* =========================================================
   * SECTION 4: CONTACT DETAILS 8-TAB DRAWER
   * ========================================================= */
  function openDetails(contactId, tab = '') {
    state.drawerContactId = contactId;
    if (tab) state.drawerTab = tab;
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;

    const cats = getContactCats(c);
    const linkedUser = getLinkedUser(contactId);
    const member = D.getMemberByContactId(contactId);

    const dynamicTabs = [{ id: 'Overview', label: 'Overview' }];
    if (cats.includes('Employee') || cats.includes('Caregiver') || cats.includes('Doctor / Medical Professional')) {
      dynamicTabs.push({ id: 'Professional', label: 'Professional Info' });
    }
    dynamicTabs.push({ id: 'Family', label: 'Family & Relationships' });
    if (cats.includes('Senior Citizen') || member) {
      dynamicTabs.push({ id: 'Memberships', label: 'Senior Care Memberships' });
    }
    dynamicTabs.push({ id: 'Leads', label: 'Leads & Enquiries' });
    dynamicTabs.push({ id: 'Billing', label: 'Billing & Payments' });
    dynamicTabs.push({ id: 'Documents', label: 'Documents' });
    dynamicTabs.push({ id: 'Timeline', label: 'Activity Timeline' });

    if (!dynamicTabs.some((t) => t.id === state.drawerTab)) state.drawerTab = 'Overview';

    const bodyHtml = renderDrawerTabContent(c, cats, linkedUser, member, state.drawerTab);

    UI.openDrawer({
      title: `${c.name} (${c.contactId})`,
      subtitle: `${cats.join(' · ')}`,
      width: 'max-w-4xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md">
          <div class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center font-headline font-bold">${UI.esc(getInitials(c.name))}</div>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <strong class="font-headline text-headline-sm">${UI.esc(c.name)}</strong>
                  ${UI.statusBadge(c.status || 'Active')}
                  ${linkedUser ? `<span class="rounded bg-light-primary-container text-light-primary px-2 py-0.5 font-mono text-[11px]">User: ${UI.esc(linkedUser.userId)}</span>` : ''}
                </div>
                <div class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(c.contactId)} · ${UI.esc(c.mobile)} · ${UI.esc(c.email || 'No email')}</div>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="window.SCUI.closeDrawer(); window.SCContacts.openContactModal('${UI.esc(c.contactId)}')" class="px-2.5 py-1 rounded border border-light-outline-variant bg-white text-label-sm">Edit</button>
              ${(cats.includes('Senior Citizen') || cats.includes('Lead / Prospective Customer')) && !member
                ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCContacts.openConvertToMemberModal('${UI.esc(c.contactId)}')" class="px-2.5 py-1 rounded bg-light-primary text-light-on-primary text-label-sm">Convert to Member</button>` : ''}
              ${(cats.includes('Employee') || cats.includes('Caregiver') || cats.includes('Doctor / Medical Professional')) && !linkedUser
                ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCContacts.openLinkUserModal('${UI.esc(c.contactId)}')" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary text-label-sm">Link User Account</button>` : ''}
            </div>
          </div>

          ${UI.tabs({ items: dynamicTabs, activeId: state.drawerTab, onChange: 'window.SCContacts._switchTab' })}
          <div>${bodyHtml}</div>
        </div>
      `,
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })
    });
  }

  function renderDrawerTabContent(c, cats, linkedUser, member, tab) {
    const D = window.SCData;
    const UI = window.SCUI;
    const cid = c.contactId;

    if (tab === 'Overview') {
      const canSeeSens = D.getSensitivePerm('contacts_sensitive') !== 'none';
      return `
        ${!canSeeSens ? `<div class="rounded bg-amber-50 border border-amber-200 p-2.5 text-label-sm text-amber-900 mb-2">Sensitive Contacts fields masked (Phone, Email &amp; Address require Contacts Sensitive Information permission).</div>` : ''}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-body-sm">
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Unique Contact ID</span><strong class="font-mono text-light-primary">${UI.esc(cid)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Categories</span>${cats.map((x) => `<span class="inline-block mr-1 rounded bg-light-surface-container px-2 py-0.5 text-[11px]">${UI.esc(x)}</span>`).join('')}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Phone Numbers</span>${canSeeSens ? `${UI.esc(c.mobile)} ${c.altMobile ? `· Alt: ${UI.esc(c.altMobile)}` : ''}` : '•••••••••• (Restricted)'}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Email</span>${canSeeSens ? UI.esc(c.email || '—') : '••••@masked (Restricted)'}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Gender / Age / Blood Group</span>${UI.esc(c.gender || '—')} · ${c.age ? `${c.age} yrs (${c.dob})` : '—'} · ${UI.esc(c.bloodGroup || '—')}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Status &amp; Created Date</span>${UI.statusBadge(c.status || 'Active')} · ${UI.esc(c.createdAt)}</div>
          <div class="sm:col-span-2 rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Address</span>${canSeeSens ? UI.esc([c.address, c.city, c.state, c.country, c.pinCode].filter(Boolean).join(', ') || '—') : 'Restricted — Sensitive Contacts permission required'}</div>
        </div>
      `;
    }

    if (tab === 'Professional') {
      const emp = c.employeeMeta || {};
      const cg = c.caregiverMeta || {};
      const doc = c.doctorMeta || {};
      return `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          ${c.employeeMeta ? `
            <div class="rounded border border-light-outline-variant p-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><span class="text-[11px] text-light-on-surface-variant block">Employee ID</span><strong>${UI.esc(emp.employeeId)}</strong></div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Designation</span><strong>${UI.esc(emp.designation)}</strong></div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Department</span>${UI.esc(emp.department)}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Joining Date</span>${UI.esc(emp.joiningDate)}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Employment Type</span>${UI.esc(emp.employmentType)}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Reporting Manager</span>${UI.esc(emp.reportingManager)}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Employment Status</span>${UI.statusBadge(emp.status || 'Active')}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">System Login (Users)</span>${linkedUser ? `<span class="text-light-primary font-mono">${UI.esc(linkedUser.userId)} (${UI.esc(linkedUser.systemRole)})</span>` : `<span class="text-light-on-surface-variant">No login (Contact only)</span>`}</div>
            </div>
          ` : ''}
          ${c.caregiverMeta ? `
            <div class="rounded border border-light-outline-variant p-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div><span class="text-[11px] text-light-on-surface-variant block">Caregiver ID</span><strong>${UI.esc(cg.caregiverId)}</strong></div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Qualification</span>${UI.esc(cg.qualification)}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Shift</span>${UI.esc(cg.shift)}</div>
            </div>
          ` : ''}
          ${c.doctorMeta ? `
            <div class="rounded border border-light-outline-variant p-3 grid grid-cols-2 gap-3">
              <div><span class="text-[11px] text-light-on-surface-variant block">Specialization</span><strong>${UI.esc(doc.specialization)}</strong></div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Medical Reg. No.</span>${UI.esc(doc.regNo || '—')}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Hospital / Clinic</span>${UI.esc(doc.hospital || '—')}</div>
              <div><span class="text-[11px] text-light-on-surface-variant block">Associated Seniors</span>${UI.esc(doc.associatedSeniors || '—')}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (tab === 'Family') {
      const rels = c.relationships || [];
      const famRecords = D.familyContacts.filter((f) => f.contactId === cid);
      return `
        <div class="flex flex-col gap-3">
          <div class="flex justify-end">
            ${UI.btnSecondary({ label: 'Add Relationship', icon: 'group_add', onclick: `window.SCUI.closeDrawer(); window.SCContacts.openRelationshipModal('${UI.esc(cid)}')` })}
          </div>
          ${rels.length ? rels.map((r) => `
            <div class="rounded border border-light-outline-variant p-3 flex items-center justify-between text-body-sm">
              <div>
                <button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.name)}</button>
                <span class="text-light-on-surface-variant"> (${UI.esc(r.relation)}) · Linked ID: <span class="font-mono">${UI.esc(r.contactId)}</span></span>
              </div>
              <div class="flex gap-1">${r.isPrimary ? UI.statusBadge('Active').replace('Active', 'Primary') : ''}${r.isEmergency ? UI.statusBadge('High').replace('High', 'Emergency') : ''}</div>
            </div>
          `).join('') : ''}
          ${famRecords.map((f) => `
            <div class="rounded border border-light-outline-variant p-3 flex items-center justify-between text-body-sm">
              <div><strong>${UI.esc(f.contactName)}</strong> (${UI.esc(f.relationship)}) · ${UI.esc(f.mobile)}</div>
              <div class="flex gap-1">${f.isPrimary ? UI.statusBadge('Active').replace('Active', 'Primary') : ''}${f.isEmergency ? UI.statusBadge('High').replace('High', 'Emergency') : ''}</div>
            </div>
          `).join('')}
          ${!rels.length && !famRecords.length ? UI.emptyState({ title: 'No linked relationships yet' }) : ''}
        </div>
      `;
    }

    if (tab === 'Memberships') {
      const mems = D.memberships.filter((m) => m.contactId === cid);
      const beds = [];
      D.rooms.forEach((r) => r.beds.forEach((b) => { if (b.occupantContactId === cid) beds.push(`${r.roomNo} / ${b.bedNo} (${b.accommodationType})`); }));
      return `
        <div class="flex flex-col gap-3 text-body-sm">
          ${member ? `
            <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-wrap justify-between gap-2">
              <div>Member ID: <strong>${UI.esc(member.memberId)}</strong> · Care Type: <strong>${UI.esc(member.memberType)}</strong></div>
              <div>Room/Bed: <strong>${beds.length ? UI.esc(beds.join(', ')) : 'Day Care (No permanent room)'}</strong></div>
            </div>
          ` : ''}
          ${UI.dataTable({
            showPagination: false,
            rows: mems,
            emptyOptions: { title: 'No memberships assigned yet' },
            columns: [
              { label: 'Membership ID', key: 'membershipId' },
              { label: 'Plan', key: 'planName' },
              { label: 'Validity', render: (r) => `${r.startDate} → ${r.endDate}` },
              { label: 'Amount', render: (r) => D.formatCurrency(r.netAmount) },
              { label: 'Status', render: (r) => UI.statusBadge(r.membershipStatus) }
            ]
          })}
          <div>
            <div class="font-title text-title-md mb-1.5">Treatment Session Packages &amp; Consultations</div>
            ${UI.dataTable({
              showPagination: false,
              rows: (D.patientPackages || []).filter((p) => p.contactId === cid),
              emptyOptions: { title: 'No session packages assigned' },
              columns: [
                { label: 'Package', key: 'packageName' },
                { label: 'Remaining', render: (r) => `${r.remainingSessions} / ${r.totalSessions}` },
                { label: 'Expires', render: (r) => r.expiryDate || 'No expiry' },
                { label: 'Status', render: (r) => UI.statusBadge(r.status) }
              ]
            })}
          </div>
          <div>
            ${UI.dataTable({
              showPagination: false,
              rows: (D.consultations || []).filter((c) => c.contactId === cid),
              emptyOptions: { title: 'No consultations linked' },
              columns: [
                { label: 'Consultation', key: 'consultationId' },
                { label: 'Visit Type', key: 'visitType' },
                { label: 'Diagnosis', key: 'diagnosis' },
                { label: 'Status', render: (r) => UI.statusBadge(r.status) }
              ]
            })}
          </div>
        </div>
      `;
    }

    if (tab === 'Leads') {
      const linkedLeads = D.leads.filter((l) => l.existingContactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: linkedLeads,
        emptyOptions: { title: 'No leads linked to this Contact ID', actionHtml: UI.btnSecondary({ label: 'Create Lead', icon: 'add', onclick: `window.SCUI.closeDrawer(); window.SCContacts.createLeadFromContact('${UI.esc(cid)}')` }) },
        columns: [
          { label: 'Lead ID', key: 'leadId' },
          { label: 'Plan', key: 'interestedPlan' },
          { label: 'Source', key: 'leadSource' },
          { label: 'Assigned Staff', key: 'assignedStaff' },
          { label: 'Follow-up', key: 'followUpDate' },
          { label: 'Status', render: (r) => UI.statusBadge(r.leadStatus) }
        ]
      });
    }

    if (tab === 'Billing') {
      const invs = D.invoices.filter((i) => i.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: invs,
        emptyOptions: { title: 'No billing records for this contact' },
        columns: [
          { label: 'Invoice #', key: 'invoiceNo' },
          { label: 'Category', key: 'category' },
          { label: 'Amount', render: (r) => D.formatCurrency(r.amount) },
          { label: 'Paid', render: (r) => D.formatCurrency(r.paidAmount) },
          { label: 'Outstanding', render: (r) => D.formatCurrency(r.outstandingAmount) },
          { label: 'Status', render: (r) => UI.statusBadge(r.paymentStatus) },
          { label: 'Receipt', render: (r) => `<button type="button" onclick="window.SCSales.openReceiptModal('${UI.esc(r.invoiceNo)}')" class="text-label-sm text-light-primary hover:underline">Receipt</button>` }
        ]
      });
    }

    if (tab === 'Documents') {
      const linkedCentralDocs = (D.documents || [])
        .filter((d) => d.contactId === cid || d.guardianContactId === cid)
        .map((d) => ({ title: d.title, category: `${d.category} · ${d.docType}`, accessLevel: d.accessLevel, date: d.uploadDate }));
      const docs = [...(c.documents || []), ...linkedCentralDocs];
      const visibleDocs = isAdmin() ? docs : docs.filter((d) => d.accessLevel !== 'Restricted');
      return `
        ${!isAdmin() && docs.length > visibleDocs.length ? `<div class="rounded bg-light-warning-container p-2.5 text-label-sm mb-2">Role-based access: Restricted medical/employee documents hidden for Staff role.</div>` : ''}
        ${UI.dataTable({
          showPagination: false,
          rows: visibleDocs,
          emptyOptions: { title: 'No accessible documents' },
          columns: [
            { label: 'Title', key: 'title' },
            { label: 'Category', key: 'category' },
            { label: 'Date', key: 'date' },
            { label: 'Access', render: (r) => UI.statusBadge(r.accessLevel === 'Restricted' ? 'High' : 'Active').replace('High', 'Restricted').replace('Active', r.accessLevel || 'Standard') }
          ]
        })}
      `;
    }

    // Activity Timeline
    const logs = c.activityLog || [];
    return logs.length ? `
      <div class="divide-y divide-light-outline-variant border border-light-outline-variant rounded-md">
        ${logs.map((l) => `
          <div class="p-3 flex items-start justify-between gap-3 text-body-sm">
            <div><strong class="text-light-on-surface">${UI.esc(l.action)}</strong><div class="text-label-sm text-light-on-surface-variant">${UI.esc(l.details)}</div></div>
            <span class="font-mono text-mono-sm text-light-on-surface-variant shrink-0">${UI.esc(l.timestamp)}</span>
          </div>
        `).join('')}
      </div>
    ` : UI.emptyState({ title: 'No activity logged yet' });
  }

  function _switchTab(tab) { openDetails(state.drawerContactId, tab); }

  /* =========================================================
   * SECTIONS 5, 6, 7: ACTIONS (Relationship, Convert, Link User, Deactivate)
   * ========================================================= */
  function openRelationshipModal(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    UI.openModal({
      title: `Link Relationship — ${c.name}`,
      subtitle: 'Reuse an existing Contact ID without creating a duplicate contact.',
      bodyHtml: `
        <form id="rel-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'rf-target', label: 'Select Existing Contact', options: D.contacts.filter((x) => x.contactId !== contactId).map((x) => ({ value: x.contactId, label: `${x.contactId} — ${x.name} (${getContactCats(x).join(', ')})` })), required: true })}
          ${UI.formInput({ id: 'rf-rel', label: 'Relationship', required: true, placeholder: 'Son, Daughter, Guardian, Spouse...' })}
          <div class="flex gap-6">
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="rf-prim" type="checkbox" class="rounded border-light-outline text-light-primary" /> Primary Contact</label>
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="rf-emg" type="checkbox" checked class="rounded border-light-outline text-light-primary" /> Emergency Contact</label>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Relationship', icon: 'link', onclick: `window.SCContacts.saveRelationship('${UI.esc(contactId)}')` })}
      `
    });
  }

  function saveRelationship(contactId) {
    const D = window.SCData;
    const form = document.getElementById('rel-form');
    if (!form.reportValidity()) return;
    const c = D.contacts.find((x) => x.contactId === contactId);
    const targetId = document.getElementById('rf-target').value;
    const target = D.contacts.find((x) => x.contactId === targetId);
    const relation = document.getElementById('rf-rel').value.trim();
    if (!c || !target) return;
    c.relationships = c.relationships || [];
    c.relationships.unshift({ contactId: targetId, name: target.name, relation, isPrimary: document.getElementById('rf-prim').checked, isEmergency: document.getElementById('rf-emg').checked });
    c.activityLog = c.activityLog || [];
    c.activityLog.unshift({ timestamp: `${D.TODAY} 15:36`, action: 'Relationship Linked', details: `Linked ${target.name} (${targetId}) as ${relation}` });
    window.SCUI.closeModal();
    window.SCUI.toast(`Linked ${target.name} to ${c.name}`);
    openDetails(contactId, 'Family');
  }

  function openConvertToMemberModal(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    const activePlans = D.plans.filter((p) => p.status === 'Active');
    const availBeds = [];
    D.rooms.forEach((r) => r.beds.forEach((b) => { if (b.status === 'Available') availBeds.push({ value: `${r.roomNo}::${b.bedNo}`, label: `${b.bedNo} (${r.roomType} · ${r.usageType})` }); }));

    UI.openModal({
      title: `Convert to Senior Care Member — ${c.name}`,
      subtitle: `Preserves unique Contact ID ${c.contactId} without creating duplicate records.`,
      bodyHtml: `
        <form id="cmem-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.selectInput({ id: 'cm-type', label: 'Care Type', value: c.seniorMeta?.careType || 'Day Care', options: ['Day Care', 'Residential'], onchange: "document.getElementById('cm-bed-wrap').classList.toggle('hidden', this.value !== 'Residential')" })}
          ${UI.selectInput({ id: 'cm-plan', label: 'Membership Plan', options: activePlans.map((p) => ({ value: p.planId, label: `${p.planName} (${D.formatCurrency(p.price)})` })) })}
          <div id="cm-bed-wrap" class="sm:col-span-2 hidden">
            ${UI.selectInput({ id: 'cm-bed', label: 'Initiate Room / Bed Allocation', options: [{ value: '', label: 'Allocate later' }, ...availBeds] })}
          </div>
          <div class="sm:col-span-2">${UI.formInput({ id: 'cm-care', label: 'Care-Specific Notes / Conditions', value: c.seniorMeta?.specialNotes || '' })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Register & Assign Membership', icon: 'how_to_reg', onclick: `window.SCContacts.confirmConvertToMember('${UI.esc(contactId)}')` })}
      `
    });
  }

  function confirmConvertToMember(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    const careType = document.getElementById('cm-type').value;
    const plan = D.plans.find((p) => p.planId === document.getElementById('cm-plan').value) || D.plans[0];
    if (!c.categories.includes('Senior Citizen')) c.categories.push('Senior Citizen');

    const initials = getInitials(c.name);
    if (!D.getMemberByContactId(contactId)) {
      D.members.unshift({
        memberId: 'SCM-' + (101 + D.members.length),
        contactId,
        name: c.name,
        mobile: c.mobile,
        email: c.email,
        age: c.age || 70,
        gender: c.gender || 'Not Specified',
        bloodGroup: c.bloodGroup || 'O+',
        memberType: careType,
        planName: plan.planName,
        membershipStatus: 'Active',
        joinDate: D.TODAY,
        specialAttention: false,
        allergies: ['None known'],
        conditions: [document.getElementById('cm-care').value.trim() || 'General Care'],
        medications: [],
        careRequirements: [],
        dietPlan: 'Regular Senior Nutrition',
        doctorName: 'Dr. Meera Deshmukh',
        doctorPhone: '+91 98201 11201',
        emergencyHospital: 'Deenanath Mangeshkar Hospital',
        avatarBg: 'bg-light-primary-container text-light-primary',
        initials
      });
    }

    const memId = 'MEM-' + (2001 + D.memberships.length);
    D.memberships.unshift({
      membershipId: memId,
      contactId,
      memberName: c.name,
      planId: plan.planId,
      planName: plan.planName,
      membershipType: plan.membershipType,
      durationLabel: plan.duration,
      durationDays: plan.durationDays,
      startDate: D.TODAY,
      endDate: '2027-01-01',
      basePrice: plan.price,
      registrationFee: 0,
      securityDeposit: plan.securityDeposit || 0,
      discount: 0,
      taxAmount: 0,
      amount: plan.price,
      netAmount: plan.price,
      paidAmount: plan.price,
      outstandingAmount: 0,
      paymentStatus: 'Paid',
      membershipStatus: 'Active',
      assignedBy: D.currentUser.fullName,
      includedServicesSnapshot: [...plan.includedServices],
      additionalServices: [],
      usageLimits: plan.maxVisits ? `${plan.maxVisits} visits` : 'Unlimited',
      termsSnapshot: plan.terms || '',
      renewalHistory: [],
      planChangeHistory: [],
      suspensionHistory: [],
      cancellationHistory: null,
      activityLog: [{ timestamp: `${D.TODAY} 15:38`, action: 'Converted from Contact', details: `Enrolled via ${contactId}`, actor: D.currentUser.fullName }]
    });

    if (careType === 'Residential') {
      const bedVal = document.getElementById('cm-bed')?.value;
      if (bedVal) {
        const [rNo, bNo] = bedVal.split('::');
        const room = D.rooms.find((r) => r.roomNo === rNo);
        const bed = room?.beds.find((b) => b.bedNo === bNo);
        if (bed) {
          bed.status = 'Occupied';
          bed.occupantContactId = contactId;
          bed.occupantName = c.name;
          bed.accommodationType = 'Permanent Residential';
          bed.allocationDate = D.TODAY;
        }
      }
    }

    c.activityLog = c.activityLog || [];
    c.activityLog.unshift({ timestamp: `${D.TODAY} 15:38`, action: 'Converted to Member', details: `Assigned ${plan.planName} (${memId})` });
    UI.closeModal();
    UI.toast(`Converted ${c.name} (${contactId}) to ${careType} Member`);
    window.SCApp.refresh();
  }

  function openLinkUserModal(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    UI.openModal({
      title: `Link System User Account — ${c.name}`,
      subtitle: `Creates a login credential linked to Contact ID ${c.contactId} without duplicating the contact.`,
      bodyHtml: `
        <form id="lu-form" class="flex flex-col gap-gutter-md">
          ${UI.formInput({ id: 'lu-uname', label: 'System Username', value: (c.firstName + '.' + c.lastName).toLowerCase().replace(/\s+/g, ''), required: true })}
          ${UI.selectInput({ id: 'lu-role', label: 'System Role & Permissions', options: ['Care Coordinator', 'Doctor / Clinical Admin', 'Admissions & Sales', 'Billing Staff'] })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Link User Account', icon: 'admin_panel_settings', onclick: `window.SCContacts.confirmLinkUser('${UI.esc(contactId)}')` })}
      `
    });
  }

  function confirmLinkUser(contactId) {
    const D = window.SCData;
    const form = document.getElementById('lu-form');
    if (!form.reportValidity()) return;
    const c = D.contacts.find((x) => x.contactId === contactId);
    const userId = 'USR-0' + (D.systemUsers.length + 3);
    const role = document.getElementById('lu-role').value;
    D.systemUsers.push({
      userId,
      contactId,
      username: document.getElementById('lu-uname').value.trim(),
      systemRole: role,
      status: 'Active',
      lastLogin: 'Never (Newly Provisioned)'
    });
    if (c) {
      c.activityLog = c.activityLog || [];
      c.activityLog.unshift({ timestamp: `${D.TODAY} 15:40`, action: 'User Account Linked', details: `Provisioned ${userId} (${role}) linked to ${contactId}` });
    }
    window.SCUI.closeModal();
    window.SCUI.toast(`Linked system user ${userId} to ${contactId}`);
    window.SCApp.refresh();
  }

  function createLeadFromContact(contactId) {
    const D = window.SCData;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;
    const nextId = 'LD-' + (301 + D.leads.length);
    D.leads.unshift({
      leadId: nextId,
      pipeline: 'Sales',
      marketingStage: 'Stage 1',
      name: c.name,
      mobile: c.mobile,
      email: c.email,
      address: c.address,
      age: c.age || 70,
      enquiryType: 'Day Care',
      enquiryDate: D.TODAY,
      interestedPlan: D.plans[2].planName,
      leadSource: 'Walk-in',
      assignedStaff: D.currentUser.fullName,
      followUpDate: D.TODAY,
      leadStatus: 'New',
      existingContactId: c.contactId,
      remarks: `Created from Contact ${c.contactId}`
    });
    if (!c.categories.includes('Lead / Prospective Customer')) c.categories.push('Lead / Prospective Customer');
    c.activityLog = c.activityLog || [];
    c.activityLog.unshift({ timestamp: `${D.TODAY} 15:41`, action: 'Lead Created', details: `Created lead ${nextId} linked to ${c.contactId}` });
    window.SCUI.toast(`Created lead ${nextId} linked to ${c.contactId}`);
    window.location.hash = '#leads';
  }

  function handleAction(contactId, action) {
    if (!action) return;
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!c) return;

    if (action === 'addCat') return openContactModal(contactId);
    if (action === 'addRel') return openRelationshipModal(contactId);
    if (action === 'createLead') return createLeadFromContact(contactId);
    if (action === 'convertMember') return openConvertToMemberModal(contactId);
    if (action === 'linkUser') return openLinkUserModal(contactId);
    if (action === 'toggleStatus') {
      const next = (c.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
      UI.confirmDialog({
        title: `${next === 'Inactive' ? 'Deactivate' : 'Reactivate'} Contact (${c.contactId})`,
        message: next === 'Inactive'
          ? `Deactivating ${c.name} preserves all historical memberships, invoices, and care records.`
          : `Reactivate ${c.name} (${c.contactId})?`,
        confirmLabel: next === 'Inactive' ? 'Deactivate' : 'Reactivate',
        tone: next === 'Inactive' ? 'danger' : 'primary',
        onConfirm: () => {
          c.status = next;
          c.activityLog = c.activityLog || [];
          c.activityLog.unshift({ timestamp: `${D.TODAY} 15:42`, action: `Contact ${next === 'Inactive' ? 'Deactivated' : 'Reactivated'}`, details: 'Historical records preserved' });
          UI.toast(`${c.name} marked ${next}`);
          window.SCApp.refresh();
        }
      });
    }
    if (action === 'deleteContact') {
      if (!isAdmin()) return UI.toast('Only Owner / Admin can delete contacts.', 'error');
      const blockers = window.SCDeletions.checkContactDependencies(contactId);
      window.SCDeletions.confirmDeleteWithReason({
        entityType: 'Contact',
        entityLabel: 'contact',
        recordName: c.name,
        subInfo: c.contactId,
        recordId: c.contactId,
        blockers,
        onDeactivate: () => {
          c.status = 'Inactive';
          c.activityLog = c.activityLog || [];
          c.activityLog.unshift({ timestamp: `${D.TODAY} 10:37`, action: 'Contact Deactivated', details: 'Deactivated safely preserving linked history' });
          UI.toast(`${c.name} deactivated (historical records preserved)`);
          window.SCApp.refresh();
        },
        onDelete: () => {
          const idx = D.contacts.findIndex((x) => x.contactId === contactId);
          if (idx === -1) return false;
          D.contacts.splice(idx, 1);
        }
      });
    }
  }

  function setRole(r) { state.role = r; window.SCApp.refresh(); }
  function toggleDashboard() { state.showDashboard = !state.showDashboard; window.SCApp.refresh(); }
  function setQuickTab(t) { state.quickTab = t; state.page = 1; window.SCApp.refresh(); }
  function setPage(p) { state.page = p; window.SCApp.refresh(); }

  return {
    render,
    bindEvents,
    setRole,
    toggleDashboard,
    setQuickTab,
    setPage,
    openContactModal,
    _toggleCategorySections,
    mergeIntoExisting,
    saveContact,
    openDetails,
    _switchTab,
    openRelationshipModal,
    saveRelationship,
    openConvertToMemberModal,
    confirmConvertToMember,
    openLinkUserModal,
    confirmLinkUser,
    createLeadFromContact,
    handleAction
  };
})();
