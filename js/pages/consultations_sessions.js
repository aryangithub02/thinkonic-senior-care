/**
 * PARENT PING INTEGRATIONS — MODULE 08: CONSULTATIONS & MODULE 6: SESSIONS
 * Mirrors the exact parent Thinkonic Ping Consultations, Sessions, Package Types,
 * Patient Package Assignment, Check-in (deduct 1), Check-out, and Cancel (return 1) workflows,
 * integrated with Senior Care Contacts (CNT-xxxx), Billing & Documents.
 */
window.SCConsultations = (function () {
  const VISIT_TYPES = ['New Assessment', 'Follow-up', 'Discharge Visit'];
  const state = {
    role: 'Owner / Admin', // Owner / Admin | Doctor / Clinical Admin | Front Desk (Restricted)
    search: '',
    dateFilter: '',
    visitFilter: '',
    statusFilter: ''
  };

  function isClinicalAuthorized() {
    return state.role === 'Owner / Admin' || state.role === 'Doctor / Clinical Admin';
  }

  function getDoctorContacts() {
    const D = window.SCData;
    return D.contacts.filter((c) =>
      (c.status || 'Active') === 'Active' && (c.categories || []).includes('Doctor / Medical Professional')
    );
  }

  function syncPackageBillingOnDashboard(c) {
    // Reuses SCData.invoices so financial totals stay single-source-of-truth
    const D = window.SCData;
    if (c.invoiceNo) {
      const inv = D.invoices.find((i) => i.invoiceNo === c.invoiceNo);
      if (inv) return inv;
    }
    return null;
  }

  function render() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.consultations.filter((c) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${c.consultationId} ${c.patientName} ${c.contactId} ${c.diagnosis} ${c.doctorName}`.toLowerCase().includes(q);
      const matchDate = !state.dateFilter || c.date === state.dateFilter;
      const matchVisit = !state.visitFilter || c.visitType === state.visitFilter;
      const matchSt = !state.statusFilter || c.status === state.statusFilter;
      return matchQ && matchDate && matchVisit && matchSt;
    });

    const columns = [
      {
        label: 'Patient',
        render: (r) => `
          <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.patientName)}</button>
          <div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)} · ${UI.esc(r.consultationId)}</div>
        `
      },
      { label: 'Date', render: (r) => `<div class="tabular-nums">${UI.esc(r.date)}</div><div class="text-[11px] text-light-on-surface-variant tabular-nums">${UI.esc(r.time)}</div>` },
      { label: 'Visit Type', key: 'visitType' },
      {
        label: 'Diagnosis',
        render: (r) => `<div class="font-medium max-w-[260px]">${UI.esc(r.diagnosis)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.doctorName)}</div>`
      },
      { label: 'Charge', render: (r) => `<span class="tabular-nums">${D.formatCurrency(r.charge)}</span>` },
      { label: 'Paid', render: (r) => `<span class="tabular-nums text-emerald-700">${D.formatCurrency(r.paidAmount)}</span>` },
      { label: 'Balance', render: (r) => `<span class="tabular-nums ${r.balance > 0 ? 'text-light-error font-semibold' : 'text-light-on-surface-variant'}">${D.formatCurrency(r.balance)}</span>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCConsultations.openDetailsDrawer('${UI.esc(r.consultationId)}')"
              class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">View</button>
            ${r.balance > 0 ? `<button type="button" onclick="window.SCConsultations.openCollectModal('${UI.esc(r.consultationId)}')" class="px-2 py-1 rounded bg-light-primary text-white text-label-sm">Collect</button>` : ''}
            ${r.status === 'Open' && isClinicalAuthorized()
              ? `<button type="button" onclick="window.SCConsultations.markCompleted('${UI.esc(r.consultationId)}')" class="px-2 py-1 rounded bg-emerald-600 text-white text-label-sm">Complete</button>`
              : ''}
          </div>
        `
      }
    ];

    const totalCharges = D.consultations.reduce((s, c) => s + Number(c.charge || 0), 0);
    const totalPaid = D.consultations.reduce((s, c) => s + Number(c.paidAmount || 0), 0);
    const totalBal = D.consultations.reduce((s, c) => s + Number(c.balance || 0), 0);

    return `
      ${UI.pageHeader({
        title: 'Consultations',
        description: 'Clinical assessments, follow-up visits, diagnoses, patient treatment notes & consultation billing (Parent Ping Module 08).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Consultations' }],
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Consultation Access Role" onchange="window.SCConsultations.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Owner / Admin" ${state.role === 'Owner / Admin' ? 'selected' : ''}>Role: Owner / Admin</option>
              <option value="Doctor / Clinical Admin" ${state.role === 'Doctor / Clinical Admin' ? 'selected' : ''}>Role: Doctor / Clinical Admin</option>
              <option value="Front Desk (Restricted)" ${state.role === 'Front Desk (Restricted)' ? 'selected' : ''}>Role: Front Desk (Restricted)</option>
            </select>
          </div>
          ${UI.btnPrimary({ label: 'New Consultation', icon: 'stethoscope', onclick: 'window.SCConsultations.openNewModal()' })}
        `
      })}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Consultations', value: D.consultations.length, icon: 'stethoscope', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Open Assessments', value: D.consultations.filter((c) => c.status === 'Open').length, icon: 'pending_actions', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Completed', value: D.consultations.filter((c) => c.status === 'Completed').length, icon: 'task_alt', subtitle: 'Read-only unless reopened', tone: 'success' })}
        ${UI.kpiCard({ title: 'Collected / Balance', value: D.formatCurrency(totalPaid), icon: 'payments', subtitle: `Outstanding: ${D.formatCurrency(totalBal)} of ${D.formatCurrency(totalCharges)}`, tone: 'info' })}
      </div>

      ${UI.searchFilterBar({
        id: 'cns-filter-bar',
        searchId: 'cns-search-input',
        placeholder: 'Search patient, Contact ID, diagnosis or doctor...',
        searchValue: state.search,
        rightLabel: `${filtered.length} consultations`,
        filters: [
          { id: 'cns-date-filter', type: 'date', label: 'Date', value: state.dateFilter },
          { id: 'cns-visit-filter', label: 'Visit Type', value: state.visitFilter, options: [{ value: '', label: 'All visit types' }, ...VISIT_TYPES] },
          { id: 'cns-status-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All statuses' }, 'Open', 'Completed'] }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function openNewModal(editId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const ex = editId ? D.consultations.find((c) => c.consultationId === editId) : null;
    if (ex && ex.status === 'Completed') {
      return UI.toast('Completed consultations are read-only unless reopened by an authorized user.', 'error');
    }

    const docs = getDoctorContacts();
    UI.openModal({
      title: ex ? `Edit Consultation — ${ex.consultationId}` : 'New Consultation',
      subtitle: 'Linked to centralized patient Contact ID and Billing & Payments.',
      size: 'xl',
      bodyHtml: `
        <form id="cns-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.selectInput({ id: 'cf-patient', label: 'Patient (from Contacts / Members)', value: ex?.contactId || D.members[0]?.contactId, options: D.members.map((m) => ({ value: m.contactId, label: `${m.name} (${m.contactId})` })), required: true })}
          ${UI.selectInput({ id: 'cf-doctor', label: 'Doctor / Medical Professional', value: ex?.doctorContactId || docs[0]?.contactId, options: docs.map((d) => ({ value: d.contactId, label: `${d.name} (${d.doctorMeta?.specialization || 'Medical'})` })), required: true })}
          ${UI.datePicker({ id: 'cf-date', label: 'Consultation Date', value: ex?.date || D.TODAY, required: true })}
          ${UI.formInput({ id: 'cf-time', label: 'Time', type: 'time', value: ex?.time || '10:30', required: true })}
          ${UI.selectInput({ id: 'cf-visit', label: 'Visit Type', value: ex?.visitType || 'New Assessment', options: VISIT_TYPES, required: true })}
          ${UI.selectInput({ id: 'cf-status', label: 'Status', value: ex?.status || 'Open', options: ['Open', 'Completed'] })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'cf-diag', label: 'Diagnosis *', value: ex?.diagnosis || '', required: true, placeholder: 'Primary clinical assessment / diagnosis' })}</div>
          ${UI.formInput({ id: 'cf-charge', label: 'Consultation Charge (INR)', type: 'number', min: 0, value: ex?.charge ?? 800, required: true })}
          ${UI.formInput({ id: 'cf-paid', label: 'Amount Paid (INR)', type: 'number', min: 0, value: ex?.paidAmount ?? 0 })}
          ${UI.selectInput({ id: 'cf-mode', label: 'Payment Mode', value: ex?.paymentMode || 'UPI', options: ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Pending'] })}
          <div></div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'cf-assess', label: 'Clinical Assessment & Observations', value: ex?.assessmentNotes || '', rows: 2 })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'cf-plan', label: 'Treatment Plan & Recommendations', value: ex?.treatmentPlan || '', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: ex ? 'Update Consultation' : 'Save Consultation', icon: 'save', onclick: `window.SCConsultations.saveConsultation('${UI.esc(editId)}')` })}
      `
    });
  }

  function saveConsultation(editId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('cns-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('cf-patient').value;
    const patient = D.contacts.find((c) => c.contactId === contactId);
    const doctorId = document.getElementById('cf-doctor').value;
    const doctor = D.contacts.find((c) => c.contactId === doctorId);
    const charge = Math.max(0, Number(document.getElementById('cf-charge').value || 0));
    const paidAmount = Math.min(charge, Math.max(0, Number(document.getElementById('cf-paid').value || 0)));
    const balance = Math.max(0, charge - paidAmount);
    const status = document.getElementById('cf-status').value;
    const paymentMode = document.getElementById('cf-mode').value;
    const date = document.getElementById('cf-date').value;
    const diagnosis = document.getElementById('cf-diag').value.trim();

    if (editId) {
      const c = D.consultations.find((x) => x.consultationId === editId);
      if (!c) return;
      Object.assign(c, {
        contactId,
        patientName: patient?.name || contactId,
        doctorContactId: doctorId,
        doctorName: doctor?.name || 'Dr. Meera Deshmukh',
        date,
        time: document.getElementById('cf-time').value,
        visitType: document.getElementById('cf-visit').value,
        diagnosis,
        charge,
        paidAmount,
        balance,
        paymentMode,
        status,
        completedAt: status === 'Completed' ? `${D.TODAY} 16:18` : '',
        assessmentNotes: document.getElementById('cf-assess').value.trim(),
        treatmentPlan: document.getElementById('cf-plan').value.trim()
      });
      const inv = syncPackageBillingOnDashboard(c);
      if (inv) {
        inv.amount = charge;
        inv.paidAmount = paidAmount;
        inv.outstandingAmount = balance;
        inv.paymentStatus = balance === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';
      }
      UI.toast(`Updated consultation ${c.consultationId}`);
    } else {
      const newId = 'CNS-' + (701 + D.consultations.length);
      let invoiceNo = '';
      if (charge > 0) {
        invoiceNo = `INV-2026-${String(95 + D.invoices.length).padStart(3, '0')}`;
        D.invoices.unshift({
          invoiceNo,
          contactId,
          memberName: patient?.name || contactId,
          invoiceDate: D.TODAY,
          dueDate: D.shiftDays(3),
          category: 'Physiotherapy Charges',
          amount: charge,
          paidAmount,
          outstandingAmount: balance,
          paymentStatus: balance === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending',
          paymentMethod: paidAmount > 0 ? paymentMode : 'Pending',
          type: 'Service Charge',
          lineItems: [{ label: `Consultation ${newId}: ${diagnosis}`, category: 'Physiotherapy Charges', amount: charge }]
        });
        if (paidAmount > 0) {
          D.paymentTransactions.unshift({
            txId: 'TXN-' + (901 + D.paymentTransactions.length),
            invoiceNo,
            contactId,
            memberName: patient?.name || contactId,
            date: D.TODAY,
            time: '16:18',
            amount: paidAmount,
            type: 'Payment',
            status: 'Success',
            method: paymentMode,
            serviceCategory: 'Consultation'
          });
        }
      }
      D.consultations.unshift({
        consultationId: newId,
        contactId,
        patientName: patient?.name || contactId,
        date,
        time: document.getElementById('cf-time').value,
        visitType: document.getElementById('cf-visit').value,
        doctorContactId: doctorId,
        doctorName: doctor?.name || 'Dr. Meera Deshmukh',
        diagnosis,
        assessmentNotes: document.getElementById('cf-assess').value.trim(),
        treatmentPlan: document.getElementById('cf-plan').value.trim(),
        charge,
        paidAmount,
        balance,
        paymentMode,
        invoiceNo,
        status,
        completedAt: status === 'Completed' ? `${D.TODAY} 16:18` : '',
        reopenedBy: ''
      });
      UI.toast(`Created consultation ${newId}${invoiceNo ? ` (${invoiceNo})` : ''}`);
    }

    UI.closeModal();
    window.SCApp.refresh();
  }

  function openDetailsDrawer(consultationId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.consultations.find((x) => x.consultationId === consultationId);
    if (!c) return;
    const canSeeClinical = isClinicalAuthorized();
    const linkedDocs = D.documents.filter((d) => d.contactId === c.contactId && (canSeeClinical || d.category !== 'Medical Records'));
    const isCompleted = c.status === 'Completed';

    UI.openDrawer({
      title: `${c.consultationId} — ${c.patientName}`,
      subtitle: `${c.visitType} · ${c.date} ${c.time} · ${c.doctorName} · Contact ID: ${c.contactId}`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Status</span>${UI.statusBadge(c.status)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Charge</span><strong>${D.formatCurrency(c.charge)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Paid</span><strong class="text-emerald-700">${D.formatCurrency(c.paidAmount)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Balance</span><strong class="${c.balance > 0 ? 'text-light-error' : ''}">${D.formatCurrency(c.balance)}</strong></div>
          </div>

          ${isCompleted ? `
            <div class="rounded border border-emerald-200 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2 text-emerald-950">
              <span><strong>Read-Only Record:</strong> Consultation completed${c.completedAt ? ` at ${UI.esc(c.completedAt)}` : ''}. Editing is locked unless reopened.</span>
              ${isClinicalAuthorized() ? UI.btnSecondary({ label: 'Reopen Consultation', icon: 'lock_open', onclick: `window.SCConsultations.reopenConsultation('${UI.esc(c.consultationId)}')` }) : ''}
            </div>
          ` : ''}

          <div class="rounded border border-light-outline-variant p-3">
            <div class="font-title text-title-md mb-1">Diagnosis &amp; Clinical Notes</div>
            <div><strong>Diagnosis:</strong> ${UI.esc(c.diagnosis)}</div>
            ${canSeeClinical ? `
              <div class="mt-2"><strong>Assessment:</strong> ${UI.esc(c.assessmentNotes || '—')}</div>
              <div class="mt-1"><strong>Treatment Plan:</strong> ${UI.esc(c.treatmentPlan || '—')}</div>
            ` : `<div class="mt-2 rounded bg-amber-50 border border-amber-200 p-2.5 text-amber-900">Detailed clinical notes restricted for Front Desk role.</div>`}
          </div>

          <div>
            <div class="font-title text-title-md mb-2">Linked Patient Documents (${linkedDocs.length})</div>
            ${UI.dataTable({
              showPagination: false,
              rows: linkedDocs,
              emptyOptions: { title: 'No accessible documents for this patient' },
              columns: [
                { label: 'Title', render: (d) => `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCDocuments.openDocDrawer('${UI.esc(d.id)}')" class="font-medium text-light-primary hover:underline">${UI.esc(d.title)}</button>` },
                { label: 'Category', key: 'category' },
                { label: 'Status', render: (d) => UI.statusBadge(d.verificationStatus) }
              ]
            })}
          </div>
        </div>
      `,
      footerHtml: `
        ${c.balance > 0 ? UI.btnSecondary({ label: 'Collect Payment', icon: 'payments', onclick: `window.SCUI.closeDrawer(); window.SCConsultations.openCollectModal('${UI.esc(c.consultationId)}')` }) : ''}
        ${!isCompleted && isClinicalAuthorized() ? UI.btnSecondary({ label: 'Edit Consultation', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCConsultations.openNewModal('${UI.esc(c.consultationId)}')` }) : ''}
        ${UI.btnPrimary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
  }

  function markCompleted(consultationId) {
    const D = window.SCData;
    const c = D.consultations.find((x) => x.consultationId === consultationId);
    if (!c) return;
    c.status = 'Completed';
    c.completedAt = `${D.TODAY} 16:18`;
    window.SCUI.toast(`${c.consultationId} marked Completed (now read-only)`);
    window.SCApp.refresh();
  }

  function reopenConsultation(consultationId) {
    if (!isClinicalAuthorized()) return window.SCUI.toast('Authorization required to reopen completed consultations.', 'error');
    const c = window.SCData.consultations.find((x) => x.consultationId === consultationId);
    if (!c) return;
    c.status = 'Open';
    c.reopenedBy = window.SCData.currentUser.fullName;
    window.SCUI.toast(`${c.consultationId} reopened for editing`);
    openDetailsDrawer(consultationId);
  }

  function openCollectModal(consultationId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.consultations.find((x) => x.consultationId === consultationId);
    if (!c || c.balance <= 0) return;
    UI.openModal({
      title: `Collect Consultation Payment — ${c.consultationId}`,
      subtitle: `${c.patientName} (${c.contactId}) · Balance: ${D.formatCurrency(c.balance)}`,
      bodyHtml: `
        <form id="cns-pay-form" class="flex flex-col gap-gutter-md">
          ${UI.formInput({ id: 'cp-amt', label: 'Payment Amount (INR)', type: 'number', min: 1, max: c.balance, value: c.balance, required: true })}
          ${UI.selectInput({ id: 'cp-mode', label: 'Payment Mode', options: ['UPI', 'Cash', 'Card', 'Bank Transfer'] })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Record Payment', icon: 'payments', onclick: `window.SCConsultations.confirmCollect('${UI.esc(consultationId)}')` })}
      `
    });
  }

  function confirmCollect(consultationId) {
    const D = window.SCData;
    const c = D.consultations.find((x) => x.consultationId === consultationId);
    const form = document.getElementById('cns-pay-form');
    if (!c || !form.reportValidity()) return;
    const amt = Math.min(c.balance, Number(document.getElementById('cp-amt').value || 0));
    const mode = document.getElementById('cp-mode').value;
    c.paidAmount += amt;
    c.balance = Math.max(0, c.charge - c.paidAmount);
    c.paymentMode = mode;

    const inv = syncPackageBillingOnDashboard(c);
    if (inv) {
      inv.paidAmount += amt;
      inv.outstandingAmount = Math.max(0, inv.amount - inv.paidAmount);
      inv.paymentStatus = inv.outstandingAmount === 0 ? 'Paid' : 'Partial';
    }
    D.paymentTransactions.unshift({
      txId: 'TXN-' + (901 + D.paymentTransactions.length),
      invoiceNo: c.invoiceNo || c.consultationId,
      contactId: c.contactId,
      memberName: c.patientName,
      date: D.TODAY,
      time: '16:19',
      amount: amt,
      type: 'Payment',
      status: 'Success',
      method: mode,
      serviceCategory: 'Consultation'
    });
    window.SCUI.closeModal();
    window.SCUI.toast(`Collected ${D.formatCurrency(amt)} for ${c.consultationId}`);
    window.SCApp.refresh();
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
    bind('cns-search-input', 'search', true);
    bind('cns-date-filter', 'dateFilter');
    bind('cns-visit-filter', 'visitFilter');
    bind('cns-status-filter', 'statusFilter');
  }

  return {
    render,
    bindEvents,
    setRole: (r) => { state.role = r; window.SCApp.refresh(); },
    openNewModal,
    saveConsultation,
    openDetailsDrawer,
    markCompleted,
    reopenConsultation,
    openCollectModal,
    confirmCollect
  };
})();

/* =========================================================
 * MODULE 6: SESSIONS & PACKAGE TYPES (Parent Thinkonic Ping)
 * ========================================================= */
window.SCSessions = (function () {
  const state = {
    subView: 'packages', // 'packages' | 'package-types' | 'visits'
    search: '',
    statusFilter: '',
    editingTypeId: ''
  };

  function syncPackageStatus(pkg) {
    const today = window.SCData.TODAY;
    if (pkg.status === 'Cancelled') return;
    if (pkg.expiryDate && pkg.expiryDate < today && pkg.remainingSessions > 0) {
      pkg.status = 'Expired';
      return;
    }
    const openVisit = window.SCData.sessionVisits.some((v) => v.patientPackageId === pkg.patientPackageId && v.status === 'Checked In');
    if (pkg.remainingSessions === 0 && !openVisit) {
      pkg.status = 'Completed';
    } else if (pkg.remainingSessions <= 2) {
      pkg.status = 'Renewal Pending';
    } else {
      pkg.status = 'Active';
    }
  }

  function render() {
    window.SCData.patientPackages.forEach(syncPackageStatus);
    if (state.subView === 'package-types') return renderPackageTypesView();
    return renderMainSessionsView();
  }

  function renderMainSessionsView() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filteredPkgs = D.patientPackages.filter((p) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${p.contactName} ${p.contactId} ${p.packageName} ${p.patientPackageId}`.toLowerCase().includes(q);
      const matchSt = !state.statusFilter || p.status === state.statusFilter;
      return matchQ && matchSt;
    });

    const pkgCols = [
      {
        label: 'Contact',
        render: (r) => `
          <button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.contactName)}</button>
          <div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)} · ${UI.esc(r.patientPackageId)}</div>
        `
      },
      {
        label: 'Package',
        render: (r) => `<div class="font-medium">${UI.esc(r.packageName)}</div><div class="text-[11px] text-light-on-surface-variant">${D.formatCurrency(r.price)} · Purchased ${UI.esc(r.purchaseDate)}</div>`
      },
      {
        label: 'Remaining',
        render: (r) => `<span class="font-headline font-semibold tabular-nums ${r.remainingSessions <= 2 ? 'text-light-warning' : 'text-light-on-surface'}">${r.remainingSessions} / ${r.totalSessions}</span>`
      },
      { label: 'Expires', render: (r) => r.expiryDate ? `<span class="tabular-nums">${UI.esc(r.expiryDate)}</span>` : `<span class="text-light-on-surface-variant">No expiry</span>` },
      {
        label: 'Payment',
        render: (r) => `
          <div class="text-[12px] tabular-nums">Paid ${D.formatCurrency(r.paidAmount)} / ${D.formatCurrency(r.price)}</div>
          ${UI.statusBadge(r.paymentStatus)}
        `
      },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
            ${r.remainingSessions > 0 && !['Cancelled', 'Expired'].includes(r.status)
              ? `<button type="button" onclick="window.SCSessions.openCheckInModal('${UI.esc(r.patientPackageId)}')" class="px-2.5 py-1 rounded bg-light-primary text-white font-medium text-label-sm">Check-in</button>`
              : ''}
            <button type="button" onclick="window.SCSessions.openPackageVisitsDrawer('${UI.esc(r.patientPackageId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Visits</button>
            ${r.outstandingAmount > 0 ? `<button type="button" onclick="window.SCSessions.openPackagePaymentModal('${UI.esc(r.patientPackageId)}')" class="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-label-sm">Pay Bal</button>` : ''}
            ${r.status !== 'Cancelled' ? `<button type="button" onclick="window.SCSessions.cancelPatientPackage('${UI.esc(r.patientPackageId)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm">Cancel</button>` : ''}
          </div>
        `
      }
    ];

    const visitCols = [
      { label: 'Visit ID', render: (r) => `<span class="font-mono text-mono-sm font-medium">${UI.esc(r.visitId)}</span>` },
      { label: 'Patient (Contact ID)', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.patientName)}</button> <span class="font-mono text-[11px] text-light-on-surface-variant">(${UI.esc(r.contactId)})</span>` },
      { label: 'Package', key: 'packageName' },
      { label: 'Specialist', key: 'specialistName' },
      { label: 'Date / Check-in / Out', render: (r) => `<span class="tabular-nums">${UI.esc(r.date)} · ${UI.esc(r.checkInTime)}${r.checkOutTime ? ` → ${UI.esc(r.checkOutTime)}` : ''}</span>` },
      { label: 'Progress Note', render: (r) => `<span class="text-body-sm">${UI.esc(r.progressNote || '—')}</span>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => r.status === 'Checked In'
          ? `
            <div class="flex items-center gap-1 whitespace-nowrap">
              <button type="button" onclick="window.SCSessions.openCheckOutModal('${UI.esc(r.visitId)}')" class="px-2 py-1 rounded bg-emerald-600 text-white text-label-sm">Check-out</button>
              <button type="button" onclick="window.SCSessions.cancelSessionVisit('${UI.esc(r.visitId)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm">Cancel Visit</button>
            </div>
          `
          : `<span class="text-label-sm text-light-on-surface-variant">${r.status === 'Cancelled' ? 'Unit returned' : 'Recorded'}</span>`
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Sessions & Treatment Packages',
        description: 'Manage reusable Package Types, patient packages, session check-ins (deduct 1), check-outs, and cancellations (Parent Ping Module 6).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Sessions' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Package types', icon: 'inventory_2', onclick: "window.SCSessions.setSubView('package-types')" })}
          ${UI.btnPrimary({ label: 'Assign Package', icon: 'add_card', onclick: 'window.SCSessions.openAssignPackageModal()' })}
        `
      })}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Active Packages', value: D.patientPackages.filter((p) => p.status === 'Active').length, icon: 'confirmation_number', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Renewal Pending (Low Bal)', value: D.patientPackages.filter((p) => p.status === 'Renewal Pending').length, icon: 'warning', subtitle: '≤ 2 sessions remaining', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Checked-in Visits Today', value: D.sessionVisits.filter((v) => v.date === D.TODAY && v.status !== 'Cancelled').length, icon: 'how_to_reg', tone: 'success' })}
        ${UI.kpiCard({ title: 'Reusable Package Types', value: D.parentPackageTypes.length, icon: 'inventory_2', onclick: "window.SCSessions.setSubView('package-types')", tone: 'info' })}
      </div>

      ${UI.tabs({
        activeId: state.subView,
        onChange: 'window.SCSessions.setSubView',
        items: [
          { id: 'packages', label: 'Patient Packages', count: D.patientPackages.length },
          { id: 'visits', label: 'Therapy Visits (Check-in / Out)', count: D.sessionVisits.length }
        ]
      })}

      ${state.subView === 'packages' ? `
        ${UI.searchFilterBar({
          id: 'ses-filter-bar',
          searchId: 'ses-search-input',
          placeholder: 'Search patient name, Contact ID or package name...',
          searchValue: state.search,
          rightLabel: `${filteredPkgs.length} packages`,
          filters: [{ id: 'ses-status-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All statuses' }, 'Active', 'Renewal Pending', 'Completed', 'Expired', 'Cancelled'] }]
        })}
        ${UI.dataTable({ columns: pkgCols, rows: filteredPkgs })}
      ` : UI.dataTable({ columns: visitCols, rows: D.sessionVisits })}
    `;
  }

  /* EXACT PARENT PACKAGE TYPES VIEW (Matches Uploaded Screenshot) */
  function renderPackageTypesView() {
    const D = window.SCData;
    const UI = window.SCUI;
    const editing = state.editingTypeId ? D.parentPackageTypes.find((t) => t.typeId === state.editingTypeId) : null;

    return `
      <div class="flex flex-col gap-gutter-lg max-w-4xl">
        <div class="flex items-center gap-3">
          <button type="button" onclick="window.SCSessions.setSubView('packages')"
            class="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-light-surface-container-low text-light-on-surface" title="Back to Sessions">
            <span class="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div>
            <h1 class="font-headline text-headline-lg text-light-on-surface">Package types</h1>
            <p class="font-body text-body-sm text-light-on-surface-variant">Reusable packages staff can assign from</p>
          </div>
        </div>

        <!-- Inline Package Type Creation / Edit Card (Matches Parent Screenshot) -->
        <form id="pkg-type-inline-form" onsubmit="event.preventDefault(); window.SCSessions.savePackageType();"
          class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div class="sm:col-span-5">
              <label for="pt-name" class="block font-label text-label-sm text-light-on-surface-variant mb-1">Name</label>
              <input id="pt-name" type="text" required value="${UI.esc(editing?.name || '')}" placeholder="10-session physio"
                class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
            </div>
            <div class="sm:col-span-2">
              <label for="pt-sessions" class="block font-label text-label-sm text-light-on-surface-variant mb-1">Sessions</label>
              <input id="pt-sessions" type="number" min="1" required value="${UI.esc(editing?.sessions || '')}"
                class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm tabular-nums" />
            </div>
            <div class="sm:col-span-3">
              <label for="pt-price" class="block font-label text-label-sm text-light-on-surface-variant mb-1">Price (₹)</label>
              <input id="pt-price" type="number" min="0" required value="${UI.esc(editing?.price ?? '')}"
                class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm tabular-nums" />
            </div>
            <div class="sm:col-span-2">
              <label for="pt-days" class="block font-label text-label-sm text-light-on-surface-variant mb-1">Days (blank = No expiry)</label>
              <input id="pt-days" type="number" min="0" value="${editing?.validityDays ? UI.esc(editing.validityDays) : ''}" placeholder="No expiry"
                class="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm tabular-nums" />
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${UI.btnPrimary({ label: editing ? 'Save package type' : '+ Add package type', type: 'submit' })}
            ${editing ? UI.btnSecondary({ label: 'Cancel Edit', onclick: 'window.SCSessions.cancelEditPackageType()' }) : ''}
          </div>
        </form>

        <!-- Package Types Listing -->
        <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-light-outline-variant text-label-sm font-label uppercase text-light-on-surface-variant">
                <th class="px-4 py-3">NAME</th>
                <th class="px-4 py-3">SESSIONS</th>
                <th class="px-4 py-3">PRICE</th>
                <th class="px-4 py-3">VALIDITY</th>
                <th class="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-variant text-body-sm">
              ${D.parentPackageTypes.map((pt) => `
                <tr class="hover:bg-light-surface-container-low/60">
                  <td class="px-4 py-3.5 font-medium text-light-on-surface">${UI.esc(pt.name)}</td>
                  <td class="px-4 py-3.5 tabular-nums">${pt.sessions}</td>
                  <td class="px-4 py-3.5 tabular-nums">${D.formatCurrency(pt.price)}</td>
                  <td class="px-4 py-3.5 text-light-on-surface-variant">${pt.validityDays ? `${pt.validityDays} days` : 'No expiry'}</td>
                  <td class="px-4 py-3.5 text-right whitespace-nowrap">
                    <button type="button" onclick="window.SCSessions.editPackageType('${UI.esc(pt.typeId)}')" title="Edit"
                      class="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface">
                      <span class="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button type="button" onclick="window.SCSessions.deletePackageType('${UI.esc(pt.typeId)}')" title="Delete"
                      class="p-1.5 rounded text-light-error hover:bg-red-50">
                      <span class="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function savePackageType() {
    const D = window.SCData;
    const UI = window.SCUI;
    const name = document.getElementById('pt-name').value.trim();
    const sessions = Math.max(1, Number(document.getElementById('pt-sessions').value || 0));
    const price = Math.max(0, Number(document.getElementById('pt-price').value || 0));
    const daysRaw = document.getElementById('pt-days').value.trim();
    const validityDays = daysRaw && Number(daysRaw) > 0 ? Number(daysRaw) : null;
    if (!name || !sessions) return UI.toast('Package Name and Sessions are required.', 'error');

    if (state.editingTypeId) {
      const ex = D.parentPackageTypes.find((t) => t.typeId === state.editingTypeId);
      if (ex) Object.assign(ex, { name, sessions, price, validityDays });
      state.editingTypeId = '';
      UI.toast(`Updated package type "${name}"`);
    } else {
      D.parentPackageTypes.unshift({
        typeId: 'PKT-' + String(D.parentPackageTypes.length + 1).padStart(2, '0'),
        name,
        sessions,
        price,
        validityDays,
        description: `${sessions}-session reusable package`
      });
      UI.toast(`Added package type "${name}"`);
    }
    window.SCApp.refresh();
  }

  function deletePackageType(typeId) {
    const D = window.SCData;
    const pt = D.parentPackageTypes.find((t) => t.typeId === typeId);
    if (!pt) return;
    window.SCDeletions.confirmDeleteWithReason({
      entityType: 'Package type',
      entityLabel: 'package type',
      recordName: pt.name,
      subInfo: `${pt.sessions} sessions · ${D.formatCurrency(pt.price)}`,
      recordId: pt.typeId,
      blockers: window.SCDeletions.checkPackageTypeDependencies(typeId),
      onDelete: () => {
        const idx = D.parentPackageTypes.findIndex((t) => t.typeId === typeId);
        if (idx === -1) return false;
        D.parentPackageTypes.splice(idx, 1);
      }
    });
  }

  /* ASSIGN PACKAGE MODAL */
  function openAssignPackageModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    const firstPt = D.parentPackageTypes[0];
    UI.openModal({
      title: 'Assign Package to Citizen',
      subtitle: 'Total sessions, price, and expiry derive directly from the selected Package Type.',
      bodyHtml: `
        <form id="assign-ppk-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ap-contact', label: 'Select Patient / Citizen (Contacts)', options: D.members.map((m) => ({ value: m.contactId, label: `${m.name} (${m.contactId})` })), required: true })}</div>
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ap-type', label: 'Package Type', value: firstPt?.typeId || '', options: D.parentPackageTypes.map((pt) => ({ value: pt.typeId, label: `${pt.name} — ${pt.sessions} sessions · ${D.formatCurrency(pt.price)} (${pt.validityDays ? `${pt.validityDays}d` : 'No expiry'})` })), required: true })}</div>
          ${UI.datePicker({ id: 'ap-date', label: 'Purchase / Start Date', value: D.TODAY, required: true })}
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Derived Expiry</label>
            <input id="ap-expiry" type="text" readonly class="w-full rounded border border-light-outline-variant bg-light-surface-container px-3 py-2 text-body-sm" />
          </div>
          ${UI.formInput({ id: 'ap-paid', label: 'Initial Payment (INR)', type: 'number', min: 0, value: firstPt?.price ?? 0, required: true })}
          ${UI.selectInput({ id: 'ap-mode', label: 'Payment Mode', options: ['UPI', 'Cash', 'Card', 'Bank Transfer'] })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Assign Package', icon: 'check_circle', onclick: 'window.SCSessions.confirmAssignPackage()' })}
      `
    });
    setTimeout(() => {
      const sync = () => {
        const pt = D.parentPackageTypes.find((t) => t.typeId === document.getElementById('ap-type')?.value);
        const start = document.getElementById('ap-date')?.value || D.TODAY;
        const expEl = document.getElementById('ap-expiry');
        if (expEl && pt) expEl.value = pt.validityDays ? D.shiftDays(pt.validityDays, start) : 'No expiry';
      };
      sync();
      document.getElementById('ap-type')?.addEventListener('change', () => {
        const pt = D.parentPackageTypes.find((t) => t.typeId === document.getElementById('ap-type')?.value);
        if (pt && document.getElementById('ap-paid')) document.getElementById('ap-paid').value = pt.price;
        sync();
      });
      document.getElementById('ap-date')?.addEventListener('change', sync);
    }, 25);
  }

  function confirmAssignPackage() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('assign-ppk-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('ap-contact').value;
    const contact = D.contacts.find((c) => c.contactId === contactId);
    const pt = D.parentPackageTypes.find((t) => t.typeId === document.getElementById('ap-type').value);
    if (!pt) return;
    const purchaseDate = document.getElementById('ap-date').value;
    const expiryDate = pt.validityDays ? D.shiftDays(pt.validityDays, purchaseDate) : '';
    const paidAmount = Math.min(pt.price, Math.max(0, Number(document.getElementById('ap-paid').value || 0)));
    const outstandingAmount = Math.max(0, pt.price - paidAmount);
    const mode = document.getElementById('ap-mode').value;
    const payStatus = outstandingAmount === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';

    const invNo = `INV-2026-${String(95 + D.invoices.length).padStart(3, '0')}`;
    D.invoices.unshift({
      invoiceNo: invNo,
      contactId,
      memberName: contact?.name || contactId,
      invoiceDate: D.TODAY,
      dueDate: D.shiftDays(5),
      category: 'Physiotherapy Charges',
      amount: pt.price,
      paidAmount,
      outstandingAmount,
      paymentStatus: payStatus,
      paymentMethod: paidAmount > 0 ? mode : 'Pending',
      type: 'Service Package',
      lineItems: [{ label: `${pt.name} (${pt.sessions} sessions)`, category: 'Physiotherapy Charges', amount: pt.price }]
    });
    if (paidAmount > 0) {
      D.paymentTransactions.unshift({
        txId: 'TXN-' + (901 + D.paymentTransactions.length),
        invoiceNo: invNo,
        contactId,
        memberName: contact?.name || contactId,
        date: D.TODAY,
        time: '16:20',
        amount: paidAmount,
        type: 'Payment',
        status: 'Success',
        method: mode,
        serviceCategory: 'Sessions Package'
      });
    }

    const pkgId = 'PPK-' + (101 + D.patientPackages.length);
    D.patientPackages.unshift({
      patientPackageId: pkgId,
      contactId,
      contactName: contact?.name || contactId,
      packageTypeId: pt.typeId,
      packageName: pt.name,
      totalSessions: pt.sessions,
      usedSessions: 0,
      remainingSessions: pt.sessions,
      purchaseDate,
      expiryDate,
      price: pt.price,
      paidAmount,
      outstandingAmount,
      paymentMode: mode,
      paymentStatus: payStatus,
      invoiceNo: invNo,
      status: 'Active'
    });

    UI.closeModal();
    UI.toast(`Assigned ${pt.name} (${pt.sessions} sessions) to ${contact?.name || contactId} · ${invNo}`);
    window.SCApp.refresh();
  }

  /* CHECK-IN (DEDUCT 1), CHECK-OUT (COMPLETE + PROGRESS NOTE), CANCEL (RETURN 1) */
  function openCheckInModal(patientPackageId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const pkg = D.patientPackages.find((p) => p.patientPackageId === patientPackageId);
    if (!pkg) return;
    if (pkg.remainingSessions <= 0) {
      return UI.toast('Cannot check in: 0 sessions remaining on this package.', 'error');
    }
    if (pkg.expiryDate && pkg.expiryDate < D.TODAY) {
      return UI.toast('Cannot check in: Package has expired.', 'error');
    }

    UI.openModal({
      title: `Session Check-in — ${pkg.contactName}`,
      subtitle: `${pkg.packageName} · Current Balance: ${pkg.remainingSessions} / ${pkg.totalSessions} (Check-in deducts 1 session)`,
      bodyHtml: `
        <form id="ses-checkin-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.selectInput({ id: 'sci-spec', label: 'Specialist / Therapist', options: D.specialistProfiles.map((sp) => ({ value: sp.contactId, label: `${sp.name} (${sp.designation})` })), required: true })}
          ${UI.formInput({ id: 'sci-time', label: 'Check-in Time', type: 'time', value: '11:00', required: true })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'sci-note', label: 'Initial Note (Optional)', placeholder: 'Session focus...' })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: `Confirm Check-in (${pkg.remainingSessions} → ${pkg.remainingSessions - 1})`, icon: 'how_to_reg', onclick: `window.SCSessions.confirmCheckIn('${UI.esc(pkg.patientPackageId)}')` })}
      `
    });
  }

  function confirmCheckIn(patientPackageId) {
    const D = window.SCData;
    const pkg = D.patientPackages.find((p) => p.patientPackageId === patientPackageId);
    if (!pkg || pkg.remainingSessions <= 0) return window.SCUI.toast('Zero remaining sessions.', 'error');
    const specId = document.getElementById('sci-spec').value;
    const sp = D.specialistProfiles.find((x) => x.contactId === specId);

    pkg.usedSessions += 1;
    pkg.remainingSessions = Math.max(0, pkg.totalSessions - pkg.usedSessions);

    const visitId = 'VIS-S' + String(D.sessionVisits.length + 1).padStart(2, '0');
    D.sessionVisits.unshift({
      visitId,
      patientPackageId: pkg.patientPackageId,
      contactId: pkg.contactId,
      patientName: pkg.contactName,
      packageName: pkg.packageName,
      specialistContactId: specId,
      specialistName: sp?.name || 'Rohan Joshi',
      date: D.TODAY,
      checkInTime: document.getElementById('sci-time').value,
      checkOutTime: '',
      status: 'Checked In',
      progressNote: document.getElementById('sci-note').value.trim(),
      unitDeducted: true
    });
    syncPackageStatus(pkg);
    window.SCUI.closeModal();
    window.SCUI.toast(`Checked in ${pkg.contactName} (${visitId}). Remaining balance: ${pkg.remainingSessions}/${pkg.totalSessions}`);
    window.SCApp.refresh();
  }

  function openCheckOutModal(visitId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const v = D.sessionVisits.find((x) => x.visitId === visitId);
    if (!v) return;
    UI.openModal({
      title: `Session Check-out — ${v.patientName}`,
      subtitle: `${v.packageName} · Checked in at ${v.checkInTime}`,
      bodyHtml: `
        <form id="ses-checkout-form" class="flex flex-col gap-gutter-md">
          ${UI.formInput({ id: 'sco-time', label: 'Check-out Time', type: 'time', value: '12:00', required: true })}
          ${UI.textArea({ id: 'sco-note', label: 'Treatment Progress Note', value: v.progressNote || '', required: true, rows: 3, placeholder: 'Therapy response, mobility gain, next session focus...' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Complete & Check-out', icon: 'check_circle', onclick: `window.SCSessions.confirmCheckOut('${UI.esc(v.visitId)}')` })}
      `
    });
  }

  function confirmCheckOut(visitId) {
    const D = window.SCData;
    const v = D.sessionVisits.find((x) => x.visitId === visitId);
    const form = document.getElementById('ses-checkout-form');
    if (!v || !form.reportValidity()) return;
    v.status = 'Completed';
    v.checkOutTime = document.getElementById('sco-time').value;
    v.progressNote = document.getElementById('sco-note').value.trim();
    const pkg = D.patientPackages.find((p) => p.patientPackageId === v.patientPackageId);
    if (pkg) syncPackageStatus(pkg);
    window.SCUI.closeModal();
    window.SCUI.toast(`Checked out ${v.patientName} (${v.visitId} completed)`);
    window.SCApp.refresh();
  }

  function cancelSessionVisit(visitId) {
    const D = window.SCData;
    const v = D.sessionVisits.find((x) => x.visitId === visitId);
    if (!v || v.status === 'Cancelled') return;
    v.status = 'Cancelled';
    const pkg = D.patientPackages.find((p) => p.patientPackageId === v.patientPackageId);
    let restoredMsg = '';
    if (pkg && v.unitDeducted) {
      v.unitDeducted = false;
      pkg.usedSessions = Math.max(0, pkg.usedSessions - 1);
      pkg.remainingSessions = Math.min(pkg.totalSessions, pkg.remainingSessions + 1);
      syncPackageStatus(pkg);
      restoredMsg = ` · Returned 1 session (${pkg.remainingSessions}/${pkg.totalSessions} remaining)`;
    }
    window.SCUI.toast(`Cancelled visit ${v.visitId}${restoredMsg}`);
    window.SCApp.refresh();
  }

  function openPackageVisitsDrawer(patientPackageId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const pkg = D.patientPackages.find((p) => p.patientPackageId === patientPackageId);
    if (!pkg) return;
    const visits = D.sessionVisits.filter((v) => v.patientPackageId === patientPackageId);

    UI.openDrawer({
      title: `${pkg.packageName} — ${pkg.contactName}`,
      subtitle: `${pkg.patientPackageId} · Contact ID: ${pkg.contactId} · Remaining: ${pkg.remainingSessions} / ${pkg.totalSessions}`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Balance</span><strong>${pkg.remainingSessions} / ${pkg.totalSessions}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Expiry</span>${UI.esc(pkg.expiryDate || 'No expiry')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Payment</span>${D.formatCurrency(pkg.paidAmount)} / ${D.formatCurrency(pkg.price)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Status</span>${UI.statusBadge(pkg.status)}</div>
          </div>
          ${UI.dataTable({
            showPagination: false,
            rows: visits,
            emptyOptions: { title: 'No check-in visits recorded on this package yet' },
            columns: [
              { label: 'Visit ID', key: 'visitId' },
              { label: 'Specialist', key: 'specialistName' },
              { label: 'Date / In / Out', render: (v) => `${v.date} ${v.checkInTime}${v.checkOutTime ? `–${v.checkOutTime}` : ''}` },
              { label: 'Progress Note', key: 'progressNote' },
              { label: 'Status', render: (v) => UI.statusBadge(v.status) }
            ]
          })}
        </div>
      `,
      footerHtml: `
        ${pkg.remainingSessions > 0 && !['Cancelled', 'Expired'].includes(pkg.status)
          ? UI.btnPrimary({ label: 'Check-in Session', icon: 'how_to_reg', onclick: `window.SCUI.closeDrawer(); window.SCSessions.openCheckInModal('${UI.esc(pkg.patientPackageId)}')` })
          : UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
  }

  function openPackagePaymentModal(patientPackageId) {
    const D = window.SCData;
    const pkg = D.patientPackages.find((p) => p.patientPackageId === patientPackageId);
    if (!pkg || !pkg.invoiceNo) return;
    window.SCSales.openRecordPaymentModal(pkg.invoiceNo);
  }

  function cancelPatientPackage(patientPackageId) {
    const pkg = window.SCData.patientPackages.find((p) => p.patientPackageId === patientPackageId);
    if (!pkg) return;
    window.SCUI.confirmDialog({
      title: `Cancel Package ${pkg.patientPackageId}?`,
      message: `Cancel "${pkg.packageName}" for ${pkg.contactName}? Historical visits remain intact.`,
      confirmLabel: 'Cancel Package',
      tone: 'danger',
      onConfirm: () => {
        pkg.status = 'Cancelled';
        window.SCUI.toast(`Cancelled ${pkg.patientPackageId}`);
        window.SCApp.refresh();
      }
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
    bind('ses-search-input', 'search', true);
    bind('ses-status-filter', 'statusFilter');
  }

  return {
    render,
    bindEvents,
    setSubView: (v) => { state.subView = v; state.editingTypeId = ''; window.SCApp.refresh(); },
    editPackageType: (id) => { state.editingTypeId = id; window.SCApp.refresh(); },
    cancelEditPackageType: () => { state.editingTypeId = ''; window.SCApp.refresh(); },
    savePackageType,
    deletePackageType,
    openAssignPackageModal,
    confirmAssignPackage,
    openCheckInModal,
    confirmCheckIn,
    openCheckOutModal,
    confirmCheckOut,
    cancelSessionVisit,
    openPackageVisitsDrawer,
    openPackagePaymentModal,
    cancelPatientPackage
  };
})();
