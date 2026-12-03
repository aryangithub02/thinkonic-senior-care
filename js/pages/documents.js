/**
 * DOCUMENTS MANAGEMENT MODULE — Operations Section (#documents)
 * Centralized repository for Senior Citizen admission, verification, checklists & readiness.
 * Integrates directly with Contacts, Member Directory, Health Records, Family Contacts,
 * Memberships, and Billing & Payments without duplicate file storage.
 */
window.SCDocuments = (function () {
  const CATEGORIES = [
    'Identity & Age Proof',
    'Medical Records',
    'Emergency Contact & Guardian Documents',
    'Photographs',
    'Admission Agreement & Indemnity Bond',
    'Other Documents'
  ];

  const DOC_TYPES_BY_CATEGORY = {
    'Identity & Age Proof': ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Senior Citizen Card', 'Birth / Age Proof', 'Other Government-Issued Identity Proof'],
    'Medical Records': ['Recent Health Check-up Reports', 'Ongoing Medication List', 'Doctor Prescriptions', 'Medical History', 'Diagnostic Reports', 'Fitness Certificate', 'Other Medical Documents'],
    'Emergency Contact & Guardian Documents': ['Guardian Aadhaar Card', 'Guardian PAN Card', 'Guardian Authorization Documents', 'Emergency Contact Verification Form'],
    'Photographs': ['Resident Recent Passport-Size Photograph', 'Primary Emergency Contact Passport-Size Photograph', 'Additional Photograph'],
    'Admission Agreement & Indemnity Bond': ['Signed Admission Agreement', 'Indemnity Bond', 'Medical Consent Form', 'House Rules Acceptance', 'Fee and Payment Agreement', 'Emergency Medical Authorization', 'Other Admission-Related Agreements'],
    'Other Documents': ['Fee & Payment Agreement', 'Transfer Letter', 'Other Supporting Document']
  };

  const VERIFICATION_STATUSES = ['Not Uploaded', 'Uploaded', 'Under Review', 'Verified', 'Rejected', 'Expired', 'Resubmission Required'];

  const state = {
    mainTab: 'All Documents', // All Documents | Admission Checklist | Photographs | Agreements & Indemnity | Access Logs
    role: 'Owner / Admin', // Owner / Admin | Doctor / Clinical Staff | Front Desk (Restricted)
    catFilter: '',
    memberFilter: '',
    statusFilter: '',
    expiryFilter: '',
    search: '',
    checklistMember: 'CNT-1001'
  };

  function isAdmin() {
    return state.role === 'Owner / Admin';
  }

  function canAccessDoc(doc) {
    if (isAdmin()) return true;
    const restrictedMedical = doc.category === 'Medical Records' || String(doc.accessLevel || '').includes('Restricted') || doc.accessLevel === 'Clinical Staff';
    if (state.role === 'Doctor / Clinical Staff') {
      return doc.category === 'Medical Records' || doc.category === 'Photographs' || doc.accessLevel === 'Care Team' || doc.accessLevel === 'Standard';
    }
    // Front Desk (Restricted)
    return !restrictedMedical && doc.category !== 'Identity & Age Proof' && doc.category !== 'Emergency Contact & Guardian Documents';
  }

  function isExpiringSoon(doc) {
    if (!doc.expiryDate) return false;
    const today = window.SCData.TODAY;
    const limit = window.SCData.shiftDays(30, today);
    return doc.expiryDate >= today && doc.expiryDate <= limit;
  }

  function isExpiredDoc(doc) {
    if (doc.verificationStatus === 'Expired') return true;
    if (!doc.expiryDate) return false;
    return doc.expiryDate < window.SCData.TODAY;
  }

  function syncExpiryStatuses() {
    window.SCData.documents.forEach((d) => {
      if (d.expiryDate && d.expiryDate < window.SCData.TODAY && d.verificationStatus !== 'Rejected') {
        d.verificationStatus = 'Expired';
      }
    });
  }

  function logDocAccess(doc, action) {
    const D = window.SCData;
    const now = new Date();
    const ts = `${D.TODAY} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    doc.accessLogs = doc.accessLogs || [];
    doc.accessLogs.unshift({
      timestamp: ts,
      actor: D.currentUser.fullName,
      role: state.role,
      action
    });
  }

  /* =========================================================
   * CHECKLIST EVALUATION & ADMISSION READINESS
   * ========================================================= */
  function evaluateMemberChecklist(contactId) {
    const D = window.SCData;
    const docs = D.documents.filter((d) => d.contactId === contactId);
    const items = D.documentChecklistPolicy.map((pol) => {
      const matched = docs.find((d) =>
        d.category === pol.category && (pol.docTypes.includes(d.docType) || String(d.title || '').toLowerCase().includes(pol.document.split(' ')[0].toLowerCase()))
      );
      const uploadStatus = matched ? 'Uploaded' : 'Not Uploaded';
      const verifyStatus = matched ? matched.verificationStatus : 'Pending';
      return {
        ...pol,
        matchedDoc: matched || null,
        uploadStatus,
        verifyStatus,
        isSatisfied: Boolean(matched && matched.verificationStatus === 'Verified')
      };
    });

    const mandatory = items.filter((i) => i.policy === 'Mandatory');
    const missingMandatory = mandatory.filter((i) => !i.matchedDoc);
    const pendingVerify = items.filter((i) => i.matchedDoc && ['Uploaded', 'Under Review', 'Resubmission Required'].includes(i.verifyStatus));
    const rejectedItems = items.filter((i) => i.matchedDoc && i.verifyStatus === 'Rejected');
    const verifiedItems = items.filter((i) => i.isSatisfied);

    const agrDoc = docs.find((d) => d.category === 'Admission Agreement & Indemnity Bond' && d.docType === 'Signed Admission Agreement');
    const medDocs = docs.filter((d) => d.category === 'Medical Records');
    const medVerified = medDocs.some((d) => d.verificationStatus === 'Verified');

    const ready = missingMandatory.length === 0 && rejectedItems.length === 0 && Boolean(agrDoc && agrDoc.signatureStatus === 'Signed' && agrDoc.verificationStatus === 'Verified');
    const approval = D.admissionApprovals[contactId] || null;

    return {
      items,
      totalChecklist: items.length,
      uploadedCount: items.filter((i) => i.matchedDoc).length,
      verifiedCount: verifiedItems.length,
      missingMandatory,
      pendingVerify,
      rejectedItems,
      agreementStatus: agrDoc ? `${agrDoc.signatureStatus || 'Pending Signature'} / ${agrDoc.verificationStatus}` : 'Not Uploaded',
      medicalStatus: !medDocs.length ? 'Not Uploaded' : (medVerified ? 'Verified' : 'Pending Clinical Review'),
      ready,
      approval
    };
  }

  /* =========================================================
   * MAIN DOCUMENTS PAGE RENDERER
   * ========================================================= */
  function render() {
    syncExpiryStatuses();
    const D = window.SCData;
    const UI = window.SCUI;

    const scopedDocs = D.documents.filter((d) => (!state.memberFilter || d.contactId === state.memberFilter));
    const totalRequired = state.memberFilter
      ? D.documentChecklistPolicy.filter((p) => p.policy === 'Mandatory').length
      : D.documentChecklistPolicy.filter((p) => p.policy === 'Mandatory').length * D.members.length;
    const uploadedDocs = scopedDocs.filter((d) => d.verificationStatus !== 'Not Uploaded').length;
    const verifiedDocs = scopedDocs.filter((d) => d.verificationStatus === 'Verified').length;
    const pendingDocs = scopedDocs.filter((d) => ['Uploaded', 'Under Review', 'Resubmission Required'].includes(d.verificationStatus)).length;
    const rejectedDocs = scopedDocs.filter((d) => d.verificationStatus === 'Rejected').length;
    const expiredDocs = scopedDocs.filter((d) => isExpiredDoc(d)).length;

    const verifyPct = uploadedDocs ? Math.round((verifiedDocs / uploadedDocs) * 100) : 0;

    const mainTabs = [
      { id: 'All Documents', label: 'All Documents', count: scopedDocs.length },
      { id: 'Admission Checklist', label: 'Admission Checklist & Readiness', count: D.documentChecklistPolicy.length },
      { id: 'Photographs', label: 'Photographs Gallery', count: scopedDocs.filter((d) => d.category === 'Photographs').length },
      { id: 'Agreements & Indemnity', label: 'Agreements & Indemnity', count: scopedDocs.filter((d) => d.category === 'Admission Agreement & Indemnity Bond').length },
      { id: 'Access Logs', label: 'Security & Audit Logs' }
    ];

    let bodyHtml = '';
    if (state.mainTab === 'All Documents') bodyHtml = renderAllDocumentsTab();
    else if (state.mainTab === 'Admission Checklist') bodyHtml = renderChecklistTab();
    else if (state.mainTab === 'Photographs') bodyHtml = renderPhotosTab();
    else if (state.mainTab === 'Agreements & Indemnity') bodyHtml = renderAgreementsTab();
    else if (state.mainTab === 'Access Logs') bodyHtml = renderAuditLogsTab();

    return `
      ${UI.pageHeader({
        title: 'Documents Management',
        description: 'Collect, upload, verify, and audit senior citizen identity, medical, guardian, photo, and admission agreement records.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Documents' }],
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">shield_person</span>
            <select aria-label="Document Access Role" onchange="window.SCDocuments.setRole(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm text-light-on-surface focus:ring-0 cursor-pointer">
              <option value="Owner / Admin" ${state.role === 'Owner / Admin' ? 'selected' : ''}>Role: Owner / Admin</option>
              <option value="Doctor / Clinical Staff" ${state.role === 'Doctor / Clinical Staff' ? 'selected' : ''}>Role: Doctor / Clinical Staff</option>
              <option value="Front Desk (Restricted)" ${state.role === 'Front Desk (Restricted)' ? 'selected' : ''}>Role: Front Desk (Restricted)</option>
            </select>
          </div>
          ${UI.btnPrimary({ label: 'Upload Document', icon: 'upload_file', onclick: "window.SCDocuments.openUploadModal()" })}
        `
      })}

      <!-- 6 Document Completion Summary Cards -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
        ${UI.kpiCard({ title: 'Required Docs Policy', value: totalRequired, icon: 'fact_check', subtitle: `${D.documentChecklistPolicy.filter((p) => p.policy === 'Mandatory').length} mandatory/resident`, tone: 'primary' })}
        ${UI.kpiCard({ title: 'Documents Uploaded', value: uploadedDocs, icon: 'cloud_done', subtitle: 'Uploaded to repository', tone: 'info' })}
        ${UI.kpiCard({ title: 'Documents Verified', value: verifiedDocs, icon: 'verified', subtitle: `${verifyPct}% of uploaded verified`, tone: 'success' })}
        ${UI.kpiCard({ title: 'Pending Verification', value: pendingDocs, icon: 'pending_actions', subtitle: 'Uploaded / Under Review', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Documents Rejected', value: rejectedDocs, icon: 'cancel', subtitle: 'Requires resubmission', tone: 'danger' })}
        ${UI.kpiCard({ title: 'Documents Expired', value: expiredDocs, icon: 'event_busy', subtitle: 'Renewal needed', tone: 'danger' })}
      </div>

      <!-- Completion Progress Distinguishing Uploaded vs Verified -->
      <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
        <div class="flex flex-wrap items-center justify-between gap-2 text-body-sm mb-2">
          <div>
            <strong>Document Verification Progress</strong>
            <span class="text-light-on-surface-variant ml-2">Uploaded (${uploadedDocs}) vs Verified (${verifiedDocs}) — Uploaded files are never auto-marked as verified.</span>
          </div>
          <span class="font-label text-label-sm tabular-nums text-light-primary font-semibold">${verifyPct}% Verified</span>
        </div>
        <div class="w-full h-3 rounded-full bg-light-surface-container overflow-hidden flex">
          <div class="bg-emerald-600 h-full" style="width:${verifyPct}%" title="Verified"></div>
          <div class="bg-sky-400 h-full" style="width:${Math.max(0, 100 - verifyPct)}%" title="Uploaded / Pending Review"></div>
        </div>
      </div>

      ${UI.tabs({ items: mainTabs, activeId: state.mainTab, onChange: 'window.SCDocuments.setMainTab' })}
      ${bodyHtml}
    `;
  }

  function renderAllDocumentsTab() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.documents.filter((d) => {
      if (!canAccessDoc(d)) return false;
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${d.id} ${d.title} ${d.docType} ${d.memberName} ${d.contactId} ${d.guardianName || ''} ${d.docNumber || ''}`.toLowerCase().includes(q);
      const matchCat = !state.catFilter || d.category === state.catFilter;
      const matchMem = !state.memberFilter || d.contactId === state.memberFilter;
      const matchSt = !state.statusFilter || d.verificationStatus === state.statusFilter;
      const matchExp = !state.expiryFilter
        || (state.expiryFilter === 'Expired' && isExpiredDoc(d))
        || (state.expiryFilter === 'Expiring Soon' && isExpiringSoon(d));
      return matchQ && matchCat && matchMem && matchSt && matchExp;
    });

    const catPills = `
      <div class="flex flex-wrap gap-1.5">
        <button type="button" onclick="window.SCDocuments.setCatFilter('')" class="px-2.5 py-1 rounded-full text-label-sm border ${!state.catFilter ? 'bg-light-primary text-white border-light-primary' : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'}">All Categories</button>
        ${CATEGORIES.map((c) => `
          <button type="button" onclick="window.SCDocuments.setCatFilter('${UI.esc(c)}')" class="px-2.5 py-1 rounded-full text-label-sm border ${state.catFilter === c ? 'bg-light-primary text-white border-light-primary' : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'}">${UI.esc(c)}</button>
        `).join('')}
      </div>
    `;

    const columns = [
      {
        label: 'Document Name',
        render: (r) => `
          <button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(r.id)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.title)}</button>
          <div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.docType)} · ${UI.esc(r.fileFormat || 'PDF')} (${UI.esc(r.fileSize || '—')}) · v${(r.versions || []).length || 1}</div>
        `
      },
      { label: 'Category', key: 'category' },
      { label: 'Associated Citizen', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}', 'Documents')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Contact ID', render: (r) => `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(r.contactId)}')" class="font-mono text-mono-sm text-light-primary hover:underline">${UI.esc(r.contactId)}</button>` },
      { label: 'Upload Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.uploadDate)}</span>` },
      { label: 'Uploaded By', key: 'uploadedBy' },
      {
        label: 'Verification Status',
        render: (r) => `
          ${UI.statusBadge(r.verificationStatus)}
          ${r.reviewedBy ? `<div class="text-[10px] text-light-on-surface-variant mt-0.5">By ${UI.esc(r.reviewedBy)}</div>` : ''}
        `
      },
      {
        label: 'Expiry Date',
        render: (r) => r.expiryDate
          ? `<span class="tabular-nums ${isExpiredDoc(r) ? 'text-light-error font-semibold' : isExpiringSoon(r) ? 'text-light-warning font-semibold' : ''}">${UI.esc(r.expiryDate)}</span>`
          : `<span class="text-light-on-surface-variant">N/A</span>`
      },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(r.id)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">Review / Preview</button>
            <button type="button" onclick="window.SCDocuments.openUploadModal('', '${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm">Replace</button>
          </div>
        `
      }
    ];

    return `
      ${!isAdmin() ? `<div class="rounded bg-amber-50 border border-amber-200 px-3 py-2 text-body-sm text-amber-900">Role-based access active (${UI.esc(state.role)}): Restricted identity/medical documents are filtered automatically and downloads/deletions are restricted.</div>` : ''}
      ${catPills}
      ${UI.searchFilterBar({
        id: 'doc-filter-bar',
        searchId: 'doc-search-input',
        placeholder: 'Search document name, type, citizen, Contact ID or number...',
        searchValue: state.search,
        rightLabel: `${filtered.length} accessible docs`,
        filters: [
          { id: 'doc-mem-filter', label: 'Citizen', value: state.memberFilter, options: [{ value: '', label: 'All residents' }, ...D.members.map((m) => ({ value: m.contactId, label: m.name }))] },
          { id: 'doc-st-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All statuses' }, ...VERIFICATION_STATUSES] },
          { id: 'doc-exp-filter', label: 'Expiry', value: state.expiryFilter, options: [{ value: '', label: 'All expiry states' }, 'Expiring Soon', 'Expired'] }
        ]
      })}
      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  /* 6 & 7. ADMISSION CHECKLIST & READINESS */
  function renderChecklistTab() {
    const D = window.SCData;
    const UI = window.SCUI;
    const cid = state.checklistMember || D.members[0]?.contactId;
    const member = D.getMemberByContactId(cid);
    const evalRes = evaluateMemberChecklist(cid);

    const readinessColumns = [
      { label: 'Document', render: (r) => `<div class="font-medium">${UI.esc(r.document)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.category)}</div>` },
      {
        label: 'Required (Configurable Policy)',
        render: (r) => `
          <div class="flex items-center gap-1.5">
            ${UI.statusBadge(r.policy)}
            ${isAdmin() ? `
              <select aria-label="Policy for ${UI.esc(r.document)}" onchange="window.SCDocuments.updateChecklistPolicy('${UI.esc(r.key)}', this.value)"
                class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-1.5 py-0.5 text-[11px]">
                ${['Mandatory', 'Conditional', 'Optional'].map((p) => `<option value="${p}" ${r.policy === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            ` : ''}
            <span class="text-[11px] text-light-on-surface-variant">(${UI.esc(r.requiredLabel)})</span>
          </div>
        `
      },
      { label: 'Upload Status', render: (r) => UI.statusBadge(r.uploadStatus) },
      { label: 'Verification Status', render: (r) => r.matchedDoc ? UI.statusBadge(r.verifyStatus) : UI.statusBadge('Pending') },
      {
        label: 'Actions',
        render: (r) => r.matchedDoc
          ? `<button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(r.matchedDoc.id)}')" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary text-label-sm">Inspect / Verify</button>`
          : `<button type="button" onclick="window.SCDocuments.openUploadModal('${UI.esc(cid)}', '', '${UI.esc(r.category)}', '${UI.esc(r.docTypes[0])}')" class="px-2.5 py-1 rounded bg-light-primary text-white text-label-sm">Upload Now</button>`
      }
    ];

    return `
      <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <label for="doc-chk-member" class="font-label text-label-lg text-light-on-surface-variant">Inspect Resident Checklist:</label>
          <select id="doc-chk-member" onchange="window.SCDocuments.setChecklistMember(this.value)" class="rounded border border-light-outline-variant py-1.5 pl-3 pr-8 text-body-sm">
            ${D.members.map((m) => `<option value="${UI.esc(m.contactId)}" ${m.contactId === cid ? 'selected' : ''}>${UI.esc(m.name)} (${UI.esc(m.contactId)} · ${UI.esc(m.memberType)})</option>`).join('')}
          </select>
        </div>
        ${isAdmin() ? UI.btnPrimary({ label: evalRes.approval ? 'Update Admission Approval' : 'Approve Admission / Exception', icon: 'how_to_reg', onclick: `window.SCDocuments.openAdmissionApprovalModal('${UI.esc(cid)}')` }) : ''}
      </div>

      <!-- Admission Readiness Summary Card -->
      <div class="rounded-md border p-gutter-lg ${evalRes.ready ? 'border-emerald-300 bg-emerald-50/50' : 'border-amber-300 bg-amber-50/50'}">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div class="font-headline text-title-md">Admission Readiness — ${UI.esc(member?.name || cid)}</div>
            <div class="text-body-sm text-light-on-surface-variant">
              ${evalRes.ready
                ? 'All mandatory admission documents and signed agreements are verified.'
                : `Incomplete mandatory checks: ${evalRes.missingMandatory.length} mandatory missing, ${evalRes.rejectedItems.length} rejected. Optional/conditional gaps never auto-reject admission.`}
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${evalRes.ready ? UI.statusBadge('Verified').replace('Verified', 'Documentation Complete') : UI.statusBadge('Pending').replace('Pending', 'Documentation Pending')}
            ${evalRes.approval ? UI.statusBadge('Active').replace('Active', evalRes.approval.status) : ''}
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 text-body-sm">
          <div class="rounded bg-white border border-light-outline-variant p-2.5"><span class="text-[11px] text-light-on-surface-variant block">Mandatory Missing</span><strong class="text-light-error">${evalRes.missingMandatory.length}</strong></div>
          <div class="rounded bg-white border border-light-outline-variant p-2.5"><span class="text-[11px] text-light-on-surface-variant block">Pending Verification</span><strong class="text-light-warning">${evalRes.pendingVerify.length}</strong></div>
          <div class="rounded bg-white border border-light-outline-variant p-2.5"><span class="text-[11px] text-light-on-surface-variant block">Verified Checklist</span><strong class="text-light-success">${evalRes.verifiedCount} / ${evalRes.totalChecklist}</strong></div>
          <div class="rounded bg-white border border-light-outline-variant p-2.5"><span class="text-[11px] text-light-on-surface-variant block">Admission Agreement</span><strong>${UI.esc(evalRes.agreementStatus)}</strong></div>
          <div class="rounded bg-white border border-light-outline-variant p-2.5"><span class="text-[11px] text-light-on-surface-variant block">Medical Status</span><strong>${UI.esc(evalRes.medicalStatus)}</strong></div>
        </div>
        ${evalRes.approval?.exceptionNotes ? `<div class="mt-2.5 text-label-sm text-light-on-surface"><strong>Approval Note (${UI.esc(evalRes.approval.approvedBy)}):</strong> ${UI.esc(evalRes.approval.exceptionNotes)}</div>` : ''}
      </div>

      ${UI.dataTable({ showPagination: false, columns: readinessColumns, rows: evalRes.items })}
    `;
  }

  /* 2D. PHOTOGRAPHS GALLERY */
  function renderPhotosTab() {
    const D = window.SCData;
    const UI = window.SCUI;
    const photos = D.documents.filter((d) => d.category === 'Photographs' && (!state.memberFilter || d.contactId === state.memberFilter));
    return `
      <div class="flex justify-between items-center">
        <span class="text-body-sm text-light-on-surface-variant">Resident, primary emergency contact &amp; additional photographs with retained replacement history.</span>
        ${UI.btnPrimary({ label: 'Upload Photograph', icon: 'add_a_photo', onclick: "window.SCDocuments.openUploadModal('', '', 'Photographs')" })}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        ${photos.length ? photos.map((p) => {
          const m = D.getMemberByContactId(p.contactId);
          return `
            <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
              <div class="flex items-center gap-3">
                <div class="w-16 h-16 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center font-headline font-bold text-xl border border-light-outline-variant overflow-hidden">
                  ${p.previewUrl ? `<img src="${UI.esc(p.previewUrl)}" alt="${UI.esc(p.title)}" class="w-full h-full object-cover" />` : UI.esc(m?.initials || 'PH')}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="font-medium truncate">${UI.esc(p.title)}</div>
                  <div class="text-label-sm text-light-on-surface-variant">${UI.esc(p.photoSlot || p.docType)} · ${UI.esc(p.contactId)}</div>
                  <div class="mt-1">${UI.statusBadge(p.verificationStatus)}</div>
                </div>
              </div>
              <div class="flex items-center justify-between text-label-sm text-light-on-surface-variant border-t border-light-outline-variant pt-2">
                <span>Versions: ${(p.versions || []).length || 1} · ${UI.esc(p.uploadDate)}</span>
                <div class="flex gap-1.5">
                  <button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(p.id)}')" class="text-light-primary hover:underline">Preview</button>
                  <button type="button" onclick="window.SCDocuments.openUploadModal('', '${UI.esc(p.id)}')" class="text-light-on-surface hover:underline">Replace</button>
                </div>
              </div>
            </article>
          `;
        }).join('') : UI.emptyState({ title: 'No photographs uploaded yet' })}
      </div>
    `;
  }

  /* 2E. ADMISSION AGREEMENTS & INDEMNITY BOND */
  function renderAgreementsTab() {
    const D = window.SCData;
    const UI = window.SCUI;
    const rows = D.documents.filter((d) => d.category === 'Admission Agreement & Indemnity Bond' && (!state.memberFilter || d.contactId === state.memberFilter));
    const columns = [
      { label: 'Agreement & Version', render: (r) => `<div class="font-medium">${UI.esc(r.agreementName || r.title)}</div><div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.docType)} · Version ${UI.esc(r.agreementVersion || 'v1.0')}</div>` },
      { label: 'Resident', render: (r) => `${UI.esc(r.memberName)} (${UI.esc(r.contactId)})` },
      { label: 'Responsible Guardian', render: (r) => r.guardianName ? `${UI.esc(r.guardianName)}${r.guardianContactId ? ` (${UI.esc(r.guardianContactId)})` : ''}` : '—' },
      { label: 'Dates (Agr / Eff)', render: (r) => `<span class="tabular-nums text-[12px]">${UI.esc(r.agreementDate || r.uploadDate)} → ${UI.esc(r.effectiveDate || '—')}</span>` },
      { label: 'Signature Status', render: (r) => UI.statusBadge(r.signatureStatus || 'Pending Signature') },
      { label: 'Witness', render: (r) => UI.esc(r.witnessDetails || '—') },
      { label: 'Verification Status', render: (r) => UI.statusBadge(r.verificationStatus) },
      { label: 'Actions', render: (r) => `<button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(r.id)}')" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary text-label-sm">Review &amp; Sign</button>` }
    ];
    return `
      <div class="rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm">
        Uploaded Admission Agreements &amp; Indemnity Bonds maintain separate <strong>Signature Status</strong> and <strong>Verification Status</strong> (covering Fees, House Rules, Medical Consent, Emergency Procedures, and Severe Medical / Death Responsibility Declaration).
      </div>
      ${UI.dataTable({ showPagination: false, columns, rows })}
    `;
  }

  /* 9. SECURITY & AUDIT LOGS */
  function renderAuditLogsTab() {
    const D = window.SCData;
    const UI = window.SCUI;
    const logs = [];
    D.documents.forEach((d) => {
      (d.accessLogs || []).forEach((l) => {
        logs.push({ docId: d.id, title: d.title, contactId: d.contactId, ...l });
      });
    });
    logs.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
    return UI.dataTable({
      showPagination: true,
      rows: logs,
      emptyOptions: { title: 'No document access events recorded yet' },
      columns: [
        { label: 'Timestamp', render: (r) => `<span class="font-mono text-mono-sm tabular-nums">${UI.esc(r.timestamp)}</span>` },
        { label: 'Document', render: (r) => `<button type="button" onclick="window.SCDocuments.openDocDrawer('${UI.esc(r.docId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(r.docId)} — ${UI.esc(r.title)}</button>` },
        { label: 'Citizen ID', key: 'contactId' },
        { label: 'Actor & Role', render: (r) => `${UI.esc(r.actor)} <span class="text-label-sm text-light-on-surface-variant">(${UI.esc(r.role)})</span>` },
        { label: 'Action', key: 'action' }
      ]
    });
  }

  /* =========================================================
   * 3. UPLOAD / REPLACE DOCUMENT MODAL
   * ========================================================= */
  function openUploadModal(preContactId = '', replaceDocId = '', preCategory = '', preDocType = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const ex = replaceDocId ? D.documents.find((d) => d.id === replaceDocId) : null;
    const selCid = ex?.contactId || preContactId || D.members[0]?.contactId || '';
    const selCat = ex?.category || preCategory || CATEGORIES[0];
    const docTypes = DOC_TYPES_BY_CATEGORY[selCat] || DOC_TYPES_BY_CATEGORY['Other Documents'];
    const selType = ex?.docType || preDocType || docTypes[0];

    UI.openModal({
      title: ex ? `Replace Document (Retains History) — ${ex.id}` : 'Upload Resident Document',
      subtitle: 'Supports PDF, JPG, JPEG, PNG (max 5 MB). New uploads start as Uploaded and require separate staff verification.',
      size: 'xl',
      bodyHtml: `
        <form id="doc-upload-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.selectInput({ id: 'du-resident', label: 'Select Resident', value: selCid, options: D.members.map((m) => ({ value: m.contactId, label: `${m.name} (${m.contactId})` })), required: true })}
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Contact ID (Auto-populated)</label>
            <input id="du-cid" type="text" readonly value="${UI.esc(selCid)}" class="w-full rounded border border-light-outline-variant bg-light-surface-container px-3 py-2 font-mono text-body-sm" />
          </div>
          ${UI.selectInput({ id: 'du-cat', label: 'Document Category', value: selCat, options: CATEGORIES, required: true })}
          ${UI.selectInput({ id: 'du-type', label: 'Document Type', value: selType, options: docTypes, required: true })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'du-title', label: 'Document Name / Title', value: ex?.title || '', required: true, placeholder: 'e.g., Aadhaar Card Front & Back — Raghavendra Rao' })}</div>
          ${UI.formInput({ id: 'du-num', label: 'Document Number (Optional)', value: ex?.docNumber || '', placeholder: 'Masked ID / Certificate #' })}
          ${UI.selectInput({ id: 'du-access', label: 'Access Security Level', value: ex?.accessLevel || 'Restricted (Identity)', options: ['Standard', 'Care Team', 'Clinical Staff', 'Restricted (Identity)', 'Restricted (Doctor/Admin)'] })}
          ${UI.datePicker({ id: 'du-issue', label: 'Issue / Document Date', value: ex?.issueDate || ex?.documentDate || D.TODAY })}
          ${UI.datePicker({ id: 'du-expiry', label: 'Expiry Date (Optional)', value: ex?.expiryDate || '' })}

          <!-- Dynamic Category-Specific Fields -->
          <div id="du-cat-fields" class="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3 grid grid-cols-1 sm:grid-cols-2 gap-3"></div>

          <div class="sm:col-span-2">
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Upload File (PDF, JPG, JPEG, PNG · Max 5 MB) *</label>
            <input id="du-file" type="file" accept=".pdf,.jpg,.jpeg,.png" class="w-full rounded border border-light-outline-variant bg-white px-3 py-2 text-body-sm" />
            <div id="du-dup-warn" class="hidden mt-2 rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-label-sm text-amber-900"></div>
          </div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'du-remarks', label: 'Description / Remarks', value: ex?.medicalNotes || ex?.description || '', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: ex ? 'Upload New Version' : 'Save & Upload Document', icon: 'cloud_upload', onclick: `window.SCDocuments.saveUploadedDoc('${UI.esc(replaceDocId)}')` })}
      `
    });

    setTimeout(() => {
      syncUploadModalFields(ex);
      document.getElementById('du-resident')?.addEventListener('change', () => syncUploadModalFields(ex));
      document.getElementById('du-cat')?.addEventListener('change', () => {
        const cat = document.getElementById('du-cat').value;
        const tSel = document.getElementById('du-type');
        if (tSel) {
          tSel.innerHTML = (DOC_TYPES_BY_CATEGORY[cat] || ['Other']).map((t) => `<option value="${UI.esc(t)}">${UI.esc(t)}</option>`).join('');
        }
        syncUploadModalFields(ex);
      });
      document.getElementById('du-type')?.addEventListener('change', () => syncUploadModalFields(ex));
    }, 25);
  }

  function syncUploadModalFields(ex = null) {
    const D = window.SCData;
    const UI = window.SCUI;
    const cid = document.getElementById('du-resident')?.value;
    const cat = document.getElementById('du-cat')?.value;
    const docType = document.getElementById('du-type')?.value;
    const cidEl = document.getElementById('du-cid');
    if (cidEl) cidEl.value = cid;

    const contact = D.contacts.find((c) => c.contactId === cid);
    const fams = D.familyContacts.filter((f) => f.contactId === cid);
    const box = document.getElementById('du-cat-fields');
    if (box) {
      if (cat === 'Identity & Age Proof') {
        box.innerHTML = `
          <div class="sm:col-span-2 text-body-sm">Resident DOB in Contact Record: <strong>${UI.esc(contact?.dob || 'Not recorded')}</strong> (${contact?.age || '—'} yrs)</div>
          <label class="sm:col-span-2 inline-flex items-center gap-2 text-body-sm cursor-pointer">
            <input id="du-age-ok" type="checkbox" ${ex?.ageVerified ? 'checked' : ''} class="rounded border-light-outline text-light-primary" />
            <span>Age matches Date of Birth on resident record</span>
          </label>
          ${UI.formInput({ id: 'du-back-file', label: 'Back Side File Reference (Optional)', value: ex?.backFileName || '', placeholder: 'e.g., aadhaar_back.jpg' })}
        `;
      } else if (cat === 'Medical Records') {
        box.innerHTML = `
          ${UI.formInput({ id: 'du-doctor', label: 'Doctor / Hospital Name', value: ex?.doctor || 'Dr. Meera Deshmukh' })}
          <div class="flex items-end pb-1">
            <label class="inline-flex items-center gap-2 text-body-sm cursor-pointer">
              <input id="du-contagious" type="checkbox" ${ex?.contagiousDiseaseCleared !== false ? 'checked' : ''} class="rounded border-light-outline text-light-primary" />
              <span>Confirmed free from contagious diseases (Fitness Cert)</span>
            </label>
          </div>
        `;
      } else if (cat === 'Emergency Contact & Guardian Documents') {
        box.innerHTML = `
          <div class="sm:col-span-2">
            ${UI.selectInput({
              id: 'du-guardian',
              label: 'Associated Guardian / Family Contact',
              value: ex?.guardianName || fams[0]?.contactName || '',
              options: fams.length ? fams.map((f) => ({ value: f.contactName, label: `${f.contactName} (${f.relationship} · ${f.mobile})` })) : [{ value: '', label: 'No family contact linked yet' }]
            })}
          </div>
        `;
      } else if (cat === 'Admission Agreement & Indemnity Bond') {
        box.innerHTML = `
          ${UI.formInput({ id: 'du-agr-ver', label: 'Agreement Version', value: ex?.agreementVersion || 'v2.4' })}
          ${UI.selectInput({ id: 'du-sig-st', label: 'Signature Status (Separate from Verification)', value: ex?.signatureStatus || 'Pending Signature', options: ['Pending Signature', 'Signed'] })}
          ${UI.formInput({ id: 'du-witness', label: 'Witness Details', value: ex?.witnessDetails || '' })}
          ${UI.datePicker({ id: 'du-eff', label: 'Effective Date', value: ex?.effectiveDate || D.TODAY })}
          <div class="sm:col-span-2 text-[11px] text-light-on-surface-variant">Agreement covers: Monthly Fees, Payment Terms, House Rules, Medical Consent, Emergency Procedures, and Severe Medical / Death Responsibility Declaration.</div>
        `;
      } else if (cat === 'Photographs') {
        box.innerHTML = UI.selectInput({ id: 'du-photo-slot', label: 'Photograph Slot', value: ex?.photoSlot || 'Resident', options: ['Resident', 'Emergency Contact', 'Additional'] });
      } else {
        box.innerHTML = `<div class="sm:col-span-2 text-label-sm text-light-on-surface-variant">Document will be linked directly to Contact ID ${UI.esc(cid)}.</div>`;
      }
    }

    const dupWarn = document.getElementById('du-dup-warn');
    if (dupWarn && !ex) {
      const dup = D.documents.find((d) => d.contactId === cid && d.category === cat && d.docType === docType);
      if (dup) {
        dupWarn.classList.remove('hidden');
        dupWarn.innerHTML = `Duplicate check: <strong>${UI.esc(dup.id)} (${UI.esc(dup.title)})</strong> already exists for this resident. Uploading will retain historical versions if you replace it.`;
      } else {
        dupWarn.classList.add('hidden');
      }
    }
  }

  function saveUploadedDoc(replaceDocId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('doc-upload-form');
    if (!form.reportValidity()) return;

    const fileInput = document.getElementById('du-file');
    const file = fileInput?.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
        return UI.toast('Unsupported file type. Allowed formats: PDF, JPG, JPEG, PNG.', 'error');
      }
      if (file.size > 5 * 1024 * 1024) {
        return UI.toast('File exceeds 5 MB maximum limit.', 'error');
      }
    }

    const contactId = document.getElementById('du-resident').value;
    const m = D.getMemberByContactId(contactId);
    const category = document.getElementById('du-cat').value;
    const docType = document.getElementById('du-type').value;
    const title = document.getElementById('du-title').value.trim();
    const fileName = file ? file.name : `${docType.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`;
    const fileFormat = file ? file.name.split('.').pop().toUpperCase() : 'PDF';
    const fileSize = file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : '480 KB';
    const previewUrl = file && ['JPG', 'JPEG', 'PNG'].includes(fileFormat) ? URL.createObjectURL(file) : '';

    const famMatch = D.familyContacts.find((f) => f.contactId === contactId && f.contactName === document.getElementById('du-guardian')?.value);
    const guardianContact = famMatch ? D.contacts.find((c) => c.name === famMatch.contactName) : null;

    const extra = {
      docNumber: document.getElementById('du-num')?.value.trim() || '',
      issueDate: document.getElementById('du-issue')?.value || D.TODAY,
      expiryDate: document.getElementById('du-expiry')?.value || '',
      accessLevel: document.getElementById('du-access').value,
      medicalNotes: document.getElementById('du-remarks').value.trim(),
      doctor: document.getElementById('du-doctor')?.value.trim() || '',
      contagiousDiseaseCleared: document.getElementById('du-contagious')?.checked ?? true,
      ageVerified: document.getElementById('du-age-ok')?.checked ?? false,
      backFileName: document.getElementById('du-back-file')?.value.trim() || '',
      guardianName: famMatch?.contactName || '',
      guardianContactId: guardianContact?.contactId || '',
      relationship: famMatch?.relationship || '',
      agreementVersion: document.getElementById('du-agr-ver')?.value.trim() || '',
      signatureStatus: document.getElementById('du-sig-st')?.value || '',
      witnessDetails: document.getElementById('du-witness')?.value.trim() || '',
      effectiveDate: document.getElementById('du-eff')?.value || '',
      photoSlot: document.getElementById('du-photo-slot')?.value || ''
    };

    if (replaceDocId) {
      const ex = D.documents.find((d) => d.id === replaceDocId);
      if (!ex) return;
      ex.versions = ex.versions || [];
      ex.versions.unshift({
        version: `v${ex.versions.length + 1}.0`,
        fileName,
        date: D.TODAY,
        uploadedBy: D.currentUser.fullName
      });
      Object.assign(ex, extra, {
        category, docType, title, fileName, fileFormat, fileSize,
        previewUrl: previewUrl || ex.previewUrl || '',
        uploadDate: D.TODAY,
        uploadedBy: D.currentUser.fullName,
        verificationStatus: 'Uploaded', // Reset verification upon replacement
        reviewedBy: '',
        reviewedDate: '',
        rejectionReason: ''
      });
      logDocAccess(ex, `Uploaded Replacement ${ex.versions[0].version} (${fileName})`);
      UI.toast(`Replaced ${ex.id} with new version (history preserved; pending verification)`);
    } else {
      const newDoc = {
        id: 'DOC-' + (401 + D.documents.length),
        contactId,
        memberName: m ? m.name : contactId,
        category,
        docType,
        title,
        uploadDate: D.TODAY,
        uploadedBy: D.currentUser.fullName,
        verificationStatus: 'Uploaded',
        reviewedBy: '',
        reviewedDate: '',
        rejectionReason: '',
        fileName,
        fileFormat,
        fileSize,
        previewUrl,
        ...extra,
        versions: [{ version: 'v1.0', fileName, date: D.TODAY, uploadedBy: D.currentUser.fullName }],
        accessLogs: []
      };
      logDocAccess(newDoc, `Uploaded ${fileName}`);
      D.documents.unshift(newDoc);
      UI.toast(`Uploaded ${newDoc.id} (Status: Uploaded — pending verification)`);
    }

    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * 4 & 9. REVIEW, PREVIEW, VERIFICATION & AUDIT DRAWER
   * ========================================================= */
  function openDocDrawer(docId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const d = D.documents.find((x) => x.id === docId);
    if (!d) return;
    if (!canAccessDoc(d)) {
      logDocAccess(d, `Blocked unauthorized access attempt (${state.role})`);
      return UI.toast('Access Denied: Switch to Clinical or Admin role to inspect restricted records.', 'error');
    }

    logDocAccess(d, 'Viewed Document');

    UI.openDrawer({
      title: `${d.id} — ${d.title}`,
      subtitle: `${d.category} · ${d.docType} · Resident: ${d.memberName} (${d.contactId})`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Verification</span>${UI.statusBadge(d.verificationStatus)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">File</span><strong>${UI.esc(d.fileName)}</strong> (${UI.esc(d.fileSize)})</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Uploaded</span>${UI.esc(d.uploadDate)} by ${UI.esc(d.uploadedBy)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Access Level</span><strong>${UI.esc(d.accessLevel)}</strong></div>
          </div>

          ${d.rejectionReason ? `<div class="rounded border border-red-200 bg-red-50 p-3 text-light-error"><strong>Rejection Reason:</strong> ${UI.esc(d.rejectionReason)}</div>` : ''}

          <!-- Secure Internal Document Preview (No public URL exposure) -->
          <div class="rounded border border-light-outline-variant p-4 bg-light-surface-container-low/50 flex flex-col items-center text-center gap-2">
            ${d.previewUrl
              ? `<img src="${UI.esc(d.previewUrl)}" alt="${UI.esc(d.title)}" class="max-h-56 rounded border border-light-outline-variant" />`
              : `<span class="material-symbols-outlined text-[42px] text-light-primary">description</span>`}
            <div class="font-medium">${UI.esc(d.fileName)} (Secure Internal Viewer)</div>
            <div class="text-label-sm text-light-on-surface-variant">
              ${d.docNumber ? `Doc #: ${UI.esc(d.docNumber)} · ` : ''}
              ${d.doctor ? `Doctor/Lab: ${UI.esc(d.doctor)} · ` : ''}
              ${d.guardianName ? `Guardian: ${UI.esc(d.guardianName)} (${UI.esc(d.guardianContactId || '')}) · ` : ''}
              ${d.signatureStatus ? `Signature: ${UI.esc(d.signatureStatus)}` : ''}
            </div>
            ${d.medicalNotes ? `<div class="text-body-sm text-light-on-surface mt-1">${UI.esc(d.medicalNotes)}</div>` : ''}
            <div class="flex gap-2 mt-2">
              ${isAdmin() || state.role === 'Doctor / Clinical Staff'
                ? UI.btnSecondary({ label: 'Secure Download', icon: 'download', onclick: `window.SCDocuments.downloadDoc('${UI.esc(d.id)}')` })
                : `<span class="text-label-sm text-light-on-surface-variant">Downloads restricted for Front Desk role</span>`}
              ${UI.btnSecondary({ label: 'Replace File', icon: 'upload_file', onclick: `window.SCUI.closeDrawer(); window.SCDocuments.openUploadModal('', '${UI.esc(d.id)}')` })}
              ${isAdmin() ? `<button type="button" onclick="window.SCDocuments.deleteDoc('${UI.esc(d.id)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-sm hover:bg-red-50">Delete</button>` : ''}
            </div>
          </div>

          <!-- Verification Workflow Controls -->
          ${isAdmin() || (state.role === 'Doctor / Clinical Staff' && d.category === 'Medical Records') ? `
            <div class="rounded border border-light-outline-variant p-3">
              <div class="font-title text-title-md mb-2">Verification &amp; Review Workflow</div>
              <form id="doc-verify-form" class="flex flex-col gap-2">
                <div class="flex flex-wrap gap-2">
                  <button type="button" onclick="window.SCDocuments.verifyDoc('${UI.esc(d.id)}', 'Under Review')" class="px-3 py-1.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-label-sm font-medium">Mark Under Review</button>
                  <button type="button" onclick="window.SCDocuments.verifyDoc('${UI.esc(d.id)}', 'Verified')" class="px-3 py-1.5 rounded bg-emerald-600 text-white text-label-sm font-semibold">Mark Verified</button>
                  <button type="button" onclick="window.SCDocuments.verifyDoc('${UI.esc(d.id)}', 'Rejected')" class="px-3 py-1.5 rounded bg-light-error text-white text-label-sm font-semibold">Reject / Resubmit</button>
                  ${d.category === 'Admission Agreement & Indemnity Bond' ? `
                    <button type="button" onclick="window.SCDocuments.toggleAgreementSignature('${UI.esc(d.id)}')" class="px-3 py-1.5 rounded border border-light-primary text-light-primary text-label-sm font-medium">
                      Mark ${d.signatureStatus === 'Signed' ? 'Pending Signature' : 'Signed'}
                    </button>
                  ` : ''}
                </div>
                ${UI.formInput({ id: 'dv-reason', label: 'Rejection / Review Reason (Required if Rejecting)', value: d.rejectionReason || '', placeholder: 'Specify clarity, mismatch, or missing signature note...' })}
              </form>
            </div>
          ` : ''}

          <div>
            <h4 class="font-title text-title-md mb-2">Version History (${(d.versions || []).length})</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
              ${(d.versions || []).map((v) => `
                <div class="p-2.5 flex justify-between">
                  <span><strong>${UI.esc(v.version)}</strong> — ${UI.esc(v.fileName)}</span>
                  <span class="text-label-sm text-light-on-surface-variant">${UI.esc(v.date)} by ${UI.esc(v.uploadedBy)}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 class="font-title text-title-md mb-2">Document Access &amp; Audit Trail (${(d.accessLogs || []).length})</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant max-h-48 overflow-y-auto">
              ${(d.accessLogs || []).map((a) => `
                <div class="p-2 flex justify-between gap-2 text-[12px]">
                  <span><strong>${UI.esc(a.action)}</strong> · ${UI.esc(a.actor)} (${UI.esc(a.role)})</span>
                  <span class="font-mono text-light-on-surface-variant shrink-0">${UI.esc(a.timestamp)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: UI.btnPrimary({ label: 'Done', onclick: 'window.SCUI.closeDrawer(); window.SCApp.refresh();' })
    });
  }

  function verifyDoc(docId, newStatus) {
    const D = window.SCData;
    const UI = window.SCUI;
    const d = D.documents.find((x) => x.id === docId);
    if (!d) return;
    const reason = document.getElementById('dv-reason')?.value.trim() || '';
    if (newStatus === 'Rejected' && !reason) {
      return UI.toast('Please enter a Rejection Reason before rejecting.', 'error');
    }
    d.verificationStatus = newStatus;
    d.reviewedBy = D.currentUser.fullName;
    d.reviewedDate = D.TODAY;
    d.rejectionReason = newStatus === 'Rejected' ? reason : '';
    logDocAccess(d, `Marked ${newStatus}${reason ? `: ${reason}` : ''}`);
    UI.toast(`${d.id} marked ${newStatus}`);
    openDocDrawer(docId);
  }

  function toggleAgreementSignature(docId) {
    const d = window.SCData.documents.find((x) => x.id === docId);
    if (!d) return;
    d.signatureStatus = d.signatureStatus === 'Signed' ? 'Pending Signature' : 'Signed';
    logDocAccess(d, `Signature status set to ${d.signatureStatus}`);
    window.SCUI.toast(`Signature status: ${d.signatureStatus}`);
    openDocDrawer(docId);
  }

  function downloadDoc(docId) {
    const d = window.SCData.documents.find((x) => x.id === docId);
    if (!d) return;
    logDocAccess(d, `Downloaded ${d.fileName}`);
    window.SCUI.toast(`Secure download logged & prepared for ${d.fileName}`);
  }

  function deleteDoc(docId) {
    const D = window.SCData;
    const UI = window.SCUI;
    if (!isAdmin()) return UI.toast('Only Owner / Admin can delete documents.', 'error');
    const doc = D.documents.find((x) => x.id === docId);
    if (!doc) return;
    window.SCDeletions.confirmDeleteWithReason({
      entityType: 'Document',
      entityLabel: 'document',
      recordName: doc.title,
      subInfo: `${doc.id} · ${doc.memberName}`,
      recordId: doc.id,
      onDelete: () => {
        const idx = D.documents.findIndex((x) => x.id === docId);
        if (idx === -1) return false;
        D.documents.splice(idx, 1);
      }
    });
  }

  function updateChecklistPolicy(key, policy) {
    const item = window.SCData.documentChecklistPolicy.find((p) => p.key === key);
    if (!item) return;
    item.policy = policy;
    item.requiredLabel = policy === 'Mandatory' ? 'Yes' : policy === 'Optional' ? 'Optional' : 'As required by admission policy';
    window.SCUI.toast(`Updated policy: ${item.document} → ${policy}`);
    window.SCApp.refresh();
  }

  function openAdmissionApprovalModal(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.getMemberByContactId(contactId);
    const cur = D.admissionApprovals[contactId] || {};
    UI.openModal({
      title: `Admission Decision & Exception — ${m?.name || contactId}`,
      subtitle: 'Documented admission approval stays separate from raw upload completion.',
      bodyHtml: `
        <form id="adm-app-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'aa-status', label: 'Admission Approval Status', value: cur.status || 'Approved', options: ['Approved', 'Approved with Exception', 'Pending Documentation'] })}
          ${UI.textArea({ id: 'aa-notes', label: 'Exception / Policy Remarks', value: cur.exceptionNotes || '', required: true, rows: 3, placeholder: 'Document reason if approving while conditional/optional items remain pending...' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Admission Decision', icon: 'how_to_reg', onclick: `window.SCDocuments.saveAdmissionApproval('${UI.esc(contactId)}')` })}
      `
    });
  }

  function saveAdmissionApproval(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('adm-app-form');
    if (!form.reportValidity()) return;
    D.admissionApprovals[contactId] = {
      status: document.getElementById('aa-status').value,
      exceptionNotes: document.getElementById('aa-notes').value.trim(),
      approvedBy: D.currentUser.fullName,
      approvedAt: D.TODAY
    };
    UI.closeModal();
    UI.toast('Updated admission approval record');
    window.SCApp.refresh();
  }

  /* Reusable Helper for Member Profile Documents Tab */
  function renderMemberDocumentsTab(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const docs = D.documents.filter((d) => d.contactId === contactId);
    const evalRes = evaluateMemberChecklist(contactId);
    return `
      <div class="flex flex-col gap-3">
        <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
          <div>
            <strong>Admission Readiness:</strong> ${evalRes.verifiedCount}/${evalRes.totalChecklist} verified · Agreement: <strong>${UI.esc(evalRes.agreementStatus)}</strong>
          </div>
          <div class="flex gap-2">
            <button type="button" onclick="window.SCUI.closeDrawer(); window.SCDocuments.openChecklistFor('${UI.esc(contactId)}')" class="px-2.5 py-1 rounded border border-light-outline-variant bg-white text-label-sm">Open Checklist</button>
            <button type="button" onclick="window.SCUI.closeDrawer(); window.SCDocuments.openUploadModal('${UI.esc(contactId)}')" class="px-2.5 py-1 rounded bg-light-primary text-white text-label-sm">+ Upload Document</button>
          </div>
        </div>
        ${UI.dataTable({
          showPagination: false,
          rows: docs,
          emptyOptions: { title: 'No documents uploaded for this resident yet' },
          columns: [
            { label: 'Document Name', render: (r) => `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCDocuments.openDocDrawer('${UI.esc(r.id)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.title)}</button>` },
            { label: 'Category', key: 'category' },
            { label: 'Uploaded', key: 'uploadDate' },
            { label: 'Status', render: (r) => UI.statusBadge(r.verificationStatus) }
          ]
        })}
      </div>
    `;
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
    bind('doc-search-input', 'search', true);
    bind('doc-mem-filter', 'memberFilter');
    bind('doc-st-filter', 'statusFilter');
    bind('doc-exp-filter', 'expiryFilter');
  }

  return {
    render,
    bindEvents,
    setMainTab: (t) => { state.mainTab = t; window.SCApp.refresh(); },
    setRole: (r) => { state.role = r; window.SCApp.refresh(); },
    setCatFilter: (c) => { state.catFilter = c; window.SCApp.refresh(); },
    setChecklistMember: (cid) => { state.checklistMember = cid; window.SCApp.refresh(); },
    openChecklistFor: (cid) => { state.checklistMember = cid; state.mainTab = 'Admission Checklist'; window.location.hash = '#documents'; window.SCApp.refresh(); },
    openUploadModal,
    saveUploadedDoc,
    openDocDrawer,
    verifyDoc,
    toggleAgreementSignature,
    downloadDoc,
    deleteDoc,
    updateChecklistPolicy,
    openAdmissionApprovalModal,
    saveAdmissionApproval,
    renderMemberDocumentsTab,
    evaluateMemberChecklist
  };
})();
