/**
 * SALES SECTION — Modules 1–4:
 * 1. Leads (Reuses & extends Ping Leads for Senior Care + Contact deduplication on Convert)
 * 2. Membership Plans (Cards & Table, all 6 membership types)
 * 3. Memberships (Subscriptions, Renew/Upgrade/Downgrade/Suspend/Cancel)
 * 4. Billing & Payments (Invoices, Charges, Deposits, Advances, Receipts, Reminders)
 */
window.SCSales = (function () {
  const state = {
    leadSearch: '',
    leadStatus: '',
    leadSource: '',
    leadView: 'board', // board | list
    leadChannelTab: 'Sales',
    draggedLeadId: '',
    planSearch: '',
    planType: '',
    planView: 'cards',
    memSearch: '',
    memTab: 'All',
    billSearch: '',
    billCategory: '',
    billStatus: ''
  };

  /* =========================================================
   * MODULE 1: LEADS (Matches Ping Sales & Marketing Drag-and-Drop Boards)
   * ========================================================= */
  function renderLeads() {
    const D = window.SCData;
    const UI = window.SCUI;

    const isMarketing = state.leadChannelTab === 'Marketing';
    const stages = isMarketing
      ? [
          { id: 'Stage 1', label: 'Stage 1', dot: 'bg-sky-500' },
          { id: 'Stage 2', label: 'Stage 2', dot: 'bg-violet-500' },
          { id: 'Stage 3', label: 'Stage 3', dot: 'bg-indigo-500' },
          { id: 'Stage 4', label: 'Stage 4', dot: 'bg-amber-500' },
          { id: 'Stage 5', label: 'Stage 5', dot: 'bg-emerald-500' },
          { id: 'Stage 6', label: 'Stage 6', dot: 'bg-slate-400' }
        ]
      : [
          { id: 'New', label: 'New', dot: 'bg-sky-500' },
          { id: 'Contacted', label: 'Contacted', dot: 'bg-indigo-500' },
          { id: 'Follow-up', label: 'Follow-up', dot: 'bg-amber-500' },
          { id: 'Qualified', label: 'Qualified', dot: 'bg-light-primary' },
          { id: 'Converted', label: 'Converted', dot: 'bg-emerald-500' },
          { id: 'Lost', label: 'Lost', dot: 'bg-red-500' }
        ];

    const getStageValue = (l) => (isMarketing ? (l.marketingStage || 'Stage 1') : l.leadStatus);

    const pipelineLeads = D.leads.filter((l) => (l.pipeline || 'Sales') === state.leadChannelTab);

    const filtered = pipelineLeads.filter((l) => {
      const q = state.leadSearch.trim().toLowerCase();
      const matchQ = !q || `${l.leadId} ${l.name} ${l.mobile} ${l.email} ${l.interestedPlan}`.toLowerCase().includes(q);
      const stVal = getStageValue(l);
      const matchStatus = !state.leadStatus || stVal === state.leadStatus || (!isMarketing && state.leadStatus === 'Qualified' && stVal === 'Interested');
      const matchSource = !state.leadSource || l.leadSource === state.leadSource;
      return matchQ && matchStatus && matchSource;
    });

    const columns = [
      { label: 'Lead ID', render: (r) => `<span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(r.leadId)}</span>` },
      { label: 'Name', render: (r) => `<div class="font-medium text-light-on-surface">${UI.esc(r.name)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.enquiryType)} · Age ${UI.esc(r.age)}</div>` },
      { label: 'Mobile Number', render: (r) => `<span class="tabular-nums">${UI.esc(r.mobile)}</span>` },
      { label: 'Email', key: 'email' },
      { label: 'Enquiry Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.enquiryDate)}</span>` },
      { label: 'Interested Membership Plan', key: 'interestedPlan' },
      { label: 'Lead Source', key: 'leadSource' },
      { label: 'Assigned Staff', key: 'assignedStaff' },
      { label: isMarketing ? 'Marketing Stage' : 'Lead Status', render: (r) => UI.statusBadge(getStageValue(r)) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCSales.openLeadModal('${UI.esc(r.leadId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
            ${r.leadStatus !== 'Converted' ? `
              <button type="button" onclick="window.SCSales.openConvertLeadModal('${UI.esc(r.leadId)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm hover:opacity-90">Convert</button>
            ` : `<span class="font-mono text-mono-sm text-light-success">${UI.esc(r.existingContactId)}</span>`}
          </div>
        `
      }
    ];

    const viewSwitch = `
      <div class="inline-flex items-center rounded bg-light-surface-container-lowest border border-light-outline-variant p-0.5">
        <button type="button" onclick="window.SCSales.setLeadView('board')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-label-sm ${state.leadView === 'board' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface'}">
          <span class="material-symbols-outlined text-[15px]">view_kanban</span>Board
        </button>
        <button type="button" onclick="window.SCSales.setLeadView('list')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-label-sm ${state.leadView === 'list' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface'}">
          <span class="material-symbols-outlined text-[15px]">format_list_bulleted</span>List
        </button>
      </div>
    `;

    const boardHtml = `
      <div class="flex gap-gutter-md overflow-x-auto pb-2 custom-scrollbar items-stretch">
        ${stages.filter((st) => !state.leadStatus || state.leadStatus === st.id).map((st) => {
          const cards = filtered.filter((l) => {
            const val = getStageValue(l);
            return val === st.id || (!isMarketing && st.id === 'Qualified' && val === 'Interested');
          });
          return `
            <div data-stage-id="${UI.esc(st.id)}"
              ondragover="window.SCSales.onLeadDragOver(event)"
              ondragleave="window.SCSales.onLeadDragLeave(event)"
              ondrop="window.SCSales.onLeadDrop(event, '${UI.esc(st.id)}')"
              class="lead-drop-col min-w-[235px] min-h-[520px] flex-1 rounded-md bg-light-surface-container p-2.5 flex flex-col gap-2.5 border border-light-outline-variant/70 transition-all duration-150">
              <div class="flex items-center justify-between px-1 pt-0.5 shrink-0">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full ${st.dot}"></span>
                  <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${UI.esc(st.label)}</span>
                </div>
                <span class="rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-2 py-0.5 font-label text-[11px] text-light-on-surface-variant tabular-nums">${cards.length}</span>
              </div>
              <div class="flex-1 flex flex-col gap-2">
                ${cards.length ? cards.map((l) => {
                  const plan = D.plans.find((p) => p.planName === l.interestedPlan);
                  const price = plan ? D.formatCurrency(plan.price) : '₹12,500';
                  const staffInitials = l.assignedStaff.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
                  return `
                    <article draggable="true"
                      ondragstart="window.SCSales.onLeadDragStart(event, '${UI.esc(l.leadId)}')"
                      ondragend="window.SCSales.onLeadDragEnd(event)"
                      class="cursor-grab active:cursor-grabbing rounded bg-light-surface-container-lowest border border-light-outline-variant p-3 flex flex-col gap-1.5 hover:border-light-primary/50 hover:shadow-sm transition-all">
                      <div class="flex items-start justify-between gap-2">
                        <button type="button" onclick="window.SCSales.openLeadModal('${UI.esc(l.leadId)}')" class="font-body text-body-md font-semibold text-light-on-surface hover:text-light-primary text-left leading-snug">${UI.esc(l.name)}</button>
                        <span class="material-symbols-outlined text-[15px] text-light-outline shrink-0" title="Drag to move stage">drag_indicator</span>
                      </div>
                      <div class="font-body text-body-sm text-light-on-surface-variant truncate">${UI.esc(l.interestedPlan)}</div>
                      ${l.email ? `<div class="font-body text-label-sm text-light-on-surface-variant truncate">${UI.esc(l.email)}</div>` : ''}
                      <div class="font-body text-label-sm text-light-on-surface-variant tabular-nums">${UI.esc(l.mobile)}</div>
                      <div class="flex items-center justify-between gap-2 pt-1.5 mt-0.5 border-t border-light-outline-variant/60">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="inline-flex items-center rounded bg-light-success-container text-light-on-success-container px-1.5 py-0.5 font-label text-[11px] font-medium tabular-nums">${price}</span>
                          <span class="inline-flex items-center rounded bg-light-surface-container text-light-on-secondary-container px-1.5 py-0.5 font-label text-[11px]">${UI.esc(l.leadSource)}</span>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          ${l.leadStatus !== 'Converted' ? `
                            <button type="button" onclick="window.SCSales.openConvertLeadModal('${UI.esc(l.leadId)}')" title="Convert to Member"
                              class="rounded bg-light-primary-container text-light-primary px-1.5 py-0.5 font-label text-[11px] font-medium hover:opacity-90">Convert</button>
                          ` : ''}
                          <span title="${UI.esc(l.assignedStaff)}" class="w-6 h-6 rounded-full bg-light-primary text-light-on-primary font-label text-[10px] font-bold flex items-center justify-center">${UI.esc(staffInitials)}</span>
                        </div>
                      </div>
                    </article>
                  `;
                }).join('') : `
                  <div class="flex-1 flex items-center justify-center text-center font-body text-label-sm text-light-outline">
                    No leads
                  </div>
                `}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const visiblePills = stages.filter((st) => {
      if (!isMarketing) return true;
      return pipelineLeads.some((l) => getStageValue(l) === st.id);
    });

    return `
      ${UI.pageHeader({
        title: 'Leads',
        description: 'Track and manage your Senior Care sales & marketing pipeline · Drag cards between columns to move stages',
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Settings', icon: 'settings', onclick: "window.SCUI.toast('Pipeline stages configured', 'info')" })}
          ${UI.btnSecondary({ label: 'Import', icon: 'upload', onclick: "window.SCUI.toast('CSV Lead import ready for backend hookup', 'info')" })}
          ${UI.btnSecondary({ label: 'History', icon: 'history', onclick: "window.SCUI.toast('Showing pipeline activity history', 'info')" })}
          ${UI.btnPrimary({ label: 'New lead', icon: 'add', onclick: "window.SCSales.openLeadModal()" })}
          ${viewSwitch}
        `
      })}

      <!-- Sales / Marketing Pill Tabs matching Parent Screenshots -->
      <div class="flex items-center gap-2">
        ${['Sales', 'Marketing'].map((tab) => {
          const active = state.leadChannelTab === tab;
          return `
            <button type="button" onclick="window.SCSales.setLeadChannelTab('${tab}')"
              class="px-3 py-1.5 rounded font-label text-label-lg transition-colors ${active ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">${tab}</button>
          `;
        }).join('')}
      </div>

      <!-- Stage Filter Pills matching Ping Leads Screenshot -->
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="window.SCSales.setLeadStatusFilter('')"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${!state.leadStatus ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
          <span class="tabular-nums font-bold">${pipelineLeads.length}</span> All leads
        </button>
        ${visiblePills.map((st) => {
          const cnt = pipelineLeads.filter((l) => {
            const val = getStageValue(l);
            return val === st.id || (!isMarketing && st.id === 'Qualified' && val === 'Interested');
          }).length;
          const active = state.leadStatus === st.id;
          return `
            <button type="button" onclick="window.SCSales.setLeadStatusFilter('${st.id}')"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${active ? 'border-light-primary bg-light-primary-container text-light-primary font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
              <span class="w-2 h-2 rounded-full ${st.dot}"></span>
              <span class="tabular-nums font-semibold text-light-on-surface">${cnt}</span>
              <span>${UI.esc(st.label)}</span>
            </button>
          `;
        }).join('')}
      </div>

      ${state.leadView === 'list' ? UI.searchFilterBar({
        id: 'leads-filter-bar',
        searchId: 'leads-search-input',
        placeholder: 'Search lead ID, name, mobile, email or plan...',
        searchValue: state.leadSearch,
        rightLabel: `${filtered.length} records`,
        filters: [
          {
            id: 'leads-status-filter',
            label: 'Lead Status',
            value: state.leadStatus,
            options: [{ value: '', label: 'All stages' }, ...stages.map((s) => s.id)]
          },
          {
            id: 'leads-source-filter',
            label: 'Lead Source',
            value: state.leadSource,
            options: [{ value: '', label: 'All sources' }, 'Website', 'Walk-in', 'Phone Call', 'Referral', 'Social Media', 'Campaign', 'Other']
          }
        ]
      }) : ''}

      ${state.leadView === 'board'
        ? boardHtml
        : UI.dataTable({ columns, rows: filtered, emptyOptions: { icon: 'person_search', title: 'No leads match your filters', actionHtml: UI.btnPrimary({ label: 'New lead', icon: 'add', onclick: "window.SCSales.openLeadModal()" }) } })}
    `;
  }

  function setLeadView(v) { state.leadView = v; window.SCApp.refresh(); }
  function setLeadChannelTab(t) { state.leadChannelTab = t; state.leadStatus = ''; window.SCApp.refresh(); }
  function setLeadStatusFilter(st) { state.leadStatus = st; window.SCApp.refresh(); }

  /* Drag-and-Drop Handlers for Kanban Board */
  function onLeadDragStart(event, leadId) {
    state.draggedLeadId = leadId;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', leadId);
    }
    event.currentTarget.classList.add('opacity-50');
  }

  function onLeadDragEnd(event) {
    event.currentTarget.classList.remove('opacity-50');
    document.querySelectorAll('.lead-drop-col').forEach((col) => {
      col.classList.remove('ring-2', 'ring-light-primary', 'bg-light-primary-container/30');
    });
  }

  function onLeadDragOver(event) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    const col = event.currentTarget;
    col.classList.add('ring-2', 'ring-light-primary', 'bg-light-primary-container/30');
  }

  function onLeadDragLeave(event) {
    const col = event.currentTarget;
    if (!col.contains(event.relatedTarget)) {
      col.classList.remove('ring-2', 'ring-light-primary', 'bg-light-primary-container/30');
    }
  }

  function onLeadDrop(event, targetStage) {
    event.preventDefault();
    const col = event.currentTarget;
    col.classList.remove('ring-2', 'ring-light-primary', 'bg-light-primary-container/30');

    const leadId = (event.dataTransfer && event.dataTransfer.getData('text/plain')) || state.draggedLeadId;
    state.draggedLeadId = '';
    if (!leadId) return;

    const lead = window.SCData.leads.find((l) => l.leadId === leadId);
    if (!lead) return;

    if (state.leadChannelTab === 'Marketing') {
      if (lead.marketingStage === targetStage) return;
      lead.marketingStage = targetStage;
    } else {
      if (lead.leadStatus === targetStage) return;
      lead.leadStatus = targetStage;
    }

    window.SCUI.toast(`Moved ${lead.name} to ${targetStage}`);
    window.SCApp.refresh();
  }

  function bindLeadsEvents() {
    const s = document.getElementById('leads-search-input');
    const st = document.getElementById('leads-status-filter');
    const src = document.getElementById('leads-source-filter');
    if (s) s.addEventListener('input', (e) => { state.leadSearch = e.target.value; window.SCApp.refresh({ focusId: 'leads-search-input' }); });
    if (st) st.addEventListener('change', (e) => { state.leadStatus = e.target.value; window.SCApp.refresh(); });
    if (src) src.addEventListener('change', (e) => { state.leadSource = e.target.value; window.SCApp.refresh(); });
  }

  function openLeadModal(leadId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = leadId ? D.leads.find((l) => l.leadId === leadId) : null;
    const planOpts = D.plans.map((p) => p.planName);
    const staffOpts = D.staff.map((s) => s.name);

    UI.openModal({
      title: existing ? `Edit Lead — ${existing.leadId}` : 'Add Senior Care Lead',
      subtitle: 'Reuses the Ping Leads pipeline extended for Senior Care enquiries.',
      bodyHtml: `
        <form id="lead-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.formInput({ id: 'lf-name', label: 'Name', value: existing?.name || '', required: true, placeholder: 'Full name of senior citizen / enquirer' })}
          ${UI.formInput({ id: 'lf-mobile', label: 'Mobile Number', value: existing?.mobile || '', required: true, placeholder: '+91 98xxx xxxxx' })}
          ${UI.formInput({ id: 'lf-email', label: 'Email', type: 'email', value: existing?.email || '', placeholder: 'name@example.in' })}
          ${UI.formInput({ id: 'lf-age', label: 'Age', type: 'number', min: 50, max: 110, value: existing?.age || '', required: true })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'lf-address', label: 'Address', value: existing?.address || '', placeholder: 'Residential address' })}</div>
          ${UI.selectInput({ id: 'lf-enquiry-type', label: 'Enquiry Type', value: existing?.enquiryType || 'Day Care', options: ['Day Care', 'Residential', 'Residential (Short Stay)'] })}
          ${UI.selectInput({ id: 'lf-plan', label: 'Interested Plan', value: existing?.interestedPlan || planOpts[0], options: planOpts })}
          ${UI.selectInput({ id: 'lf-source', label: 'Lead Source', value: existing?.leadSource || 'Walk-in', options: ['Website', 'Walk-in', 'Phone Call', 'Referral', 'Social Media', 'Campaign', 'Other'] })}
          ${UI.selectInput({ id: 'lf-staff', label: 'Assigned Staff', value: existing?.assignedStaff || 'Neha Patwardhan', options: staffOpts })}
          ${UI.datePicker({ id: 'lf-followup', label: 'Follow-up Date', value: existing?.followUpDate || D.TODAY })}
          ${UI.selectInput({ id: 'lf-status', label: 'Lead Status', value: existing?.leadStatus || 'New', options: ['New', 'Contacted', 'Follow-up', 'Qualified', 'Interested', 'Converted', 'Lost'] })}
          ${UI.selectInput({ id: 'lf-pipeline', label: 'Pipeline', value: existing?.pipeline || state.leadChannelTab, options: ['Sales', 'Marketing'] })}
          ${UI.selectInput({ id: 'lf-mstage', label: 'Marketing Stage', value: existing?.marketingStage || 'Stage 1', options: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6'] })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'lf-remarks', label: 'Remarks', value: existing?.remarks || '', placeholder: 'Care preferences, family notes, tour feedback...' })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Save Changes' : 'Save Lead', icon: 'save', onclick: `window.SCSales.saveLead('${UI.esc(leadId)}')` })}
      `
    });
  }

  function saveLead(leadId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('lead-form');
    if (!form.reportValidity()) return;

    const payload = {
      name: document.getElementById('lf-name').value.trim(),
      mobile: document.getElementById('lf-mobile').value.trim(),
      email: document.getElementById('lf-email').value.trim(),
      age: Number(document.getElementById('lf-age').value),
      address: document.getElementById('lf-address').value.trim(),
      enquiryType: document.getElementById('lf-enquiry-type').value,
      interestedPlan: document.getElementById('lf-plan').value,
      leadSource: document.getElementById('lf-source').value,
      assignedStaff: document.getElementById('lf-staff').value,
      followUpDate: document.getElementById('lf-followup').value,
      leadStatus: document.getElementById('lf-status').value,
      pipeline: document.getElementById('lf-pipeline').value,
      marketingStage: document.getElementById('lf-mstage').value,
      remarks: document.getElementById('lf-remarks').value.trim()
    };

    if (leadId) {
      const target = D.leads.find((l) => l.leadId === leadId);
      if (target) Object.assign(target, payload);
      UI.toast(`Updated lead ${leadId}`);
    } else {
      const nextId = 'LD-' + (301 + D.leads.length);
      D.leads.unshift({ leadId: nextId, enquiryDate: D.TODAY, existingContactId: '', ...payload });
      UI.toast(`Created lead ${nextId}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  function openConvertLeadModal(leadId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const lead = D.leads.find((l) => l.leadId === leadId);
    if (!lead) return;

    const contactOptions = [
      { value: '__NEW__', label: `+ Create New Centralized Ping Contact (${lead.name})` },
      ...D.contacts.map((c) => ({
        value: c.contactId,
        label: `${c.contactId} — ${c.name} (${c.mobile}) [${c.servicesUsed.join(', ')}]`
      }))
    ];

    UI.openModal({
      title: `Convert Lead to Senior Care Member`,
      subtitle: `${lead.leadId} · ${lead.name} — Prevents duplicate Contact records across Ping.`,
      bodyHtml: `
        <form id="convert-lead-form" class="flex flex-col gap-gutter-md">
          <div class="rounded bg-light-primary-container/60 border border-violet-200 p-3 font-body text-body-sm text-light-on-surface">
            <strong>Centralized Ping Contact Check:</strong> Select an existing Contact ID if this senior already uses Ping Physiotherapy or Guest House services, or create a single new Contact ID.
          </div>
          ${UI.selectInput({
            id: 'cl-contact',
            label: 'Centralized Ping Contact',
            value: lead.existingContactId || '__NEW__',
            options: contactOptions,
            required: true
          })}
          ${UI.selectInput({
            id: 'cl-member-type',
            label: 'Member Type',
            value: lead.enquiryType.includes('Residential') ? 'Residential' : 'Day Care',
            options: ['Day Care', 'Residential']
          })}
          ${UI.selectInput({
            id: 'cl-plan',
            label: 'Assign Membership Plan',
            value: lead.interestedPlan,
            options: D.plans.filter((p) => p.status === 'Active').map((p) => p.planName)
          })}
          <div class="grid grid-cols-2 gap-gutter-md">
            ${UI.datePicker({ id: 'cl-start', label: 'Membership Start Date', value: D.TODAY, required: true })}
            ${UI.selectInput({ id: 'cl-pay-status', label: 'Payment Status', value: 'Paid', options: ['Paid', 'Partial', 'Pending'] })}
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Convert & Assign Membership', icon: 'how_to_reg', onclick: `window.SCSales.confirmConvertLead('${UI.esc(leadId)}')` })}
      `
    });
  }

  function confirmConvertLead(leadId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const lead = D.leads.find((l) => l.leadId === leadId);
    if (!lead) return;

    let contactId = document.getElementById('cl-contact').value;
    if (contactId === '__NEW__') {
      contactId = 'CNT-' + (1001 + D.contacts.length);
      D.contacts.push({
        contactId,
        name: lead.name,
        mobile: lead.mobile,
        email: lead.email,
        age: lead.age,
        gender: 'Not Specified',
        dob: '',
        address: lead.address,
        servicesUsed: ['Senior Care'],
        createdAt: D.TODAY
      });
    } else {
      const existingContact = D.contacts.find((c) => c.contactId === contactId);
      if (existingContact && !existingContact.servicesUsed.includes('Senior Care')) {
        existingContact.servicesUsed.push('Senior Care');
      }
    }

    const planName = document.getElementById('cl-plan').value;
    const plan = D.plans.find((p) => p.planName === planName) || D.plans[0];
    const startDate = document.getElementById('cl-start').value;
    const payStatus = document.getElementById('cl-pay-status').value;
    const memberType = document.getElementById('cl-member-type').value;

    const alreadyMember = D.members.find((m) => m.contactId === contactId);
    if (!alreadyMember) {
      const initials = lead.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      D.members.unshift({
        memberId: 'SCM-' + (101 + D.members.length),
        contactId,
        name: lead.name,
        mobile: lead.mobile,
        email: lead.email,
        age: lead.age,
        gender: 'Not Specified',
        bloodGroup: 'O+',
        memberType,
        planName,
        membershipStatus: 'Active',
        joinDate: startDate,
        specialAttention: false,
        allergies: ['None recorded'],
        conditions: ['Initial assessment pending'],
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
      memberName: lead.name,
      planId: plan.planId,
      planName: plan.planName,
      startDate,
      endDate: '2027-01-01',
      amount: plan.price,
      discount: 0,
      netAmount: plan.price,
      paymentStatus: payStatus,
      membershipStatus: 'Active',
      remarks: `Converted from Lead ${lead.leadId}`
    });

    lead.leadStatus = 'Converted';
    lead.existingContactId = contactId;

    UI.closeModal();
    UI.toast(`Converted ${lead.name} to Member (${contactId})`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 2: MEMBERSHIP PLANS
   * ========================================================= */
  function renderPlans() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.plans.filter((p) => {
      const q = state.planSearch.trim().toLowerCase();
      const matchQ = !q || `${p.planName} ${p.planCode} ${p.description}`.toLowerCase().includes(q);
      const matchType = !state.planType || p.planType === state.planType;
      return matchQ && matchType;
    });

    const toggleHtml = `
      <div class="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
        <button type="button" onclick="window.SCSales.setPlanView('cards')" class="px-2.5 py-1 rounded text-label-sm ${state.planView === 'cards' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Cards</button>
        <button type="button" onclick="window.SCSales.setPlanView('table')" class="px-2.5 py-1 rounded text-label-sm ${state.planView === 'table' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant'}">Table</button>
      </div>
    `;

    const cardsHtml = filtered.length ? `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
        ${filtered.map((p) => `
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div class="flex flex-col gap-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(p.planCode)} · ${UI.esc(p.planType)}</span>
                  <h3 class="font-headline text-headline-sm text-light-on-surface mt-0.5">${UI.esc(p.planName)}</h3>
                </div>
                ${UI.statusBadge(p.status)}
              </div>
              <div class="flex items-baseline gap-1.5 py-1">
                <span class="font-headline text-headline-lg text-light-primary tabular-nums">${D.formatCurrency(p.price)}</span>
                <span class="font-body text-body-sm text-light-on-surface-variant">/ ${UI.esc(p.duration)}${p.maxVisits ? ` (${p.maxVisits} visits)` : ''}</span>
              </div>
              <p class="font-body text-body-sm text-light-on-surface-variant">${UI.esc(p.description)}</p>
              <div class="pt-1">
                <div class="font-label text-label-sm uppercase text-light-on-surface-variant mb-1.5">Included Services</div>
                <ul class="flex flex-col gap-1">
                  ${p.includedServices.map((svc) => `
                    <li class="flex items-center gap-1.5 font-body text-body-sm text-light-on-surface">
                      <span class="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
                      ${UI.esc(svc)}
                    </li>
                  `).join('')}
                </ul>
              </div>
              <div class="flex flex-wrap gap-1 pt-1">
                ${p.facilities.map((f) => `<span class="rounded-full bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-secondary-container">${UI.esc(f)}</span>`).join('')}
              </div>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant">
              <button type="button" onclick="window.SCSales.togglePlanStatus('${UI.esc(p.planId)}')" class="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface">
                ${p.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
              <button type="button" onclick="window.SCSales.openPlanModal('${UI.esc(p.planId)}')" class="rounded border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-primary hover:bg-light-primary-container">
                Edit Plan
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    ` : UI.emptyState({ icon: 'inventory_2', title: 'No plans found' });

    const tableColumns = [
      { label: 'Code', render: (r) => `<span class="font-mono text-mono-sm">${UI.esc(r.planCode)}</span>` },
      { label: 'Plan Name', render: (r) => `<div class="font-medium">${UI.esc(r.planName)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.category)}</div>` },
      { label: 'Plan Type', key: 'planType' },
      { label: 'Duration', key: 'duration' },
      { label: 'Price', render: (r) => `<span class="tabular-nums font-medium">${D.formatCurrency(r.price)}</span>` },
      { label: 'Max Visits', render: (r) => `<span class="tabular-nums">${r.maxVisits || 'Unlimited'}</span>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-2">
            <button type="button" onclick="window.SCSales.openPlanModal('${UI.esc(r.planId)}')" class="text-label-sm text-light-primary hover:underline">Edit</button>
            <button type="button" onclick="window.SCSales.togglePlanStatus('${UI.esc(r.planId)}')" class="text-label-sm text-light-on-surface-variant hover:underline">${r.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Membership Plans',
        description: 'Configure Senior Care Day Care and Residential packages (extended from Ping Products).',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Sales' }, { label: 'Membership Plans' }],
        actionsHtml: `${toggleHtml} ${UI.btnPrimary({ label: 'Add Plan', icon: 'add', onclick: "window.SCSales.openPlanModal()" })}`
      })}

      ${UI.searchFilterBar({
        id: 'plans-filter-bar',
        searchId: 'plans-search-input',
        placeholder: 'Search plan name, code or description...',
        searchValue: state.planSearch,
        rightLabel: `${filtered.length} plans`,
        filters: [
          {
            id: 'plans-type-filter',
            label: 'Plan Type',
            value: state.planType,
            options: [{ value: '', label: 'All plan types' }, 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annual', 'Custom']
          }
        ]
      })}

      ${state.planView === 'cards' ? cardsHtml : UI.dataTable({ columns: tableColumns, rows: filtered })}
    `;
  }

  function bindPlansEvents() {
    const s = document.getElementById('plans-search-input');
    const t = document.getElementById('plans-type-filter');
    if (s) s.addEventListener('input', (e) => { state.planSearch = e.target.value; window.SCApp.refresh({ focusId: 'plans-search-input' }); });
    if (t) t.addEventListener('change', (e) => { state.planType = e.target.value; window.SCApp.refresh(); });
  }

  function setPlanView(v) { state.planView = v; window.SCApp.refresh(); }

  function togglePlanStatus(planId) {
    const p = window.SCData.plans.find((x) => x.planId === planId);
    if (!p) return;
    p.status = p.status === 'Active' ? 'Inactive' : 'Active';
    window.SCUI.toast(`${p.planName} marked ${p.status}`);
    window.SCApp.refresh();
  }

  function openPlanModal(planId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = planId ? D.plans.find((p) => p.planId === planId) : null;
    UI.openModal({
      title: existing ? `Edit Plan — ${existing.planName}` : 'Add Membership Plan',
      subtitle: 'Configure duration, pricing, included services, and accessible facilities.',
      bodyHtml: `
        <form id="plan-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.formInput({ id: 'pf-name', label: 'Plan Name', value: existing?.planName || '', required: true })}
          ${UI.formInput({ id: 'pf-code', label: 'Plan Code', value: existing?.planCode || '', required: true, placeholder: 'SC-MO-NEW' })}
          ${UI.selectInput({ id: 'pf-type', label: 'Plan Type', value: existing?.planType || 'Monthly', options: ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annual', 'Custom'] })}
          ${UI.formInput({ id: 'pf-duration', label: 'Duration', value: existing?.duration || '30 Days', required: true })}
          ${UI.formInput({ id: 'pf-price', label: 'Price (INR)', type: 'number', min: 0, value: existing?.price || '', required: true })}
          ${UI.formInput({ id: 'pf-max-visits', label: 'Maximum Visits (Optional)', type: 'number', min: 0, value: existing?.maxVisits || '', placeholder: 'Leave blank for unlimited' })}
          ${UI.selectInput({ id: 'pf-status', label: 'Status', value: existing?.status || 'Active', options: ['Active', 'Inactive'] })}
          ${UI.selectInput({ id: 'pf-cat', label: 'Accommodation Scope', value: existing?.category || 'Day Care', options: ['Day Care', 'Residential'] })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'pf-desc', label: 'Description', value: existing?.description || '', rows: 2 })}</div>
          <div class="sm:col-span-2">${UI.formInput({ id: 'pf-services', label: 'Included Services (comma-separated)', value: (existing?.includedServices || []).join(', ') })}</div>
          <div class="sm:col-span-2">${UI.formInput({ id: 'pf-facilities', label: 'Facilities (comma-separated)', value: (existing?.facilities || []).join(', ') })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Update Plan' : 'Create Plan', icon: 'save', onclick: `window.SCSales.savePlan('${UI.esc(planId)}')` })}
      `
    });
  }

  function savePlan(planId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('plan-form');
    if (!form.reportValidity()) return;

    const payload = {
      planName: document.getElementById('pf-name').value.trim(),
      planCode: document.getElementById('pf-code').value.trim(),
      planType: document.getElementById('pf-type').value,
      duration: document.getElementById('pf-duration').value.trim(),
      price: Number(document.getElementById('pf-price').value),
      maxVisits: document.getElementById('pf-max-visits').value ? Number(document.getElementById('pf-max-visits').value) : null,
      status: document.getElementById('pf-status').value,
      category: document.getElementById('pf-cat').value,
      description: document.getElementById('pf-desc').value.trim(),
      includedServices: document.getElementById('pf-services').value.split(',').map((s) => s.trim()).filter(Boolean),
      facilities: document.getElementById('pf-facilities').value.split(',').map((s) => s.trim()).filter(Boolean)
    };

    if (planId) {
      const p = D.plans.find((x) => x.planId === planId);
      if (p) Object.assign(p, payload);
      UI.toast(`Updated ${payload.planName}`);
    } else {
      D.plans.unshift({ planId: 'PLN-' + (D.plans.length + 1), durationDays: 30, ...payload });
      UI.toast(`Created plan ${payload.planName}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 3: MEMBERSHIPS
   * ========================================================= */
  function renderMemberships() {
    const D = window.SCData;
    const UI = window.SCUI;

    const tabItems = [
      { id: 'All', label: 'All', count: D.memberships.length },
      { id: 'Active', label: 'Active', count: D.memberships.filter((m) => m.membershipStatus === 'Active').length },
      { id: 'Upcoming Renewals', label: 'Upcoming Renewals', count: D.memberships.filter((m) => m.membershipStatus === 'Active' && m.endDate <= '2026-12-15').length },
      { id: 'Expired', label: 'Expired', count: D.memberships.filter((m) => m.membershipStatus === 'Expired').length },
      { id: 'Suspended', label: 'Suspended', count: D.memberships.filter((m) => m.membershipStatus === 'Suspended').length },
      { id: 'Cancelled', label: 'Cancelled', count: D.memberships.filter((m) => m.membershipStatus === 'Cancelled').length }
    ];

    const filtered = D.memberships.filter((m) => {
      const q = state.memSearch.trim().toLowerCase();
      const matchQ = !q || `${m.membershipId} ${m.memberName} ${m.contactId} ${m.planName}`.toLowerCase().includes(q);
      let matchTab = true;
      if (state.memTab === 'Upcoming Renewals') matchTab = m.membershipStatus === 'Active' && m.endDate <= '2026-12-15';
      else if (state.memTab !== 'All') matchTab = m.membershipStatus === state.memTab;
      return matchQ && matchTab;
    });

    const columns = [
      { label: 'Membership ID', render: (r) => `<span class="font-mono text-mono-sm">${UI.esc(r.membershipId)}</span>` },
      { label: 'Member Name', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Contact ID', render: (r) => `<span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(r.contactId)}</span>` },
      { label: 'Plan Name', key: 'planName' },
      { label: 'Start Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.startDate)}</span>` },
      { label: 'End Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.endDate)}</span>` },
      { label: 'Amount', render: (r) => `<span class="tabular-nums font-medium">${D.formatCurrency(r.netAmount)}</span>` },
      { label: 'Payment Status', render: (r) => UI.statusBadge(r.paymentStatus) },
      { label: 'Membership Status', render: (r) => UI.statusBadge(r.membershipStatus) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1">
            <button type="button" onclick="window.SCSales.viewMembership('${UI.esc(r.membershipId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
            <button type="button" onclick="window.SCSales.openAssignMembershipModal('${UI.esc(r.membershipId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
            <select aria-label="More actions for ${UI.esc(r.membershipId)}" onchange="window.SCSales.handleMembershipAction('${UI.esc(r.membershipId)}', this.value); this.value='';"
              class="rounded border border-light-outline-variant bg-light-surface-container-lowest py-1 pl-2 pr-6 text-label-sm">
              <option value="">Actions…</option>
              <option value="Renew">Renew</option>
              <option value="Upgrade">Upgrade</option>
              <option value="Downgrade">Downgrade</option>
              <option value="Suspend">Suspend</option>
              <option value="Cancel">Cancel</option>
            </select>
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Memberships',
        description: 'Manage member subscriptions, renewals, upgrades, suspensions and subscription history.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Sales' }, { label: 'Memberships' }],
        actionsHtml: UI.btnPrimary({ label: 'Assign Membership', icon: 'card_membership', onclick: "window.SCSales.openAssignMembershipModal()" })
      })}

      ${UI.tabs({ items: tabItems, activeId: state.memTab, onChange: 'window.SCSales.setMemTab' })}

      ${UI.searchFilterBar({
        id: 'mem-filter-bar',
        searchId: 'mem-search-input',
        placeholder: 'Search membership ID, member name, Contact ID or plan...',
        searchValue: state.memSearch,
        rightLabel: `${filtered.length} subscriptions`
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindMembershipsEvents() {
    const s = document.getElementById('mem-search-input');
    if (s) s.addEventListener('input', (e) => { state.memSearch = e.target.value; window.SCApp.refresh({ focusId: 'mem-search-input' }); });
  }

  function setMemTab(tab) { state.memTab = tab; window.SCApp.refresh(); }

  function viewMembership(memId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.memberships.find((x) => x.membershipId === memId);
    if (!m) return;
    UI.openModal({
      title: `Membership Details — ${m.membershipId}`,
      subtitle: `Centralized Contact ID: ${m.contactId}`,
      bodyHtml: `
        <div class="grid grid-cols-2 gap-gutter-md text-body-sm">
          <div><span class="text-light-on-surface-variant block text-label-sm">Member</span><strong>${UI.esc(m.memberName)}</strong></div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Plan</span><strong>${UI.esc(m.planName)}</strong></div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Start Date</span>${UI.esc(m.startDate)}</div>
          <div><span class="text-light-on-surface-variant block text-label-sm">End Date</span>${UI.esc(m.endDate)}</div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Gross Amount</span>${D.formatCurrency(m.amount)}</div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Discount</span>${D.formatCurrency(m.discount)}</div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Net Payable</span><strong>${D.formatCurrency(m.netAmount)}</strong></div>
          <div><span class="text-light-on-surface-variant block text-label-sm">Payment / Status</span>${UI.statusBadge(m.paymentStatus)} ${UI.statusBadge(m.membershipStatus)}</div>
          <div class="col-span-2"><span class="text-light-on-surface-variant block text-label-sm">Remarks</span>${UI.esc(m.remarks || '—')}</div>
        </div>
      `,
      footerHtml: UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })
    });
  }

  function _syncPlanPrice() {}
  function saveMembership() {}
  function handleMembershipAction(memId, action) {
    if (window.SCMemberships) return window.SCMemberships.handleMembershipAction(memId, action.toLowerCase());
  }

  /* =========================================================
   * MODULE 4: BILLING & PAYMENTS
   * ========================================================= */
  function renderBilling() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.invoices.filter((inv) => {
      const q = state.billSearch.trim().toLowerCase();
      const matchQ = !q || `${inv.invoiceNo} ${inv.memberName} ${inv.contactId} ${inv.category}`.toLowerCase().includes(q);
      const matchCat = !state.billCategory || inv.category === state.billCategory;
      const matchStatus = !state.billStatus
        || (state.billStatus === '__OUTSTANDING__' ? inv.outstandingAmount > 0 : inv.paymentStatus === state.billStatus);
      return matchQ && matchCat && matchStatus;
    });

    const totalBilled = D.invoices.reduce((s, i) => s + i.amount, 0);
    const totalPaid = D.invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOut = D.invoices.reduce((s, i) => s + i.outstandingAmount, 0);
    const deposits = D.invoices.filter((i) => i.type === 'Security Deposit' || i.type === 'Advance Payment').reduce((s, i) => s + i.paidAmount, 0);

    const columns = [
      { label: 'Invoice Number', render: (r) => `<div class="font-mono text-mono-sm font-medium">${UI.esc(r.invoiceNo)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.type)} · ${UI.esc(r.category)}</div>` },
      { label: 'Member Name', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Contact ID', render: (r) => `<span class="font-mono text-mono-sm text-light-on-surface-variant">${UI.esc(r.contactId)}</span>` },
      { label: 'Invoice Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.invoiceDate)}</span>` },
      { label: 'Due Date', render: (r) => `<span class="tabular-nums">${UI.esc(r.dueDate)}</span>` },
      { label: 'Amount', render: (r) => `<span class="tabular-nums font-medium">${D.formatCurrency(r.amount)}</span>` },
      { label: 'Paid Amount', render: (r) => `<span class="tabular-nums text-emerald-700">${D.formatCurrency(r.paidAmount)}</span>` },
      { label: 'Outstanding Amount', render: (r) => `<span class="tabular-nums ${r.outstandingAmount > 0 ? 'text-light-error font-medium' : 'text-light-on-surface-variant'}">${D.formatCurrency(r.outstandingAmount)}</span>` },
      { label: 'Payment Status', render: (r) => UI.statusBadge(r.paymentStatus) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onclick="window.SCSales.openReceiptModal('${UI.esc(r.invoiceNo)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Receipt</button>
            ${r.outstandingAmount > 0 ? `
              <button type="button" onclick="window.SCSales.openRecordPaymentModal('${UI.esc(r.invoiceNo)}')" class="px-2 py-1 rounded bg-light-primary text-light-on-primary text-label-sm">Collect</button>
              <button type="button" onclick="window.SCSales.sendRenewalReminder('${UI.esc(r.invoiceNo)}')" title="Send WhatsApp Reminder" class="p-1 rounded border border-light-outline-variant text-emerald-700 hover:bg-emerald-50"><span class="material-symbols-outlined text-[15px]">chat</span></button>
            ` : ''}
          </div>
        `
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Billing & Payments',
        description: 'Manage membership invoices, additional service charges, advances, security deposits and receipts.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Sales' }, { label: 'Billing & Payments' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Renewal Reminders', icon: 'notifications_active', onclick: "window.SCUI.toast('Sent 3 upcoming renewal WhatsApp reminders', 'info')" })}
          ${UI.btnPrimary({ label: 'Create Invoice / Charge', icon: 'receipt_long', onclick: "window.SCSales.openNewInvoiceModal()" })}
        `
      })}

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Billed', value: D.formatCurrency(totalBilled), icon: 'receipt_long', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Payments Received', value: D.formatCurrency(totalPaid), icon: 'check_circle', tone: 'success' })}
        ${UI.kpiCard({ title: 'Outstanding Amounts', value: D.formatCurrency(totalOut), icon: 'pending_actions', tone: 'danger' })}
        ${UI.kpiCard({ title: 'Advances & Deposits', value: D.formatCurrency(deposits), icon: 'account_balance_wallet', tone: 'info' })}
      </div>

      ${UI.searchFilterBar({
        id: 'bill-filter-bar',
        searchId: 'bill-search-input',
        placeholder: 'Search invoice #, member name or Contact ID...',
        searchValue: state.billSearch,
        rightLabel: `${filtered.length} transactions`,
        filters: [
          {
            id: 'bill-category-filter',
            label: 'Charge Category',
            value: state.billCategory,
            options: [
              { value: '', label: 'All charge categories' },
              'Membership Fee',
              'Accommodation Charges',
              'Physiotherapy Charges',
              'Special Care Charges',
              'Food Charges',
              'Other Charges'
            ]
          },
          {
            id: 'bill-status-filter',
            label: 'Payment Status',
            value: state.billStatus,
            options: [{ value: '', label: 'All statuses' }, { value: '__OUTSTANDING__', label: 'All Outstanding (Unpaid/Partial)' }, 'Paid', 'Partial', 'Pending', 'Overdue']
          }
        ]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindBillingEvents() {
    const s = document.getElementById('bill-search-input');
    const c = document.getElementById('bill-category-filter');
    const st = document.getElementById('bill-status-filter');
    if (s) s.addEventListener('input', (e) => { state.billSearch = e.target.value; window.SCApp.refresh({ focusId: 'bill-search-input' }); });
    if (c) c.addEventListener('change', (e) => { state.billCategory = e.target.value; window.SCApp.refresh(); });
    if (st) st.addEventListener('change', (e) => { state.billStatus = e.target.value; window.SCApp.refresh(); });
  }

  function openNewInvoiceModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Create Invoice / Service Charge',
      subtitle: 'Reuses Ping billing structure with Senior Care charge categories.',
      bodyHtml: `
        <form id="new-inv-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ni-contact', label: 'Senior Care Member (Contact ID)', options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}</div>
          ${UI.selectInput({ id: 'ni-type', label: 'Transaction Type', options: ['Invoice', 'Service Charge', 'Advance Payment', 'Security Deposit'] })}
          ${UI.selectInput({ id: 'ni-cat', label: 'Charge Category', options: ['Membership Fee', 'Accommodation Charges', 'Physiotherapy Charges', 'Special Care Charges', 'Food Charges', 'Other Charges'] })}
          ${UI.formInput({ id: 'ni-label', label: 'Line Item Description', required: true, placeholder: 'e.g., Additional Physiotherapy (4 Sessions)' })}
          ${UI.formInput({ id: 'ni-amount', label: 'Amount (INR)', type: 'number', min: 1, required: true })}
          ${UI.datePicker({ id: 'ni-due', label: 'Due Date', value: '2026-12-10', required: true })}
          ${UI.selectInput({ id: 'ni-status', label: 'Initial Payment Status', options: ['Pending', 'Paid'] })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Generate Invoice', icon: 'receipt', onclick: 'window.SCSales.saveNewInvoice()' })}
      `
    });
  }

  function saveNewInvoice() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('new-inv-form');
    if (!form.reportValidity()) return;

    const contactId = document.getElementById('ni-contact').value;
    const member = D.getMemberByContactId(contactId);
    const type = document.getElementById('ni-type').value;
    const category = document.getElementById('ni-cat').value;
    const label = document.getElementById('ni-label').value.trim();
    const amount = Number(document.getElementById('ni-amount').value);
    const status = document.getElementById('ni-status').value;
    const invNo = (type === 'Security Deposit' ? 'DEP-' : type === 'Advance Payment' ? 'ADV-' : 'INV-') + '2026-' + (100 + D.invoices.length);

    D.invoices.unshift({
      invoiceNo: invNo,
      contactId,
      memberName: member ? member.name : contactId,
      invoiceDate: D.TODAY,
      dueDate: document.getElementById('ni-due').value,
      category,
      amount,
      paidAmount: status === 'Paid' ? amount : 0,
      outstandingAmount: status === 'Paid' ? 0 : amount,
      paymentStatus: status,
      paymentMethod: status === 'Paid' ? 'UPI' : 'Pending',
      type,
      lineItems: [{ label, category, amount }]
    });

    UI.closeModal();
    UI.toast(`Created ${invNo} (${D.formatCurrency(amount)})`);
    window.SCApp.refresh();
  }

  function openRecordPaymentModal(invoiceNo) {
    const D = window.SCData;
    const UI = window.SCUI;
    const inv = D.invoices.find((i) => i.invoiceNo === invoiceNo);
    if (!inv) return;

    UI.openModal({
      title: `Collect Payment — ${inv.invoiceNo}`,
      subtitle: `${inv.memberName} (${inv.contactId}) · Outstanding: ${D.formatCurrency(inv.outstandingAmount)}`,
      bodyHtml: `
        <form id="pay-form" class="flex flex-col gap-gutter-md">
          ${UI.formInput({ id: 'pf-amt', label: 'Payment Amount (INR)', type: 'number', min: 1, max: inv.outstandingAmount, value: inv.outstandingAmount, required: true })}
          ${UI.selectInput({ id: 'pf-method', label: 'Payment Mode', options: ['UPI', 'Bank Transfer', 'NEFT', 'Card', 'Cash'] })}
          ${UI.formInput({ id: 'pf-ref', label: 'Reference / UTR Number', placeholder: 'e.g., UTR99201122' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Payment', icon: 'payments', onclick: `window.SCSales.confirmPayment('${UI.esc(invoiceNo)}')` })}
      `
    });
  }

  function confirmPayment(invoiceNo) {
    const D = window.SCData;
    const UI = window.SCUI;
    const inv = D.invoices.find((i) => i.invoiceNo === invoiceNo);
    const form = document.getElementById('pay-form');
    if (!inv || !form.reportValidity()) return;

    const amt = Number(document.getElementById('pf-amt').value);
    const method = document.getElementById('pf-method').value;
    inv.paidAmount += amt;
    inv.outstandingAmount = Math.max(0, inv.amount - inv.paidAmount);
    inv.paymentStatus = inv.outstandingAmount === 0 ? 'Paid' : 'Partial';
    inv.paymentMethod = method;

    const svcMap = {
      'Membership Fee': 'Day Care Membership',
      'Accommodation Charges': 'Residential Accommodation',
      'Physiotherapy Charges': 'Physiotherapy',
      'Special Care Charges': 'Additional Care Services',
      'Food Charges': 'Food & Nutrition',
      'Other Charges': 'Other Charges'
    };
    D.paymentTransactions.unshift({
      txId: 'TXN-' + (901 + D.paymentTransactions.length),
      invoiceNo: inv.invoiceNo,
      contactId: inv.contactId,
      memberName: inv.memberName,
      date: D.TODAY,
      time: '14:58',
      amount: amt,
      type: 'Payment',
      status: 'Success',
      method,
      serviceCategory: svcMap[inv.category] || 'Other Charges'
    });

    // Synchronize payment status with matching Membership, Patient Package, or Consultation record
    const linkedPkg = (D.patientPackages || []).find((p) => p.invoiceNo === inv.invoiceNo);
    if (linkedPkg) {
      linkedPkg.paidAmount = (linkedPkg.paidAmount || 0) + amt;
      linkedPkg.outstandingAmount = Math.max(0, linkedPkg.price - linkedPkg.paidAmount);
      linkedPkg.paymentStatus = linkedPkg.outstandingAmount === 0 ? 'Paid' : 'Partial';
    }
    const linkedCns = (D.consultations || []).find((c) => c.invoiceNo === inv.invoiceNo);
    if (linkedCns) {
      linkedCns.paidAmount = (linkedCns.paidAmount || 0) + amt;
      linkedCns.balance = Math.max(0, linkedCns.charge - linkedCns.paidAmount);
    }
    const linkedMem = D.memberships.find((m) => m.contactId === inv.contactId && m.outstandingAmount > 0 && (!linkedPkg || inv.category === 'Membership Fee'));
    if (linkedMem) {
      linkedMem.paidAmount = (linkedMem.paidAmount || 0) + amt;
      linkedMem.outstandingAmount = Math.max(0, linkedMem.netAmount - linkedMem.paidAmount);
      linkedMem.paymentStatus = linkedMem.outstandingAmount === 0 ? 'Paid' : 'Partial';
      linkedMem.activityLog = linkedMem.activityLog || [];
      linkedMem.activityLog.unshift({
        timestamp: `${D.TODAY} 14:58`,
        action: 'Payment Synced',
        details: `${D.formatCurrency(amt)} collected via ${method} (${inv.invoiceNo})`,
        actor: D.currentUser.fullName
      });
    }

    UI.closeModal();
    UI.toast(`Recorded ${D.formatCurrency(amt)} against ${inv.invoiceNo}`);
    window.SCApp.refresh();
  }

  function openRecordPaymentPickerModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    const openInvoices = D.invoices.filter((i) => i.outstandingAmount > 0);
    if (!openInvoices.length) {
      return UI.toast('All invoices are fully paid!', 'info');
    }
    UI.openModal({
      title: 'Record Payment',
      subtitle: 'Select an unpaid or partially paid invoice to collect payment.',
      bodyHtml: `
        <form id="pick-pay-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({
            id: 'pp-inv',
            label: 'Select Outstanding Invoice',
            options: openInvoices.map((i) => ({
              value: i.invoiceNo,
              label: `${i.invoiceNo} — ${i.memberName} (Due: ${D.formatCurrency(i.outstandingAmount)} · ${i.paymentStatus})`
            })),
            required: true
          })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Proceed to Payment', icon: 'payments', onclick: "const inv=document.getElementById('pp-inv').value; window.SCUI.closeModal(); window.SCSales.openRecordPaymentModal(inv);" })}
      `
    });
  }

  function navigateLeads(leadStatus = '') {
    state.leadStatus = leadStatus;
    state.leadSearch = '';
    state.leadSource = '';
    window.location.hash = '#leads';
    window.SCApp.refresh();
  }

  function navigateMemberships(memTab = 'All') {
    if (window.SCMemberships) {
      return window.SCMemberships.navigateToSection('memberships', memTab);
    }
    state.memTab = memTab;
    state.memSearch = '';
    window.location.hash = '#memberships';
    window.SCApp.refresh();
  }

  function openAssignMembershipModal() {
    if (window.SCMemberships) return window.SCMemberships.openAssignModal();
  }

  function renewMembership(memId) {
    if (window.SCMemberships) return window.SCMemberships.openRenewModal(memId);
  }

  function navigateBilling(billStatus = '') {
    state.billStatus = billStatus;
    state.billCategory = '';
    state.billSearch = '';
    window.location.hash = '#billing-payments';
    window.SCApp.refresh();
  }

  function openReceiptModal(invoiceNo) {
    const D = window.SCData;
    const UI = window.SCUI;
    const inv = D.invoices.find((i) => i.invoiceNo === invoiceNo);
    if (!inv) return;

    UI.openModal({
      title: `Payment Receipt — ${inv.invoiceNo}`,
      subtitle: `Thinkonic Senior Care · Contact ID: ${inv.contactId}`,
      bodyHtml: `
        <div class="rounded border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div class="flex justify-between items-start border-b border-light-outline-variant pb-3">
            <div>
              <div class="font-headline font-bold text-lg text-light-on-surface">Thinkonic Senior Care</div>
              <div class="text-label-sm text-light-on-surface-variant">Powered by Ping · Tax &amp; Care Receipt</div>
            </div>
            ${UI.statusBadge(inv.paymentStatus)}
          </div>
          <div class="grid grid-cols-2 gap-2 text-body-sm">
            <div><span class="text-light-on-surface-variant">Member:</span> <strong>${UI.esc(inv.memberName)}</strong></div>
            <div><span class="text-light-on-surface-variant">Invoice Date:</span> ${UI.esc(inv.invoiceDate)}</div>
            <div><span class="text-light-on-surface-variant">Contact ID:</span> <span class="font-mono">${UI.esc(inv.contactId)}</span></div>
            <div><span class="text-light-on-surface-variant">Payment Mode:</span> ${UI.esc(inv.paymentMethod)}</div>
          </div>
          <table class="w-full text-body-sm border-t border-b border-light-outline-variant">
            <tbody class="divide-y divide-light-outline-variant">
              ${inv.lineItems.map((li) => `
                <tr>
                  <td class="py-2">${UI.esc(li.label)} <span class="text-label-sm text-light-on-surface-variant">(${UI.esc(li.category)})</span></td>
                  <td class="py-2 text-right tabular-nums">${D.formatCurrency(li.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="flex flex-col gap-1 text-body-sm items-end">
            <div>Total Amount: <strong class="tabular-nums">${D.formatCurrency(inv.amount)}</strong></div>
            <div class="text-emerald-700">Paid: <strong class="tabular-nums">${D.formatCurrency(inv.paidAmount)}</strong></div>
            <div class="${inv.outstandingAmount > 0 ? 'text-light-error' : ''}">Balance Due: <strong class="tabular-nums">${D.formatCurrency(inv.outstandingAmount)}</strong></div>
          </div>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Print Receipt', icon: 'print', onclick: 'window.print()' })}
        ${UI.btnPrimary({ label: 'Done', onclick: 'window.SCUI.closeModal()' })}
      `
    });
  }

  function sendRenewalReminder(invoiceNo) {
    const inv = window.SCData.invoices.find((i) => i.invoiceNo === invoiceNo);
    if (!inv) return;
    window.SCUI.toast(`WhatsApp payment reminder queued for ${inv.memberName}'s family (${inv.invoiceNo})`, 'info');
  }

  return {
    renderLeads, bindLeadsEvents, setLeadView, setLeadChannelTab, setLeadStatusFilter,
    onLeadDragStart, onLeadDragEnd, onLeadDragOver, onLeadDragLeave, onLeadDrop,
    openLeadModal, saveLead, openConvertLeadModal, confirmConvertLead, navigateLeads,
    renderPlans, bindPlansEvents, setPlanView, togglePlanStatus, openPlanModal, savePlan,
    renderMemberships, bindMembershipsEvents, setMemTab, viewMembership, openAssignMembershipModal, _syncPlanPrice, saveMembership, renewMembership, handleMembershipAction, navigateMemberships,
    renderBilling, bindBillingEvents, openNewInvoiceModal, saveNewInvoice, openRecordPaymentModal, openRecordPaymentPickerModal, confirmPayment, openReceiptModal, sendRenewalReminder, navigateBilling
  };
})();
