/**
 * MODULE 14: LEAVES MANAGEMENT — Operations Section (#leaves)
 * Manages employee leave applications, 5 Ping leave types, approval workflows,
 * self-approval protection, holiday-aware day calculations, history logs,
 * and Attendance ('L' Approved Leave) integration.
 */
window.SCLeaves = (function () {
  const LEAVE_TYPES = ['Casual Leave', 'Earned Leave', 'Sick Leave', 'Half Day', 'Unpaid Leave'];
  const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

  const state = {
    role: 'Demo Owner (Owner / Admin)', // 'Demo Owner (Owner / Admin)' | 'Dr. Meera Deshmukh (Clinical Admin)' | 'Anjali Kulkarni (Employee)' | 'Sunita Pawar (Employee)'
    search: '',
    statusFilter: '',
    employeeFilter: ''
  };

  function isApproverRole() {
    return state.role.includes('Admin');
  }

  function getActiveActorName() {
    return state.role.split(' (')[0];
  }

  function getEmployeeContacts() {
    const D = window.SCData;
    const empList = D.contacts.filter((c) =>
      (c.status || 'Active') === 'Active' && (c.categories || []).some((cat) => ['Employee', 'Caregiver'].includes(cat))
    );
    return empList.map((c) => ({
      contactId: c.contactId,
      name: c.name,
      department: c.department || c.employeeMeta?.department || 'Operations',
      userId: (D.systemUsers.find((u) => u.contactId === c.contactId) || {}).userId || ''
    }));
  }

  function calcLeaveDays(leaveType, startDate, endDate) {
    if (!startDate || !endDate || endDate < startDate) return { valid: false, days: 0, holidaysHit: [] };
    if (leaveType === 'Half Day') {
      return { valid: true, days: 0.5, holidaysHit: [] };
    }
    const holidayDates = new Set((window.SCData.holidays || []).map((h) => h.date));
    const holidaysHit = [];
    let count = 0;
    const cur = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    while (cur <= end) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      const ymd = `${y}-${m}-${d}`;
      if (holidayDates.has(ymd)) {
        const hol = window.SCData.holidays.find((h) => h.date === ymd);
        if (hol) holidaysHit.push(`${hol.name} (${ymd})`);
      } else {
        count += 1;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return { valid: true, days: count, holidaysHit };
  }

  function canApproveLeave(leave) {
    if (!isApproverRole()) return false;
    // Business rule: employees cannot approve their own leave requests
    if (leave.employeeName === getActiveActorName()) return false;
    return true;
  }

  function render() {
    const D = window.SCData;
    const UI = window.SCUI;
    const employees = getEmployeeContacts();

    const filtered = D.leaves.filter((lv) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${lv.id} ${lv.employeeName} ${lv.reason} ${lv.leaveType} ${lv.department}`.toLowerCase().includes(q);
      const matchSt = !state.statusFilter || lv.status === state.statusFilter;
      const matchEmp = !state.employeeFilter || lv.contactId === state.employeeFilter;
      return matchQ && matchSt && matchEmp;
    });

    const totalCount = D.leaves.length;
    const pendingCount = D.leaves.filter((l) => l.status === 'Pending').length;
    const approvedCount = D.leaves.filter((l) => l.status === 'Approved').length;

    const columns = [
      {
        label: 'Employee',
        render: (r) => `
          <button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.employeeName)}</button>
          <div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.department)} · <span class="font-mono">${UI.esc(r.contactId)}</span></div>
        `
      },
      { label: 'Type', render: (r) => `<span class="font-medium">${UI.esc(r.leaveType)}</span>` },
      { label: 'From', render: (r) => `<span class="tabular-nums">${UI.esc(r.startDate)}</span>` },
      { label: 'To', render: (r) => `<span class="tabular-nums">${UI.esc(r.endDate)}</span>` },
      { label: 'Days', render: (r) => `<strong class="tabular-nums">${r.days}</strong>${r.leaveType === 'Unpaid Leave' ? '<div class="text-[10px] text-light-warning">Payroll adj.</div>' : ''}` },
      { label: 'Reason', render: (r) => `<div class="max-w-[260px] text-body-sm">${UI.esc(r.reason)}</div>` },
      {
        label: 'Status',
        render: (r) => `
          ${UI.statusBadge(r.status)}
          ${r.reviewedBy ? `<div class="text-[10px] text-light-on-surface-variant mt-0.5">By ${UI.esc(r.reviewedBy)}</div>` : ''}
        `
      },
      {
        label: 'History',
        render: (r) => `
          <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCLeaves.openHistoryDrawer('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">History</button>
            ${r.status === 'Pending' && canApproveLeave(r) ? `
              <button type="button" onclick="window.SCLeaves.approveLeave('${UI.esc(r.id)}')" class="px-2 py-1 rounded bg-emerald-600 text-white text-label-sm">Approve</button>
              <button type="button" onclick="window.SCLeaves.openRejectModal('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm">Reject</button>
            ` : ''}
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Leaves',
        description: 'Employee leave applications, approval workflows, holiday-adjusted duration, and Attendance (L) reflection.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Leaves' }],
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Active User / Role" onchange="window.SCLeaves.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Demo Owner (Owner / Admin)" ${state.role === 'Demo Owner (Owner / Admin)' ? 'selected' : ''}>User: Demo Owner (Admin)</option>
              <option value="Dr. Meera Deshmukh (Clinical Admin)" ${state.role === 'Dr. Meera Deshmukh (Clinical Admin)' ? 'selected' : ''}>User: Dr. Meera (Admin)</option>
              <option value="Anjali Kulkarni (Employee)" ${state.role === 'Anjali Kulkarni (Employee)' ? 'selected' : ''}>User: Anjali Kulkarni (Employee)</option>
              <option value="Sunita Pawar (Employee)" ${state.role === 'Sunita Pawar (Employee)' ? 'selected' : ''}>User: Sunita Pawar (Employee)</option>
            </select>
          </div>
          ${UI.btnSecondary({ label: 'Attendance Sheet (L)', icon: 'schedule', onclick: "window.SCMembers.openStaffAttendanceTab()" })}
          ${UI.btnPrimary({ label: 'Apply for Leave', icon: 'add', onclick: 'window.SCLeaves.openApplyModal()' })}
        `
      })}

      <!-- 3 Summary Cards (Total, Pending, Approved) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total', value: totalCount, icon: 'eco', subtitle: 'All leave applications', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Pending', value: pendingCount, icon: 'pending_actions', subtitle: 'Awaiting authorization', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Approved', value: approvedCount, icon: 'check_circle', subtitle: 'Reflected as L in Attendance', tone: 'success' })}
      </div>

      ${!isApproverRole() ? `
        <div class="rounded bg-amber-50 border border-amber-200 px-3 py-2 text-body-sm text-amber-900">
          Logged in as Employee (<strong>${UI.esc(getActiveActorName())}</strong>): you can submit leave applications and view history. Approval/rejection requires Admin/Owner permissions and self-approval is disabled.
        </div>
      ` : ''}

      ${UI.searchFilterBar({
        id: 'lv-filter-bar',
        searchId: 'lv-search-input',
        placeholder: 'Search by employee name or reason...',
        searchValue: state.search,
        rightLabel: `${filtered.length} applications`,
        filters: [
          { id: 'lv-status-filter', label: 'All Statuses', value: state.statusFilter, options: [{ value: '', label: 'All Statuses' }, ...LEAVE_STATUSES] },
          { id: 'lv-emp-filter', label: 'All Employees', value: state.employeeFilter, options: [{ value: '', label: 'All Employees' }, ...employees.map((e) => ({ value: e.contactId, label: e.name }))] }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function openApplyModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    const employees = getEmployeeContacts();
    const actor = getActiveActorName();
    const matchedActor = employees.find((e) => e.name === actor);
    const defaultEmp = matchedActor ? matchedActor.contactId : employees[0]?.contactId;

    UI.openModal({
      title: 'Apply for Leave',
      subtitle: 'Submit employee leave request. End date cannot precede start date; Half Day equals 0.5 day.',
      bodyHtml: `
        <form id="lv-apply-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">
            ${UI.selectInput({
              id: 'la-emp',
              label: 'Employee (Contacts / Users) *',
              value: defaultEmp,
              options: employees.map((e) => ({ value: e.contactId, label: `${e.name} (${e.department} · ${e.contactId})` })),
              required: true
            })}
          </div>
          <div class="sm:col-span-2">
            <label for="la-type" class="block font-label text-label-sm text-light-on-surface-variant mb-1">Leave Type <span class="text-light-error">*</span></label>
            <select id="la-type" required class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm">
              <option value="">Select leave type...</option>
              ${LEAVE_TYPES.map((t) => `<option value="${UI.esc(t)}">${UI.esc(t)}</option>`).join('')}
            </select>
          </div>
          ${UI.datePicker({ id: 'la-start', label: 'Start Date *', value: D.TODAY, required: true })}
          ${UI.datePicker({ id: 'la-end', label: 'End Date *', value: D.TODAY, required: true })}
          <div id="la-days-preview" class="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"></div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'la-reason', label: 'Reason for Leave *', required: true, rows: 3, placeholder: 'State clear reason for leave...' })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Submit Leave Application', icon: 'send', onclick: 'window.SCLeaves.submitLeave()' })}
      `
    });

    setTimeout(() => {
      const syncPreview = () => {
        const lt = document.getElementById('la-type')?.value;
        const sEl = document.getElementById('la-start');
        const eEl = document.getElementById('la-end');
        const box = document.getElementById('la-days-preview');
        if (!sEl || !eEl || !box) return;
        if (lt === 'Half Day') {
          eEl.value = sEl.value;
          eEl.readOnly = true;
        } else {
          eEl.readOnly = false;
        }
        const res = calcLeaveDays(lt, sEl.value, eEl.value);
        if (!res.valid) {
          box.className = 'sm:col-span-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-body-sm text-light-error';
          box.textContent = 'Invalid date range: End Date cannot be earlier than Start Date.';
        } else {
          box.className = 'sm:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm';
          box.innerHTML = `Calculated Leave Duration: <strong>${res.days} day(s)</strong>${res.holidaysHit.length ? ` <span class="text-light-primary">(Excluded facility holiday: ${UI.esc(res.holidaysHit.join(', '))})</span>` : ''}`;
        }
      };
      syncPreview();
      ['la-type', 'la-start', 'la-end'].forEach((id) => document.getElementById(id)?.addEventListener('change', syncPreview));
    }, 25);
  }

  function submitLeave() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('lv-apply-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('la-emp').value;
    const leaveType = document.getElementById('la-type').value;
    const startDate = document.getElementById('la-start').value;
    const endDate = document.getElementById('la-end').value;
    const reason = document.getElementById('la-reason').value.trim();

    if (!leaveType) return UI.toast('Please select a Leave Type.', 'error');
    const calc = calcLeaveDays(leaveType, startDate, endDate);
    if (!calc.valid) {
      return UI.toast('End date cannot be earlier than start date.', 'error');
    }

    const emp = getEmployeeContacts().find((e) => e.contactId === contactId);
    const id = 'LV-' + String(D.leaves.length + 1).padStart(2, '0');
    D.leaves.unshift({
      id,
      contactId,
      userId: emp?.userId || '',
      employeeName: emp?.name || contactId,
      department: emp?.department || 'Operations',
      leaveType,
      startDate,
      endDate,
      days: calc.days,
      reason,
      status: 'Pending',
      submittedAt: D.TODAY,
      reviewedBy: '',
      reviewedAt: '',
      reviewNote: '',
      history: [
        { timestamp: `${D.TODAY} 16:42`, actor: getActiveActorName(), action: 'Submitted', note: `${leaveType} (${calc.days}d) submitted for approval` }
      ]
    });

    UI.closeModal();
    UI.toast(`Submitted ${id} (${leaveType}, ${calc.days} day${calc.days === 1 ? '' : 's'})`);
    window.SCApp.refresh();
  }

  function approveLeave(leaveId, reopenDrawer = false) {
    const D = window.SCData;
    const lv = D.leaves.find((l) => l.id === leaveId);
    if (!lv) return;
    if (!canApproveLeave(lv)) {
      return window.SCUI.toast('Permission Denied: Employees cannot approve their own leave or lack Admin permission.', 'error');
    }
    lv.status = 'Approved';
    lv.reviewedBy = getActiveActorName();
    lv.reviewedAt = D.TODAY;
    lv.reviewNote = 'Approved; reflected as L in Attendance sheet';
    lv.history = lv.history || [];
    lv.history.unshift({ timestamp: `${D.TODAY} 16:43`, actor: lv.reviewedBy, action: 'Approved', note: lv.reviewNote });
    window.SCUI.toast(`Approved ${lv.id} for ${lv.employeeName} (Reflected as 'L' in Attendance)`);
    if (reopenDrawer) openHistoryDrawer(leaveId);
    else window.SCApp.refresh();
  }

  function openRejectModal(leaveId) {
    const D = window.SCData;
    const lv = D.leaves.find((l) => l.id === leaveId);
    if (!lv) return;
    if (!canApproveLeave(lv)) {
      return window.SCUI.toast('Permission Denied: Admin/Owner permission required.', 'error');
    }
    window.SCUI.openModal({
      title: `Reject Leave — ${lv.employeeName}`,
      subtitle: `${lv.leaveType} (${lv.startDate} to ${lv.endDate})`,
      bodyHtml: `
        <form id="lv-reject-form" class="flex flex-col gap-gutter-md">
          ${window.SCUI.textArea({ id: 'lr-reason', label: 'Rejection Note / Reason *', required: true, rows: 3, placeholder: 'State reason for rejecting leave...' })}
        </form>
      `,
      footerHtml: `
        ${window.SCUI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${window.SCUI.btnPrimary({ label: 'Confirm Reject', icon: 'cancel', onclick: `window.SCLeaves.confirmReject('${window.SCUI.esc(leaveId)}')` })}
      `
    });
  }

  function confirmReject(leaveId) {
    const D = window.SCData;
    const lv = D.leaves.find((l) => l.id === leaveId);
    const form = document.getElementById('lv-reject-form');
    if (!lv || !form.reportValidity()) return;
    const note = document.getElementById('lr-reason').value.trim();
    lv.status = 'Rejected';
    lv.reviewedBy = getActiveActorName();
    lv.reviewedAt = D.TODAY;
    lv.reviewNote = note;
    lv.history = lv.history || [];
    lv.history.unshift({ timestamp: `${D.TODAY} 16:44`, actor: lv.reviewedBy, action: 'Rejected', note });
    window.SCUI.closeModal();
    window.SCUI.closeDrawer();
    window.SCUI.toast(`Rejected ${lv.id}`);
    window.SCApp.refresh();
  }

  function openHistoryDrawer(leaveId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const lv = D.leaves.find((l) => l.id === leaveId);
    if (!lv) return;

    UI.openDrawer({
      title: `Leave Application ${lv.id} — ${lv.employeeName}`,
      subtitle: `${lv.leaveType} · ${lv.startDate} → ${lv.endDate} (${lv.days} day${lv.days === 1 ? '' : 's'}) · ${lv.department}`,
      width: 'max-w-2xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Status</span>${UI.statusBadge(lv.status)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Leave Type</span><strong>${UI.esc(lv.leaveType)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Duration</span><strong>${lv.days} day(s)</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Submitted</span>${UI.esc(lv.submittedAt)}</div>
          </div>

          <div class="rounded border border-light-outline-variant p-3">
            <div class="font-title text-title-md mb-1">Reason &amp; Reviewer Information</div>
            <div><strong>Reason:</strong> ${UI.esc(lv.reason)}</div>
            <div class="mt-2"><strong>Reviewed By:</strong> ${UI.esc(lv.reviewedBy || 'Pending Review')}${lv.reviewedAt ? ` (${UI.esc(lv.reviewedAt)})` : ''}</div>
            ${lv.reviewNote ? `<div class="mt-1 text-light-on-surface-variant"><strong>Review Note:</strong> ${UI.esc(lv.reviewNote)}</div>` : ''}
          </div>

          ${lv.status === 'Approved' ? `
            <div class="rounded border border-emerald-200 bg-emerald-50 p-3 flex items-center justify-between text-emerald-900">
              <span>Reflected as <strong>L (Approved Leave)</strong> in Attendance for ${UI.esc(lv.startDate)} – ${UI.esc(lv.endDate)}.</span>
              <button type="button" onclick="window.SCUI.closeDrawer(); window.SCMembers.openStaffAttendanceTab('${UI.esc(lv.startDate)}')" class="font-semibold underline">View Attendance</button>
            </div>
          ` : ''}

          <div>
            <h4 class="font-title text-title-md mb-2">Application Audit History</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
              ${(lv.history || []).map((h) => `
                <div class="p-2.5 flex justify-between gap-2">
                  <div><strong>${UI.esc(h.action)}</strong> by ${UI.esc(h.actor)} — ${UI.esc(h.note || '')}</div>
                  <span class="font-mono text-[11px] text-light-on-surface-variant shrink-0">${UI.esc(h.timestamp)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        ${lv.status === 'Pending' && canApproveLeave(lv) ? `
          <button type="button" onclick="window.SCLeaves.openRejectModal('${UI.esc(lv.id)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-sm font-medium">Reject</button>
          ${UI.btnPrimary({ label: 'Approve Leave', icon: 'check_circle', onclick: `window.SCLeaves.approveLeave('${UI.esc(lv.id)}', true)` })}
        ` : ''}
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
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
    bind('lv-search-input', 'search', true);
    bind('lv-status-filter', 'statusFilter');
    bind('lv-emp-filter', 'employeeFilter');
  }

  return {
    render,
    bindEvents,
    setRole: (r) => { state.role = r; window.SCApp.refresh(); },
    openApplyModal,
    submitLeave,
    approveLeave,
    openRejectModal,
    confirmReject,
    openHistoryDrawer
  };
})();
