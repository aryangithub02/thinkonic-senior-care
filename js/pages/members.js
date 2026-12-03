/**
 * MEMBERS SECTION — Modules 5–8:
 * 5. Member Directory (Centralized Ping Contacts + 12-tab Member Profile Drawer)
 * 6. Attendance (Daily & Monthly views, Check-in/out, Manual entry, WhatsApp family alerts)
 * 7. Health Records (Observations table + SVG trend chart, Medical Docs, Access Control)
 * 8. Family & Emergency Contacts (Linked to Contact ID)
 */
window.SCMembers = (function () {
  const state = {
    dirSearch: '',
    dirType: '',
    dirStatus: '',
    profileContactId: '',
    profileTab: 'Personal Information',
    attTab: 'members', // 'members' | 'staff'
    attView: 'daily',
    attDate: window.SCData.TODAY,
    attSearch: '',
    attMember: '',
    attStatus: '',
    healthMember: 'CNT-1001',
    healthObsType: '',
    healthRole: 'Doctor / Clinical Admin',
    healthTab: 'Observations',
    famSearch: '',
    famMember: ''
  };

  /* =========================================================
   * MODULE 5: MEMBER DIRECTORY
   * ========================================================= */
  function renderDirectory() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.members.filter((m) => {
      const q = state.dirSearch.trim().toLowerCase();
      const matchQ = !q || `${m.memberId} ${m.contactId} ${m.name} ${m.mobile} ${m.planName}`.toLowerCase().includes(q);
      const matchType = !state.dirType || m.memberType === state.dirType;
      const matchStatus = !state.dirStatus || m.membershipStatus === state.dirStatus;
      return matchQ && matchType && matchStatus;
    });

    const columns = [
      { label: 'Member ID', render: (r) => `<div class="font-mono text-mono-sm font-medium">${UI.esc(r.memberId)}</div><div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>` },
      { label: 'Photograph', render: (r) => `<div class="w-9 h-9 rounded-full ${r.avatarBg} flex items-center justify-center font-title text-label-lg font-semibold">${UI.esc(r.initials)}</div>` },
      { label: 'Member Name', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.name)}</button>${r.specialAttention ? ' <span class="ml-1 inline-flex items-center rounded bg-red-50 text-light-error px-1.5 py-0.5 text-[10px] font-semibold">Priority Care</span>' : ''}` },
      { label: 'Contact Number', render: (r) => `<span class="tabular-nums">${UI.esc(r.mobile)}</span>` },
      { label: 'Age', render: (r) => `<span class="tabular-nums">${UI.esc(r.age)} yrs</span>` },
      { label: 'Membership Plan', key: 'planName' },
      { label: 'Member Type', render: (r) => UI.statusBadge(r.memberType) },
      { label: 'Membership Status', render: (r) => UI.statusBadge(r.membershipStatus) },
      {
        label: 'Admission Docs',
        render: (r) => {
          if (!window.SCDocuments) return '—';
          const ev = window.SCDocuments.evaluateMemberChecklist(r.contactId);
          return `<button type="button" onclick="window.SCDocuments.openChecklistFor('${UI.esc(r.contactId)}')" class="text-left">${ev.ready ? UI.statusBadge('Verified').replace('Verified', 'Docs Ready') : UI.statusBadge('Pending').replace('Pending', `${ev.verifiedCount}/${ev.totalChecklist} Docs`)}</button>`;
        }
      },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">Profile</button>
            <button type="button" onclick="window.SCMembers.openMemberModal('${UI.esc(r.contactId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Member Directory',
        description: 'Senior citizens linked to the centralized Ping Contacts database (shared with Physiotherapy & Guest House).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Members' }, { label: 'Member Directory' }],
        actionsHtml: UI.btnPrimary({ label: 'Add Member', icon: 'person_add', onclick: "window.SCMembers.openMemberModal()" })
      })}

      ${UI.searchFilterBar({
        id: 'dir-filter-bar',
        searchId: 'dir-search-input',
        placeholder: 'Search Member ID, Contact ID, name, mobile or plan...',
        searchValue: state.dirSearch,
        rightLabel: `${filtered.length} members`,
        filters: [
          { id: 'dir-type-filter', label: 'Member Type', value: state.dirType, options: [{ value: '', label: 'All member types' }, 'Day Care', 'Residential'] },
          { id: 'dir-status-filter', label: 'Status', value: state.dirStatus, options: [{ value: '', label: 'All statuses' }, 'Active', 'Expiring Soon', 'Expired', 'Suspended'] }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindDirectoryEvents() {
    const s = document.getElementById('dir-search-input');
    const t = document.getElementById('dir-type-filter');
    const st = document.getElementById('dir-status-filter');
    if (s) s.addEventListener('input', (e) => { state.dirSearch = e.target.value; window.SCApp.refresh({ focusId: 'dir-search-input' }); });
    if (t) t.addEventListener('change', (e) => { state.dirType = e.target.value; window.SCApp.refresh(); });
    if (st) st.addEventListener('change', (e) => { state.dirStatus = e.target.value; window.SCApp.refresh(); });
  }

  function openMemberModal(contactId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = contactId ? D.getMemberByContactId(contactId) : null;
    const contact = contactId ? D.contacts.find((c) => c.contactId === contactId) : null;
    const unlinkedContacts = D.contacts.filter((c) => !D.members.some((m) => m.contactId === c.contactId));

    UI.openModal({
      title: existing ? `Edit Member — ${existing.name}` : 'Register Senior Care Member',
      subtitle: existing ? `Centralized Ping Contact ID: ${existing.contactId}` : 'Link an existing Ping Contact or create one centralized Contact record.',
      bodyHtml: `
        <form id="member-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${!existing && unlinkedContacts.length ? `
            <div class="sm:col-span-2">
              ${UI.selectInput({
                id: 'mf-link-contact',
                label: 'Use Existing Ping Contact (Prevents Duplicates)',
                options: [{ value: '__NEW__', label: '+ Create New Centralized Ping Contact' }, ...unlinkedContacts.map((c) => ({ value: c.contactId, label: `${c.contactId} — ${c.name} (${c.servicesUsed.join(', ')})` }))],
                onchange: 'window.SCMembers._prefillContact(this.value)'
              })}
            </div>
          ` : ''}
          ${UI.formInput({ id: 'mf-name', label: 'Full Name', value: existing?.name || '', required: true })}
          ${UI.formInput({ id: 'mf-mobile', label: 'Contact Number', value: existing?.mobile || '', required: true })}
          ${UI.formInput({ id: 'mf-email', label: 'Email', type: 'email', value: existing?.email || '' })}
          ${UI.formInput({ id: 'mf-age', label: 'Age', type: 'number', min: 50, max: 110, value: existing?.age || '', required: true })}
          ${UI.selectInput({ id: 'mf-gender', label: 'Gender', value: existing?.gender || 'Male', options: ['Male', 'Female', 'Other'] })}
          ${UI.selectInput({ id: 'mf-blood', label: 'Blood Group', value: existing?.bloodGroup || 'O+', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] })}
          ${UI.selectInput({ id: 'mf-type', label: 'Member Type', value: existing?.memberType || 'Day Care', options: ['Day Care', 'Residential'] })}
          ${UI.selectInput({ id: 'mf-plan', label: 'Membership Plan', value: existing?.planName || D.plans[2].planName, options: D.plans.map((p) => p.planName) })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'mf-address', label: 'Residential Address', value: contact?.address || '' })}</div>
          ${UI.formInput({ id: 'mf-conditions', label: 'Existing Conditions (comma-separated)', value: (existing?.conditions || []).join(', ') })}
          ${UI.formInput({ id: 'mf-allergies', label: 'Allergies (comma-separated)', value: (existing?.allergies || []).join(', ') })}
          <div class="sm:col-span-2 flex items-center gap-2 pt-1">
            <input id="mf-special" type="checkbox" ${existing?.specialAttention ? 'checked' : ''} class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
            <label for="mf-special" class="font-body text-body-sm text-light-on-surface">Flag as requiring Special Care Attention on Dashboard</label>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Update Member' : 'Register Member', icon: 'save', onclick: `window.SCMembers.saveMember('${UI.esc(contactId)}')` })}
      `
    });
  }

  function _prefillContact(cid) {
    if (!cid || cid === '__NEW__') return;
    const c = window.SCData.contacts.find((x) => x.contactId === cid);
    if (!c) return;
    document.getElementById('mf-name').value = c.name;
    document.getElementById('mf-mobile').value = c.mobile;
    document.getElementById('mf-email').value = c.email;
    document.getElementById('mf-age').value = c.age;
    document.getElementById('mf-address').value = c.address;
  }

  function saveMember(existingContactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('member-form');
    if (!form.reportValidity()) return;

    const name = document.getElementById('mf-name').value.trim();
    const mobile = document.getElementById('mf-mobile').value.trim();
    const email = document.getElementById('mf-email').value.trim();
    const age = Number(document.getElementById('mf-age').value);
    const gender = document.getElementById('mf-gender').value;
    const bloodGroup = document.getElementById('mf-blood').value;
    const memberType = document.getElementById('mf-type').value;
    const planName = document.getElementById('mf-plan').value;
    const address = document.getElementById('mf-address').value.trim();
    const conditions = document.getElementById('mf-conditions').value.split(',').map((s) => s.trim()).filter(Boolean);
    const allergies = document.getElementById('mf-allergies').value.split(',').map((s) => s.trim()).filter(Boolean);
    const specialAttention = document.getElementById('mf-special').checked;

    if (existingContactId) {
      const m = D.getMemberByContactId(existingContactId);
      const c = D.contacts.find((x) => x.contactId === existingContactId);
      if (m) Object.assign(m, { name, mobile, email, age, gender, bloodGroup, memberType, planName, conditions, allergies, specialAttention });
      if (c) Object.assign(c, { name, mobile, email, age, gender, address });
      UI.toast(`Updated member ${name} (${existingContactId})`);
    } else {
      const linkSel = document.getElementById('mf-link-contact');
      let contactId = linkSel && linkSel.value !== '__NEW__' ? linkSel.value : '';
      if (!contactId) {
        contactId = 'CNT-' + (1001 + D.contacts.length);
        D.contacts.push({ contactId, name, mobile, email, age, gender, dob: '', address, servicesUsed: ['Senior Care'], createdAt: D.TODAY });
      } else {
        const c = D.contacts.find((x) => x.contactId === contactId);
        if (c && !c.servicesUsed.includes('Senior Care')) c.servicesUsed.push('Senior Care');
      }
      const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      D.members.unshift({
        memberId: 'SCM-' + (101 + D.members.length),
        contactId,
        name,
        mobile,
        email,
        age,
        gender,
        bloodGroup,
        memberType,
        planName,
        membershipStatus: 'Active',
        joinDate: D.TODAY,
        specialAttention,
        allergies: allergies.length ? allergies : ['None known'],
        conditions: conditions.length ? conditions : ['General Wellness'],
        medications: [],
        careRequirements: [],
        dietPlan: 'Regular Senior Nutrition',
        doctorName: 'Dr. Meera Deshmukh',
        doctorPhone: '+91 98201 11201',
        emergencyHospital: 'Deenanath Mangeshkar Hospital',
        avatarBg: 'bg-light-primary-container text-light-primary',
        initials
      });
      UI.toast(`Registered ${name} (${contactId})`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  /* 12-Tab Member Profile Drawer */
  function openMemberProfile(contactId, tabName = '') {
    state.profileContactId = contactId;
    if (tabName) state.profileTab = tabName;
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.getMemberByContactId(contactId);
    const c = D.contacts.find((x) => x.contactId === contactId);
    if (!m) return;

    const allTabs = [
      'Personal Information',
      'Family & Emergency Contacts',
      'Membership Details',
      'Health Records',
      'Care Requirements',
      'Diet Information',
      'Attendance History',
      'Activities',
      'Room Allocation',
      'Visitors',
      'Incidents',
      'Documents'
    ];

    const bodyHtml = `
      <div class="flex flex-col gap-gutter-lg">
        <!-- Member Header Card -->
        <div class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-full ${m.avatarBg} flex items-center justify-center font-headline font-bold text-lg">${UI.esc(m.initials)}</div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-headline text-headline-sm text-light-on-surface">${UI.esc(m.name)}</h3>
                ${UI.statusBadge(m.memberType)}
                ${UI.statusBadge(m.membershipStatus)}
              </div>
              <div class="font-mono text-mono-sm text-light-on-surface-variant mt-0.5">
                Centralized Contact ID: <strong class="text-light-primary">${UI.esc(m.contactId)}</strong> · Member ID: ${UI.esc(m.memberId)}
              </div>
              <div class="flex flex-wrap gap-1 mt-1.5">
                ${(c?.servicesUsed || ['Senior Care']).map((svc) => `<span class="rounded bg-light-surface-container px-2 py-0.5 font-label text-[11px] text-light-on-secondary-container">Ping: ${UI.esc(svc)}</span>`).join('')}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${UI.btnSecondary({ label: 'Edit Profile', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCMembers.openMemberModal('${UI.esc(m.contactId)}')` })}
          </div>
        </div>

        <!-- 12 Profile Tabs -->
        <div class="flex flex-wrap gap-1 border-b border-light-outline-variant pb-2">
          ${allTabs.map((t) => `
            <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(m.contactId)}', '${UI.esc(t)}')"
              class="px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${state.profileTab === t ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface'}">
              ${UI.esc(t)}
            </button>
          `).join('')}
        </div>

        <!-- Active Tab Content -->
        <div>${renderProfileTabContent(m, c, state.profileTab)}</div>
      </div>
    `;

    UI.openDrawer({
      title: `Member Profile — ${m.name}`,
      subtitle: `Centralized Contact ID: ${m.contactId} · Age ${m.age} (${m.gender})`,
      bodyHtml,
      width: 'max-w-4xl'
    });
  }

  function renderProfileTabContent(m, c, tab) {
    const D = window.SCData;
    const UI = window.SCUI;
    const cid = m.contactId;

    if (tab === 'Personal Information') {
      return `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-body-sm">
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Centralized Ping Contact ID</span><strong class="font-mono text-light-primary">${UI.esc(cid)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Senior Care Member ID</span><strong>${UI.esc(m.memberId)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Mobile Number</span>${UI.esc(m.mobile)}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Email</span>${UI.esc(m.email)}</div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Age / Gender / Blood Group</span>${UI.esc(m.age)} yrs · ${UI.esc(m.gender)} · <strong>${UI.esc(m.bloodGroup)}</strong></div>
          <div class="rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Joined On</span>${UI.esc(m.joinDate)}</div>
          <div class="sm:col-span-2 rounded border border-light-outline-variant p-3"><span class="text-label-sm text-light-on-surface-variant block">Address</span>${UI.esc(c?.address || '—')}</div>
        </div>
      `;
    }
    if (tab === 'Family & Emergency Contacts') {
      const fams = D.familyContacts.filter((f) => f.contactId === cid);
      return fams.length ? fams.map((f) => `
        <div class="rounded border border-light-outline-variant p-3 mb-2 flex items-center justify-between gap-3">
          <div>
            <div class="font-medium">${UI.esc(f.contactName)} <span class="text-light-on-surface-variant font-normal">(${UI.esc(f.relationship)})</span></div>
            <div class="text-label-sm text-light-on-surface-variant">${UI.esc(f.mobile)} · ${UI.esc(f.email)}</div>
          </div>
          <div class="flex gap-1">
            ${f.isPrimary ? UI.statusBadge('Active').replace('Active', 'Primary') : ''}
            ${f.isEmergency ? UI.statusBadge('High').replace('High', 'Emergency') : ''}
          </div>
        </div>
      `).join('') : UI.emptyState({ title: 'No family contacts linked yet' });
    }
    if (tab === 'Membership Details') {
      const mems = D.memberships.filter((x) => x.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: mems,
        columns: [
          { label: 'ID', key: 'membershipId' },
          { label: 'Plan', key: 'planName' },
          { label: 'Period', render: (r) => `${r.startDate} → ${r.endDate}` },
          { label: 'Amount', render: (r) => D.formatCurrency(r.netAmount) },
          { label: 'Status', render: (r) => UI.statusBadge(r.membershipStatus) }
        ]
      });
    }
    if (tab === 'Health Records') {
      const obs = D.healthObservations.filter((o) => o.contactId === cid);
      return `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm mb-4 text-body-sm">
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm text-light-on-surface-variant">Conditions</div><div class="font-medium mt-1">${UI.esc(m.conditions.join(', '))}</div></div>
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm text-light-on-surface-variant">Allergies</div><div class="font-medium text-light-error mt-1">${UI.esc(m.allergies.join(', '))}</div></div>
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm text-light-on-surface-variant">Medications</div><div class="font-medium mt-1">${UI.esc(m.medications.join('; ') || 'None')}</div></div>
        </div>
        ${UI.dataTable({
          showPagination: false,
          rows: obs,
          columns: [
            { label: 'Type', key: 'type' },
            { label: 'Value', render: (r) => `<strong>${UI.esc(r.value)}</strong> ${UI.esc(r.unit)}` },
            { label: 'Date', key: 'recordedDate' },
            { label: 'Recorded By', key: 'recordedBy' }
          ]
        })}
      `;
    }
    if (tab === 'Care Requirements') {
      const tasks = D.careTasks.filter((t) => t.contactId === cid);
      return `
        <div class="rounded border border-light-outline-variant p-3 mb-3">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <div class="text-label-sm text-light-on-surface-variant uppercase">Individual Care Requirements</div>
            <div class="flex gap-1.5">
              ${UI.btnSecondary({ label: 'Edit Requirements', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCOperations.openCareRequirementsModal('${UI.esc(cid)}')` })}
              ${UI.btnPrimary({ label: 'Assign Task', icon: 'add_task', onclick: `window.SCUI.closeDrawer(); window.SCOperations.openCareTaskModal('${UI.esc(cid)}')` })}
            </div>
          </div>
          <ul class="list-disc pl-5 text-body-sm">${m.careRequirements.length ? m.careRequirements.map((r) => `<li>${UI.esc(r)}</li>`).join('') : '<li>Standard supervision</li>'}</ul>
        </div>
        ${UI.dataTable({
          showPagination: false,
          rows: tasks,
          columns: [
            { label: 'Task', key: 'taskName' },
            { label: 'Category', key: 'category' },
            { label: 'Caregiver', key: 'caregiver' },
            { label: 'Status', render: (r) => UI.statusBadge(r.status) },
            { label: 'Remarks', key: 'remarks' }
          ]
        })}
      `;
    }
    if (tab === 'Diet Information') {
      const meals = D.mealTracking.filter((x) => x.contactId === cid);
      return `
        <div class="rounded border border-light-outline-variant p-3 mb-3 text-body-sm">
          Assigned Diet Plan: <strong>${UI.esc(m.dietPlan)}</strong>
        </div>
        ${UI.dataTable({
          showPagination: false,
          rows: meals,
          columns: [
            { label: 'Meal', key: 'category' },
            { label: 'Menu', key: 'menuItem' },
            { label: 'Status', render: (r) => UI.statusBadge(r.status) },
            { label: 'Remarks', key: 'caregiverRemarks' }
          ]
        })}
      `;
    }
    if (tab === 'Attendance History') {
      const atts = D.attendance.filter((a) => a.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: atts,
        columns: [
          { label: 'Date', key: 'date' },
          { label: 'Check-in', key: 'checkIn' },
          { label: 'Check-out', key: 'checkOut' },
          { label: 'Duration', key: 'duration' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) }
        ]
      });
    }
    if (tab === 'Activities') {
      const acts = D.activities.filter((a) => a.assignedContactIds.includes(cid));
      const paid = (D.paidSessions || []).filter((s) => s.contactId === cid);
      return `
        <div class="flex flex-col gap-4">
          <div>
            <div class="font-title text-title-md mb-2">Regular Activities (${acts.length})</div>
            ${UI.dataTable({
              showPagination: false,
              rows: acts,
              columns: [
                { label: 'Activity', key: 'name' },
                { label: 'Category', key: 'category' },
                { label: 'Schedule', render: (r) => `${r.date} ${r.startTime}-${r.endTime}` },
                { label: 'Status', render: (r) => UI.statusBadge(r.status) }
              ]
            })}
          </div>
          <div>
            <div class="font-title text-title-md mb-2">Paid Specialized Services (${paid.length})</div>
            ${UI.dataTable({
              showPagination: false,
              rows: paid,
              emptyOptions: { title: 'No paid specialized sessions booked' },
              columns: [
                { label: 'Session', key: 'sessionId' },
                { label: 'Service', key: 'serviceName' },
                { label: 'Specialist', key: 'specialistName' },
                { label: 'Schedule', render: (r) => `${r.date} ${r.startTime}-${r.endTime}` },
                { label: 'Payment', render: (r) => UI.statusBadge(r.paymentStatus) },
                { label: 'Status', render: (r) => UI.statusBadge(r.sessionStatus) }
              ]
            })}
          </div>
          <div>
            <div class="font-title text-title-md mb-2">Consultations &amp; Session Packages</div>
            ${UI.dataTable({
              showPagination: false,
              rows: (D.consultations || []).filter((c) => c.contactId === cid),
              emptyOptions: { title: 'No clinical consultations recorded' },
              columns: [
                { label: 'ID', key: 'consultationId' },
                { label: 'Date', key: 'date' },
                { label: 'Visit Type', key: 'visitType' },
                { label: 'Diagnosis', key: 'diagnosis' },
                { label: 'Status', render: (r) => UI.statusBadge(r.status) }
              ]
            })}
            <div class="mt-3">
              ${UI.dataTable({
                showPagination: false,
                rows: (D.patientPackages || []).filter((p) => p.contactId === cid),
                emptyOptions: { title: 'No treatment packages assigned' },
                columns: [
                  { label: 'Package ID', key: 'patientPackageId' },
                  { label: 'Package', key: 'packageName' },
                  { label: 'Remaining', render: (r) => `${r.remainingSessions} / ${r.totalSessions}` },
                  { label: 'Expires', render: (r) => r.expiryDate || 'No expiry' },
                  { label: 'Status', render: (r) => UI.statusBadge(r.status) }
                ]
              })}
            </div>
          </div>
        </div>
      `;
    }
    if (tab === 'Room Allocation') {
      const beds = [];
      D.rooms.forEach((r) => r.beds.forEach((b) => { if (b.occupantContactId === cid) beds.push({ roomNo: r.roomNo, roomType: r.roomType, usageType: r.usageType, ...b }); }));
      return beds.length ? UI.dataTable({
        showPagination: false,
        rows: beds,
        columns: [
          { label: 'Room / Bed', render: (r) => `${r.roomNo} / ${r.bedNo}` },
          { label: 'Zone', key: 'usageType' },
          { label: 'Accommodation', key: 'accommodationType' },
          { label: 'Since', key: 'allocationDate' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) }
        ]
      }) : UI.emptyState({ icon: 'bed', title: 'No Room or Bed Allocated', message: 'Day-care members do not require permanent room allocation unless resting bed is assigned.' });
    }
    if (tab === 'Visitors') {
      const vis = D.visitors.filter((v) => v.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: vis,
        columns: [
          { label: 'Visitor', key: 'visitorName' },
          { label: 'Relationship', key: 'relationship' },
          { label: 'Date & Entry', render: (r) => `${r.entryDate} ${r.entryTime}` },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) }
        ]
      });
    }
    if (tab === 'Incidents') {
      const incs = D.incidents.filter((i) => i.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: incs,
        columns: [
          { label: 'ID', key: 'id' },
          { label: 'Type', key: 'incidentType' },
          { label: 'Severity', render: (r) => UI.statusBadge(r.severity) },
          { label: 'Date', key: 'date' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) }
        ]
      });
    }
    if (tab === 'Documents') {
      if (window.SCDocuments) return window.SCDocuments.renderMemberDocumentsTab(cid);
      const docs = D.documents.filter((d) => d.contactId === cid);
      return UI.dataTable({
        showPagination: false,
        rows: docs,
        columns: [
          { label: 'Title', key: 'title' },
          { label: 'Type', key: 'docType' },
          { label: 'Uploaded', key: 'uploadDate' },
          { label: 'Access', key: 'accessLevel' }
        ]
      });
    }
    return '';
  }

  /* =========================================================
   * MODULE 6: ATTENDANCE
   * ========================================================= */
  function renderAttendance() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.attendance.filter((a) => {
      const q = state.attSearch.trim().toLowerCase();
      const matchQ = !q || `${a.memberName} ${a.contactId} ${a.planName}`.toLowerCase().includes(q);
      const matchDate = state.attView === 'monthly' ? a.date.startsWith(state.attDate.slice(0, 7)) : a.date === state.attDate;
      const matchMem = !state.attMember || a.contactId === state.attMember;
      const matchStatus = !state.attStatus || a.status === state.attStatus;
      return matchQ && matchDate && matchMem && matchStatus;
    });

    const columns = [
      { label: 'Member Name', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>${state.attView === 'monthly' ? `<div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.date)}</div>` : ''}` },
      { label: 'Contact ID', render: (r) => `<span class="font-mono text-mono-sm">${UI.esc(r.contactId)}</span>` },
      { label: 'Membership Plan', key: 'planName' },
      { label: 'Check-in Time', render: (r) => `<span class="tabular-nums">${UI.esc(r.checkIn || '—')}</span>` },
      { label: 'Check-out Time', render: (r) => `<span class="tabular-nums">${UI.esc(r.checkOut || '—')}</span>` },
      { label: 'Total Duration', render: (r) => `<span class="tabular-nums">${UI.esc(r.duration)}</span>` },
      { label: 'Attendance Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            ${!r.checkIn ? `<button type="button" onclick="window.SCMembers.quickCheckIn('${UI.esc(r.id)}')" class="px-2 py-1 rounded bg-light-primary text-light-on-primary text-label-sm">Check-in</button>` : ''}
            ${r.checkIn && !r.checkOut && r.duration !== 'Residential' ? `<button type="button" onclick="window.SCMembers.quickCheckOut('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Check-out</button>` : ''}
            <button type="button" onclick="window.SCMembers.sendAttendanceWhatsApp('${UI.esc(r.id)}')" title="WhatsApp Family Notification"
              class="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-label-sm hover:bg-emerald-100">
              <span class="material-symbols-outlined text-[14px]">chat</span>
              ${r.whatsappSent ? 'Notified' : 'Notify'}
            </button>
          </div>
        `
      }
    ];

    const viewToggle = `
      <div class="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
        <button type="button" onclick="window.SCMembers.setAttView('daily')" class="px-2.5 py-1 rounded text-label-sm ${state.attView === 'daily' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Daily View</button>
        <button type="button" onclick="window.SCMembers.setAttView('monthly')" class="px-2.5 py-1 rounded text-label-sm ${state.attView === 'monthly' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Monthly View</button>
      </div>
    `;

    const attModeTabs = UI.tabs({
      activeId: state.attTab,
      onChange: 'window.SCMembers.setAttTab',
      items: [
        { id: 'members', label: 'Citizen Attendance', count: filtered.length },
        { id: 'staff', label: 'Staff Attendance & Approved Leaves (L)', count: (D.leaves || []).filter((l) => l.status === 'Approved').length }
      ]
    });

    if (state.attTab === 'staff') {
      const empContacts = D.contacts.filter((c) => (c.categories || []).some((cat) => ['Employee', 'Caregiver'].includes(cat)));
      const holidaySet = new Set((D.holidays || []).map((h) => h.date));
      const baseDt = new Date(`${state.attDate || D.TODAY}T00:00:00`);
      const yr = baseDt.getFullYear();
      const mo = baseDt.getMonth();
      const daysInMonth = new Date(yr, mo + 1, 0).getDate();
      const monthPrefix = `${yr}-${String(mo + 1).padStart(2, '0')}`;
      const monthTitle = baseDt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

      const findApprovedLeave = (cid, dStr) => (D.leaves || []).find((l) =>
        l.contactId === cid && l.status === 'Approved' && dStr >= l.startDate && dStr <= l.endDate
      );

      const staffContent = state.attView === 'monthly' ? `
        <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg overflow-x-auto">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 class="font-headline text-title-md">Monthly Staff Attendance Sheet — ${UI.esc(monthTitle)}</h3>
              <p class="text-label-sm text-light-on-surface-variant">Legend: <strong class="text-amber-800">L</strong> = Approved Leave · <strong class="text-sky-700">H</strong> = Holiday · <strong class="text-emerald-700">P</strong> = Present</p>
            </div>
            <input id="att-date-filter" type="date" value="${UI.esc(state.attDate)}" class="rounded border border-light-outline-variant px-2.5 py-1 text-body-sm" />
          </div>
          <table class="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr class="border-b border-light-outline-variant text-light-on-surface-variant">
                <th class="py-2 pr-3 min-w-[160px]">Employee</th>
                ${Array.from({ length: daysInMonth }, (_, i) => `<th class="py-2 px-1 text-center">${i + 1}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-variant/60">
              ${empContacts.map((emp) => `
                <tr>
                  <td class="py-2 pr-3 font-medium whitespace-nowrap">${UI.esc(emp.name)}</td>
                  ${Array.from({ length: daysInMonth }, (_, i) => {
                    const dStr = `${monthPrefix}-${String(i + 1).padStart(2, '0')}`;
                    const lv = findApprovedLeave(emp.contactId, dStr);
                    if (lv) {
                      return `<td class="p-0.5 text-center"><button type="button" onclick="window.SCLeaves.openHistoryDrawer('${UI.esc(lv.id)}')" title="${UI.esc(lv.leaveType)}: ${UI.esc(lv.reason)}" class="w-6 h-6 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold">L</button></td>`;
                    }
                    if (holidaySet.has(dStr)) {
                      return `<td class="p-0.5 text-center"><span class="inline-flex items-center justify-center w-6 h-6 rounded bg-sky-100 text-sky-800 font-semibold" title="Holiday">H</span></td>`;
                    }
                    return `<td class="p-0.5 text-center"><span class="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-50 text-emerald-700">P</span></td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : UI.dataTable({
        showPagination: false,
        rows: empContacts.map((emp) => {
          const lv = findApprovedLeave(emp.contactId, state.attDate);
          const isHol = holidaySet.has(state.attDate);
          return {
            contactId: emp.contactId,
            name: emp.name,
            department: emp.department || 'Operations',
            code: lv ? 'L' : (isHol ? 'H' : 'P'),
            status: lv ? `Approved Leave (${lv.leaveType})` : (isHol ? 'Holiday' : 'Present'),
            leaveObj: lv || null
          };
        }),
        columns: [
          { label: 'Employee', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.name)}</button> <span class="font-mono text-[11px] text-light-on-surface-variant">(${UI.esc(r.contactId)})</span>` },
          { label: 'Department', key: 'department' },
          { label: 'Date', render: () => `<span class="tabular-nums">${UI.esc(state.attDate)}</span>` },
          { label: 'Attendance Code', render: (r) => `<span class="inline-flex items-center justify-center w-7 h-7 rounded font-bold ${r.code === 'L' ? 'bg-amber-100 text-amber-900 border border-amber-300' : r.code === 'H' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-50 text-emerald-700'}">${r.code}</span>` },
          { label: 'Status', key: 'status' },
          { label: 'Linked Leave', render: (r) => r.leaveObj ? `<button type="button" onclick="window.SCLeaves.openHistoryDrawer('${UI.esc(r.leaveObj.id)}')" class="text-label-sm text-light-primary hover:underline">${UI.esc(r.leaveObj.id)} (${r.leaveObj.startDate} → ${r.leaveObj.endDate})</button>` : '—' }
        ]
      });

      return `
        ${UI.pageHeader({
          title: 'Attendance & Leave Sheet',
          description: 'Daily citizen attendance plus employee Leave (L) & Holiday (H) reflection synced with Operations → Leaves.',
          crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Attendance' }],
          actionsHtml: `${viewToggle} ${UI.btnPrimary({ label: 'Manage Leaves', icon: 'eco', onclick: "window.location.hash='#leaves'" })}`
        })}
        ${attModeTabs}
        ${state.attView === 'daily' ? `
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-2 flex items-center justify-between text-body-sm">
            <span>Showing Employee Attendance Sheet for <strong>${UI.esc(state.attDate)}</strong> (Approved Leaves automatically show <strong>L</strong>).</span>
            <input id="att-date-filter" type="date" value="${UI.esc(state.attDate)}" class="rounded border border-light-outline-variant px-2.5 py-1 text-body-sm" />
          </div>
        ` : ''}
        ${staffContent}
      `;
    }

    return `
      ${UI.pageHeader({
        title: 'Member Attendance',
        description: 'Daily Day-Care check-in/out tracking, residential roll call, and automated family WhatsApp alerts.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Attendance' }],
        actionsHtml: `${viewToggle} ${UI.btnPrimary({ label: 'Manual Attendance Entry', icon: 'edit_calendar', onclick: "window.SCMembers.openManualAttendanceModal()" })}`
      })}

      ${attModeTabs}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Present', value: filtered.filter((a) => a.status === 'Present').length, icon: 'check_circle', tone: 'success' })}
        ${UI.kpiCard({ title: 'Late Arrivals', value: filtered.filter((a) => a.status === 'Late').length, icon: 'schedule', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Checked Out', value: filtered.filter((a) => a.status === 'Checked Out').length, icon: 'logout', tone: 'neutral' })}
        ${UI.kpiCard({ title: 'Absent', value: filtered.filter((a) => a.status === 'Absent').length, icon: 'person_off', tone: 'danger' })}
      </div>

      ${UI.searchFilterBar({
        id: 'att-filter-bar',
        searchId: 'att-search-input',
        placeholder: 'Search member name, Contact ID or plan...',
        searchValue: state.attSearch,
        rightLabel: `${filtered.length} entries`,
        filters: [
          { id: 'att-date-filter', type: 'date', label: 'Date', value: state.attDate },
          { id: 'att-member-filter', label: 'Member', value: state.attMember, options: [{ value: '', label: 'All members' }, ...D.members.map((m) => ({ value: m.contactId, label: m.name }))] },
          { id: 'att-status-filter', label: 'Status', value: state.attStatus, options: [{ value: '', label: 'All statuses' }, 'Present', 'Absent', 'Late', 'Checked Out'] }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindAttendanceEvents() {
    const s = document.getElementById('att-search-input');
    const d = document.getElementById('att-date-filter');
    const m = document.getElementById('att-member-filter');
    const st = document.getElementById('att-status-filter');
    if (s) s.addEventListener('input', (e) => { state.attSearch = e.target.value; window.SCApp.refresh({ focusId: 'att-search-input' }); });
    if (d) d.addEventListener('change', (e) => { state.attDate = e.target.value || window.SCData.TODAY; window.SCApp.refresh(); });
    if (m) m.addEventListener('change', (e) => { state.attMember = e.target.value; window.SCApp.refresh(); });
    if (st) st.addEventListener('change', (e) => { state.attStatus = e.target.value; window.SCApp.refresh(); });
  }

  function syncTodayRollover(prevToday, nextToday) {
    if (!state.attDate || state.attDate === prevToday) {
      state.attDate = nextToday;
    }
  }

  function setAttTab(t) { state.attTab = t; window.SCApp.refresh(); }
  function setAttView(v) { state.attView = v; window.SCApp.refresh(); }
  function openStaffAttendanceTab(dateStr = '') {
    state.attTab = 'staff';
    if (dateStr) state.attDate = dateStr;
    window.location.hash = '#attendance';
    window.SCApp.refresh();
  }

  function quickCheckIn(attId) {
    const a = window.SCData.attendance.find((x) => x.id === attId);
    if (!a) return;
    a.checkIn = '09:15';
    a.status = 'Present';
    a.duration = 'Active';
    window.SCUI.toast(`Checked in ${a.memberName} at 09:15`);
    window.SCApp.refresh();
  }

  function quickCheckOut(attId) {
    const a = window.SCData.attendance.find((x) => x.id === attId);
    if (!a) return;
    a.checkOut = '16:45';
    a.status = 'Checked Out';
    a.duration = '7h 30m';
    window.SCUI.toast(`Checked out ${a.memberName} at 16:45`);
    window.SCApp.refresh();
  }

  function sendAttendanceWhatsApp(attId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const a = D.attendance.find((x) => x.id === attId);
    if (!a) return;
    const fam = D.familyContacts.find((f) => f.contactId === a.contactId && f.isPrimary);
    UI.openModal({
      title: 'WhatsApp Family Notification',
      subtitle: `Reuses Ping WhatsApp Template: daily_checkin_family_alert`,
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          <div class="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
            <div><strong>Recipient:</strong> ${UI.esc(fam ? `${fam.contactName} (${fam.relationship}) — ${fam.mobile}` : 'Primary Family Contact')}</div>
            <div class="mt-2 rounded bg-emerald-50 border border-emerald-200 p-3 text-emerald-900">
              "Hello ${UI.esc(fam?.contactName || 'Family')}, ${UI.esc(a.memberName)} has ${a.status === 'Checked Out' ? `checked out safely at ${a.checkOut}` : `checked in at Thinkonic Senior Care at ${a.checkIn || '09:00'}`}. Morning vitals and care schedule are on track."
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Send WhatsApp Alert', icon: 'send', onclick: `window.SCMembers._confirmWhatsApp('${UI.esc(attId)}')` })}
      `
    });
  }

  function _confirmWhatsApp(attId) {
    const a = window.SCData.attendance.find((x) => x.id === attId);
    if (a) a.whatsappSent = true;
    window.SCUI.closeModal();
    window.SCUI.toast('WhatsApp notification dispatched to family');
    window.SCApp.refresh();
  }

  function openManualAttendanceModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Manual Attendance Entry',
      subtitle: 'Authorized staff override for check-in, check-out, or early departure logging.',
      bodyHtml: `
        <form id="manual-att-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ma-member', label: 'Senior Care Member', options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}</div>
          ${UI.datePicker({ id: 'ma-date', label: 'Date', value: state.attDate, required: true })}
          ${UI.selectInput({ id: 'ma-status', label: 'Attendance Status', options: ['Present', 'Late', 'Checked Out', 'Absent'] })}
          ${UI.formInput({ id: 'ma-in', label: 'Check-in Time', type: 'time', value: '09:00' })}
          ${UI.formInput({ id: 'ma-out', label: 'Check-out Time (Optional)', type: 'time', value: '' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Attendance', icon: 'save', onclick: 'window.SCMembers.saveManualAttendance()' })}
      `
    });
  }

  function saveManualAttendance() {
    const D = window.SCData;
    const UI = window.SCUI;
    const contactId = document.getElementById('ma-member').value;
    const m = D.getMemberByContactId(contactId);
    const checkIn = document.getElementById('ma-in').value;
    const checkOut = document.getElementById('ma-out').value;
    D.attendance.unshift({
      id: 'ATT-' + (D.attendance.length + 1),
      date: document.getElementById('ma-date').value,
      contactId,
      memberName: m ? m.name : contactId,
      planName: m ? m.planName : '',
      checkIn,
      checkOut,
      duration: checkOut ? 'Manual Entry' : 'Active',
      status: document.getElementById('ma-status').value,
      whatsappSent: false
    });
    UI.closeModal();
    UI.toast(`Saved manual attendance for ${m ? m.name : contactId}`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 7: HEALTH RECORDS
   * ========================================================= */
  function renderHealthRecords() {
    const D = window.SCData;
    const UI = window.SCUI;
    const member = D.getMemberByContactId(state.healthMember) || D.members[0];

    const obsFiltered = D.healthObservations.filter((o) => {
      const matchM = !state.healthMember || o.contactId === state.healthMember;
      const matchT = !state.healthObsType || o.type === state.healthObsType;
      return matchM && matchT;
    });

    const docsFiltered = D.medicalDocuments.filter((d) => !state.healthMember || d.contactId === state.healthMember);

    // Build simple SVG trend chart for selected member's numeric observations
    const chartPoints = obsFiltered.slice(0, 6).reverse();
    const chartSvg = renderVitalsSvg(chartPoints);

    const obsColumns = [
      { label: 'Observation Type', key: 'type' },
      { label: 'Value', render: (r) => `<strong class="tabular-nums">${UI.esc(r.value)}</strong> <span class="text-light-on-surface-variant">${UI.esc(r.unit)}</span>` },
      { label: 'Recorded Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.recordedDate)}</span>` },
      { label: 'Recorded By', key: 'recordedBy' },
      { label: 'Remarks', key: 'remarks' }
    ];

    const docColumns = [
      { label: 'Document Title', render: (r) => `<div class="font-medium">${UI.esc(r.title)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.doctor)} · ${UI.esc(r.fileSize)}</div>` },
      { label: 'Category', key: 'docType' },
      { label: 'Uploaded Date', key: 'uploadDate' },
      { label: 'Access Control', render: (r) => UI.statusBadge(r.accessLevel === 'Restricted (Doctor/Admin)' ? 'High' : 'Available').replace('High', r.accessLevel).replace('Available', r.accessLevel) },
      {
        label: 'Actions',
        render: (r) => `<button type="button" onclick="window.SCUI.toast('Opened ${UI.esc(r.title)} preview', 'info')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View File</button>`
      }
    ];

    const restrictedWarning = state.healthRole === 'Front Desk (Restricted)';

    return `
      ${UI.pageHeader({
        title: 'Health Records & Medical Documents',
        description: 'Medical history, vitals observations, prescriptions & lab reports (extended from Ping Documents).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Members' }, { label: 'Health Records' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Upload Medical Document', icon: 'upload_file', onclick: "window.SCMembers.openUploadDocModal()" })}
          ${UI.btnPrimary({ label: 'Record Observation', icon: 'monitor_heart', onclick: "window.SCMembers.openObservationModal()" })}
        `
      })}

      <!-- Access Control & Member Selector Bar -->
      <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div class="flex flex-wrap items-center gap-gutter-md">
          <div class="flex items-center gap-2">
            <span class="font-label text-label-lg text-light-on-surface-variant">Member:</span>
            <select id="hr-member-select" onchange="window.SCMembers.setHealthMember(this.value)" class="rounded border border-light-outline-variant py-1.5 pl-3 pr-8 text-body-sm">
              ${D.members.map((m) => `<option value="${UI.esc(m.contactId)}" ${m.contactId === member.contactId ? 'selected' : ''}>${UI.esc(m.name)} (${UI.esc(m.contactId)})</option>`).join('')}
            </select>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-label text-label-lg text-light-on-surface-variant">Filter Vitals:</span>
            <select id="hr-obs-filter" onchange="window.SCMembers.setHealthObsType(this.value)" class="rounded border border-light-outline-variant py-1.5 pl-3 pr-8 text-body-sm">
              <option value="">All Observation Types</option>
              ${['Blood Pressure', 'Blood Sugar', 'Temperature', 'Pulse', 'Weight'].map((t) => `<option value="${t}" ${state.healthObsType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-light-primary">shield_person</span>
          <span class="font-label text-label-sm text-light-on-surface-variant">Access Role:</span>
          <select onchange="window.SCMembers.setHealthRole(this.value)" class="rounded border border-light-outline-variant py-1 pl-2 pr-7 text-label-sm bg-light-primary-container text-light-primary font-medium">
            ${['Doctor / Clinical Admin', 'Caregiver / Nurse', 'Front Desk (Restricted)'].map((r) => `<option value="${r}" ${state.healthRole === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
        </div>
      </div>

      ${restrictedWarning ? `
        <div class="rounded-md bg-amber-50 border border-amber-200 p-gutter-lg flex items-center gap-3 text-amber-900">
          <span class="material-symbols-outlined text-[22px]">lock</span>
          <div class="text-body-sm"><strong>Permission-Based Access Control Active:</strong> Front Desk role can view Emergency Contacts and Hospital info only. Switch to Clinical Admin or Caregiver to inspect confidential medical history and diagnostic reports.</div>
        </div>
      ` : `
        <!-- Member Medical Summary Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant">Blood Group &amp; Allergies</div>
            <div class="font-headline text-headline-sm text-light-on-surface mt-1">Blood Group: ${UI.esc(member.bloodGroup)}</div>
            <div class="font-body text-body-sm text-light-error mt-1">Allergies: ${UI.esc(member.allergies.join(', '))}</div>
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant">Existing Conditions</div>
            <div class="font-body text-body-sm font-medium text-light-on-surface mt-1.5">${UI.esc(member.conditions.join(', '))}</div>
            <div class="font-body text-label-sm text-light-on-surface-variant mt-1">Care: ${UI.esc(member.careRequirements[0] || 'Standard')}</div>
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant">Current Medications</div>
            <ul class="font-body text-body-sm text-light-on-surface mt-1.5 space-y-0.5">
              ${member.medications.length ? member.medications.map((med) => `<li>• ${UI.esc(med)}</li>`).join('') : '<li>No active prescriptions</li>'}
            </ul>
          </div>
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
            <div class="font-label text-label-sm uppercase text-light-on-surface-variant">Doctor &amp; Emergency Hospital</div>
            <div class="font-body text-body-sm font-medium text-light-on-surface mt-1.5">${UI.esc(member.doctorName)}</div>
            <div class="font-body text-label-sm text-light-on-surface-variant">${UI.esc(member.doctorPhone)}</div>
            <div class="font-body text-label-sm text-light-primary mt-1">${UI.esc(member.emergencyHospital)}</div>
          </div>
        </div>

        ${UI.tabs({
          activeId: state.healthTab,
          onChange: 'window.SCMembers.setHealthTab',
          items: [
            { id: 'Observations', label: 'Health Observations & Trends', count: obsFiltered.length },
            { id: 'Documents', label: 'Medical Reports & Prescriptions', count: docsFiltered.length }
          ]
        })}

        ${state.healthTab === 'Observations' ? `
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
            <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
              <div class="font-title text-title-md text-light-on-surface">Vitals Trend Chart</div>
              <p class="font-body text-label-sm text-light-on-surface-variant">Recent recorded measurements for ${UI.esc(member.name)}</p>
              ${chartSvg}
            </div>
            <div class="lg:col-span-2">
              ${UI.dataTable({ columns: obsColumns, rows: obsFiltered, showPagination: false })}
            </div>
          </div>
        ` : UI.dataTable({ columns: docColumns, rows: docsFiltered })}
      `}
    `;
  }

  function renderVitalsSvg(points) {
    if (!points.length) return '<div class="py-8 text-center text-body-sm text-light-on-surface-variant">No numeric observations to plot.</div>';
    const vals = points.map((p) => Number(p.numericValue || 0));
    const min = Math.min(...vals) * 0.9;
    const max = Math.max(...vals) * 1.1 || 100;
    const w = 300;
    const h = 140;
    const coords = points.map((p, i) => {
      const x = points.length === 1 ? w / 2 : 24 + (i * (w - 48)) / (points.length - 1);
      const y = h - 24 - ((Number(p.numericValue || 0) - min) / (max - min || 1)) * (h - 44);
      return { x, y, label: p.value, date: p.recordedDate.slice(5, 10) };
    });
    const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    return `
      <svg viewBox="0 0 ${w} ${h}" class="w-full h-40 bg-light-surface-container-low rounded border border-light-outline-variant">
        <path d="${path}" fill="none" stroke="#5B21B6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${coords.map((c) => `
          <circle cx="${c.x}" cy="${c.y}" r="4" fill="#5B21B6" />
          <text x="${c.x}" y="${c.y - 8}" text-anchor="middle" font-size="10" fill="#111827">${c.label}</text>
          <text x="${c.x}" y="${h - 6}" text-anchor="middle" font-size="9" fill="#6B7280">${c.date}</text>
        `).join('')}
      </svg>
    `;
  }

  function setHealthMember(v) { state.healthMember = v; window.SCApp.refresh(); }
  function setHealthObsType(v) { state.healthObsType = v; window.SCApp.refresh(); }
  function setHealthRole(v) { state.healthRole = v; window.SCApp.refresh(); }
  function setHealthTab(v) { state.healthTab = v; window.SCApp.refresh(); }

  function openObservationModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Record Health Observation',
      subtitle: 'Log vitals and clinical observations linked to the centralized Contact ID.',
      bodyHtml: `
        <form id="obs-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'of-member', label: 'Member', value: state.healthMember, options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}</div>
          ${UI.selectInput({ id: 'of-type', label: 'Observation Type', options: ['Blood Pressure', 'Blood Sugar', 'Temperature', 'Pulse', 'Weight'], onchange: 'window.SCMembers._syncObsUnit(this.value)' })}
          ${UI.formInput({ id: 'of-val', label: 'Observation Value', required: true, placeholder: 'e.g. 126/80 or 130' })}
          ${UI.formInput({ id: 'of-unit', label: 'Unit', value: 'mmHg', required: true })}
          ${UI.datePicker({ id: 'of-date', label: 'Recorded Date', value: D.TODAY, required: true })}
          <div class="sm:col-span-2">${UI.selectInput({ id: 'of-by', label: 'Recorded By', options: D.staff.map((s) => s.name) })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'of-remarks', label: 'Remarks', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Observation', icon: 'save', onclick: 'window.SCMembers.saveObservation()' })}
      `
    });
  }

  function _syncObsUnit(type) {
    const units = { 'Blood Pressure': 'mmHg', 'Blood Sugar': 'mg/dL', 'Temperature': '°F', 'Pulse': 'bpm', 'Weight': 'kg' };
    document.getElementById('of-unit').value = units[type] || '';
  }

  function saveObservation() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('obs-form');
    if (!form.reportValidity()) return;
    const contactId = document.getElementById('of-member').value;
    const m = D.getMemberByContactId(contactId);
    const val = document.getElementById('of-val').value.trim();
    D.healthObservations.unshift({
      id: 'OBS-' + (D.healthObservations.length + 1),
      contactId,
      memberName: m ? m.name : contactId,
      type: document.getElementById('of-type').value,
      value: val,
      numericValue: parseFloat(val) || 0,
      unit: document.getElementById('of-unit').value.trim(),
      recordedDate: document.getElementById('of-date').value + ' 14:30',
      recordedBy: document.getElementById('of-by').value,
      remarks: document.getElementById('of-remarks').value.trim()
    });
    UI.closeModal();
    UI.toast('Recorded health observation');
    window.SCApp.refresh();
  }

  function openUploadDocModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Upload Medical Document',
      subtitle: 'Stored via Ping Documents with Senior Care role-based access control.',
      bodyHtml: `
        <form id="doc-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'df-member', label: 'Senior Care Member', value: state.healthMember, options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })) })}
          ${UI.selectInput({ id: 'df-type', label: 'Document Type', options: ['Prescription Upload', 'Laboratory Reports', 'Medical Certificates', 'Discharge Summaries', 'Diagnostic Reports'] })}
          ${UI.formInput({ id: 'df-title', label: 'Document Title', required: true, placeholder: 'e.g., Cardiology Follow-up Report' })}
          ${UI.formInput({ id: 'df-doc', label: 'Prescribing Doctor / Lab', value: 'Dr. Meera Deshmukh' })}
          ${UI.selectInput({ id: 'df-access', label: 'Access Control Level', options: ['Clinical Staff', 'Care Team', 'Restricted (Doctor/Admin)'] })}
          ${UI.fileUpload({ id: 'df-file', label: 'Attach Medical File' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Upload Document', icon: 'upload', onclick: 'window.SCMembers.saveMedicalDoc()' })}
      `
    });
  }

  function saveMedicalDoc() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('doc-form');
    if (!form.reportValidity()) return;
    const contactId = document.getElementById('df-member').value;
    const m = D.getMemberByContactId(contactId);
    const title = document.getElementById('df-title').value.trim();
    const docType = document.getElementById('df-type').value;
    D.documents.unshift({
      id: 'DOC-' + (401 + D.documents.length),
      contactId,
      memberName: m ? m.name : contactId,
      category: 'Medical Records',
      docType,
      title,
      doctor: document.getElementById('df-doc').value.trim(),
      documentDate: D.TODAY,
      uploadDate: D.TODAY,
      uploadedBy: D.currentUser.fullName,
      expiryDate: '',
      verificationStatus: 'Uploaded',
      reviewedBy: '',
      reviewedDate: '',
      rejectionReason: '',
      fileName: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`,
      fileFormat: 'PDF',
      fileSize: '640 KB',
      accessLevel: document.getElementById('df-access').value,
      versions: [{ version: 'v1.0', fileName: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`, date: D.TODAY, uploadedBy: D.currentUser.fullName }],
      accessLogs: [{ timestamp: `${D.TODAY} 16:08`, actor: D.currentUser.fullName, role: 'Clinical Staff', action: 'Uploaded via Health Records' }]
    });
    state.healthTab = 'Documents';
    UI.closeModal();
    UI.toast('Uploaded medical document');
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 8: FAMILY & EMERGENCY CONTACTS
   * ========================================================= */
  function renderFamilyContacts() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.familyContacts.filter((f) => {
      const q = state.famSearch.trim().toLowerCase();
      const matchQ = !q || `${f.contactName} ${f.memberName} ${f.contactId} ${f.mobile} ${f.relationship}`.toLowerCase().includes(q);
      const matchM = !state.famMember || f.contactId === state.famMember;
      return matchQ && matchM;
    });

    const columns = [
      { label: 'Senior Citizen', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button><div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>` },
      { label: 'Contact Name', render: (r) => `<div class="font-medium">${UI.esc(r.contactName)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.email || '—')}</div>` },
      { label: 'Relationship', key: 'relationship' },
      { label: 'Mobile / Alternate', render: (r) => `<div class="tabular-nums">${UI.esc(r.mobile)}</div>${r.altMobile ? `<div class="text-label-sm text-light-on-surface-variant tabular-nums">${UI.esc(r.altMobile)}</div>` : ''}` },
      {
        label: 'Designations',
        render: (r) => `
          <div class="flex flex-wrap gap-1">
            ${r.isPrimary ? '<span class="rounded-full bg-light-primary-container text-light-primary px-2 py-0.5 font-label text-[11px]">Primary</span>' : ''}
            ${r.isEmergency ? '<span class="rounded-full bg-red-50 text-light-error px-2 py-0.5 font-label text-[11px]">Emergency</span>' : ''}
            ${r.isGuardian ? '<span class="rounded-full bg-sky-50 text-sky-700 px-2 py-0.5 font-label text-[11px]">Guardian</span>' : ''}
          </div>
        `
      },
      { label: 'Contact History', key: 'lastContacted' },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="window.SCMembers.openFamilyModal('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
            ${!r.isPrimary ? `<button type="button" onclick="window.SCMembers.setPrimaryContact('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm text-light-primary hover:bg-light-primary-container">Set Primary</button>` : ''}
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Family & Emergency Contacts',
        description: 'Manage family members, legal guardians and emergency contacts associated with each centralized Contact ID.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Members' }, { label: 'Family & Emergency Contacts' }],
        actionsHtml: UI.btnPrimary({ label: 'Add Family / Emergency Contact', icon: 'person_add', onclick: "window.SCMembers.openFamilyModal()" })
      })}

      ${UI.searchFilterBar({
        id: 'fam-filter-bar',
        searchId: 'fam-search-input',
        placeholder: 'Search contact name, senior citizen, relationship or mobile...',
        searchValue: state.famSearch,
        rightLabel: `${filtered.length} contacts`,
        filters: [
          { id: 'fam-member-filter', label: 'Senior Citizen', value: state.famMember, options: [{ value: '', label: 'All senior citizens' }, ...D.members.map((m) => ({ value: m.contactId, label: m.name }))] }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindFamilyEvents() {
    const s = document.getElementById('fam-search-input');
    const m = document.getElementById('fam-member-filter');
    if (s) s.addEventListener('input', (e) => { state.famSearch = e.target.value; window.SCApp.refresh({ focusId: 'fam-search-input' }); });
    if (m) m.addEventListener('change', (e) => { state.famMember = e.target.value; window.SCApp.refresh(); });
  }

  function setPrimaryContact(famId) {
    const D = window.SCData;
    const target = D.familyContacts.find((f) => f.id === famId);
    if (!target) return;
    D.familyContacts.forEach((f) => { if (f.contactId === target.contactId) f.isPrimary = false; });
    target.isPrimary = true;
    window.SCUI.toast(`${target.contactName} set as Primary Contact for ${target.memberName}`);
    window.SCApp.refresh();
  }

  function openFamilyModal(famId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = famId ? D.familyContacts.find((f) => f.id === famId) : null;
    UI.openModal({
      title: existing ? `Edit Family Contact — ${existing.contactName}` : 'Add Family / Emergency Contact',
      subtitle: 'Always associated with the senior citizen’s centralized Ping Contact ID.',
      bodyHtml: `
        <form id="fam-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ff-senior', label: 'Senior Citizen (Contact ID)', value: existing?.contactId || D.members[0].contactId, options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}</div>
          ${UI.formInput({ id: 'ff-name', label: 'Contact Name', value: existing?.contactName || '', required: true })}
          ${UI.formInput({ id: 'ff-rel', label: 'Relationship', value: existing?.relationship || '', required: true, placeholder: 'Son, Daughter, Spouse, Guardian' })}
          ${UI.formInput({ id: 'ff-mob', label: 'Mobile Number', value: existing?.mobile || '', required: true })}
          ${UI.formInput({ id: 'ff-alt', label: 'Alternate Number', value: existing?.altMobile || '' })}
          ${UI.formInput({ id: 'ff-email', label: 'Email', type: 'email', value: existing?.email || '' })}
          ${UI.formInput({ id: 'ff-addr', label: 'Address', value: existing?.address || '' })}
          <div class="sm:col-span-2 flex flex-wrap gap-6 pt-1">
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="ff-primary" type="checkbox" ${existing?.isPrimary ? 'checked' : ''} class="rounded border-light-outline text-light-primary" /> Primary Contact</label>
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="ff-emerg" type="checkbox" ${existing?.isEmergency ?? true ? 'checked' : ''} class="rounded border-light-outline text-light-primary" /> Emergency Contact</label>
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="ff-guard" type="checkbox" ${existing?.isGuardian ? 'checked' : ''} class="rounded border-light-outline text-light-primary" /> Guardian Status</label>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Update Contact' : 'Save Contact', icon: 'save', onclick: `window.SCMembers.saveFamilyContact('${UI.esc(famId)}')` })}
      `
    });
  }

  function saveFamilyContact(famId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('fam-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('ff-senior').value;
    const m = D.getMemberByContactId(contactId);
    const isPrimary = document.getElementById('ff-primary').checked;
    if (isPrimary) {
      D.familyContacts.forEach((f) => { if (f.contactId === contactId) f.isPrimary = false; });
    }

    const payload = {
      contactId,
      memberName: m ? m.name : contactId,
      contactName: document.getElementById('ff-name').value.trim(),
      relationship: document.getElementById('ff-rel').value.trim(),
      mobile: document.getElementById('ff-mob').value.trim(),
      altMobile: document.getElementById('ff-alt').value.trim(),
      email: document.getElementById('ff-email').value.trim(),
      address: document.getElementById('ff-addr').value.trim(),
      isPrimary,
      isEmergency: document.getElementById('ff-emerg').checked,
      isGuardian: document.getElementById('ff-guard').checked,
      lastContacted: `${D.TODAY} (Updated)`
    };

    if (famId) {
      const target = D.familyContacts.find((f) => f.id === famId);
      if (target) Object.assign(target, payload);
      UI.toast(`Updated family contact ${payload.contactName}`);
    } else {
      D.familyContacts.unshift({ id: 'FAM-' + (D.familyContacts.length + 1), ...payload });
      UI.toast(`Added family contact ${payload.contactName}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  function navigateDirectory({ type = '', status = '' } = {}) {
    state.dirType = type;
    state.dirStatus = status;
    state.dirSearch = '';
    window.location.hash = '#member-directory';
    window.SCApp.refresh();
  }

  function navigateAttendance({ status = '', date = window.SCData.TODAY } = {}) {
    state.attStatus = status;
    state.attDate = date;
    state.attSearch = '';
    state.attMember = '';
    window.location.hash = '#attendance';
    window.SCApp.refresh();
  }

  return {
    renderDirectory, bindDirectoryEvents, openMemberModal, _prefillContact, saveMember, openMemberProfile, navigateDirectory,
    renderAttendance, bindAttendanceEvents, setAttTab, setAttView, openStaffAttendanceTab, quickCheckIn, quickCheckOut, sendAttendanceWhatsApp, _confirmWhatsApp, openManualAttendanceModal, saveManualAttendance, navigateAttendance, syncTodayRollover,
    renderHealthRecords, setHealthMember, setHealthObsType, setHealthRole, setHealthTab, openObservationModal, _syncObsUnit, saveObservation, openUploadDocModal, saveMedicalDoc,
    renderFamilyContacts, bindFamilyEvents, setPrimaryContact, openFamilyModal, saveFamilyContact
  };
})();
