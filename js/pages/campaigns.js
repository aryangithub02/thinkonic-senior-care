/**
 * ENGAGEMENT — CAMPAIGNS MODULE (#campaigns)
 * Announcement, news, event, notice & service-update management for Senior Care.
 * Supports multi-group & contact-level audience resolution from SCData, Draft/Scheduled/Published/Cancelled
 * lifecycle with audit history, attachments metadata, and future WhatsApp Templates / Conversations readiness
 * without claiming or simulating message delivery.
 */
window.SCCampaigns = (function () {
  const CATEGORIES = ['News', 'Event', 'Notice', 'Service Update', 'General'];
  const AUDIENCE_GROUPS = [
    'All Senior Care Members',
    'Day Care Members',
    'Residential Members',
    'Family Members',
    'Employees',
    'Selected Contacts'
  ];

  const state = {
    search: '',
    categoryFilter: '',
    statusFilter: '',
    dateFilter: '',
    page: 1,
    pageSize: 8
  };

  let draftAttachments = [];

  function formatSize(bytes) {
    const b = Number(bytes || 0);
    if (!b) return 'File';
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  function nowLocalStamp() {
    const D = window.SCData;
    const dt = new Date();
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${D.TODAY} ${hh}:${mm}`;
  }

  /**
   * Automatically promotes Scheduled campaigns once their scheduledDate + scheduledTime has passed.
   * Cancelled and Draft campaigns are never promoted.
   */
  function syncScheduledCampaigns() {
    const D = window.SCData;
    if (!Array.isArray(D.campaigns)) return;
    const now = new Date();
    D.campaigns.forEach((c) => {
      if (c.status !== 'Scheduled' || !c.scheduledDate) return;
      const timeStr = c.scheduledTime || '00:00';
      const schedDt = new Date(`${c.scheduledDate}T${timeStr}:00`);
      if (!Number.isNaN(schedDt.getTime()) && schedDt <= now) {
        c.status = 'Published';
        c.publishDate = `${c.scheduledDate} ${timeStr}`;
        c.publishedBy = c.publishedBy || c.createdBy || 'Scheduled Publisher';
        c.history = c.history || [];
        c.history.unshift({
          timestamp: nowLocalStamp(),
          actor: 'System Scheduler',
          action: 'Published (Scheduled Time Reached)',
          note: 'Status updated from Scheduled to Published; recipient message dispatch requires future Messaging integration.'
        });
      }
    });
  }

  /**
   * Resolves intended recipient contacts cleanly from centralized SCData.members and SCData.contacts
   * without duplicating any contact data.
   */
  function resolveAudienceContacts(audienceGroups = [], selectedContactIds = []) {
    const D = window.SCData;
    const byId = new Map();
    const groups = Array.isArray(audienceGroups) ? audienceGroups : [];

    const addContact = (c, reason) => {
      if (!c) return;
      if (!byId.has(c.contactId)) {
        byId.set(c.contactId, { contact: c, matchedVia: [reason] });
      } else {
        const entry = byId.get(c.contactId);
        if (!entry.matchedVia.includes(reason)) entry.matchedVia.push(reason);
      }
    };

    if (groups.includes('All Senior Care Members')) {
      D.members.forEach((m) => {
        const c = D.contacts.find((x) => x.contactId === m.contactId);
        if (c) addContact(c, 'All Senior Care Members');
      });
    }
    if (groups.includes('Day Care Members')) {
      D.members.filter((m) => m.careType === 'Day Care').forEach((m) => {
        const c = D.contacts.find((x) => x.contactId === m.contactId);
        if (c) addContact(c, 'Day Care Members');
      });
    }
    if (groups.includes('Residential Members')) {
      D.members.filter((m) => m.careType === 'Residential').forEach((m) => {
        const c = D.contacts.find((x) => x.contactId === m.contactId);
        if (c) addContact(c, 'Residential Members');
      });
    }
    if (groups.includes('Family Members')) {
      D.contacts.filter((c) => Array.isArray(c.categories) && (c.categories.includes('Family Member') || c.categories.includes('Guardian'))).forEach((c) => {
        addContact(c, 'Family Members');
      });
    }
    if (groups.includes('Employees')) {
      D.contacts.filter((c) => Array.isArray(c.categories) && (c.categories.includes('Employee') || c.categories.includes('Caregiver'))).forEach((c) => {
        addContact(c, 'Employees');
      });
    }
    if (groups.includes('Selected Contacts')) {
      (selectedContactIds || []).forEach((cid) => {
        const c = D.contacts.find((x) => x.contactId === cid);
        if (c) addContact(c, 'Selected Contact');
      });
    }

    return Array.from(byId.values());
  }

  function render() {
    syncScheduledCampaigns();
    const D = window.SCData;
    const UI = window.SCUI;
    const canWrite = window.SCApp.canWrite('campaigns');

    const total = D.campaigns.length;
    const drafts = D.campaigns.filter((c) => c.status === 'Draft').length;
    const published = D.campaigns.filter((c) => c.status === 'Published').length;
    const scheduled = D.campaigns.filter((c) => c.status === 'Scheduled').length;

    const filtered = D.campaigns.filter((c) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${c.title} ${c.shortDescription} ${c.content} ${c.createdBy} ${(c.audienceGroups || []).join(' ')}`.toLowerCase().includes(q);
      const matchCat = !state.categoryFilter || c.category === state.categoryFilter;
      const matchStatus = !state.statusFilter || c.status === state.statusFilter;
      const matchDate = !state.dateFilter || c.createdAt === state.dateFilter || (c.publishDate || '').startsWith(state.dateFilter) || c.scheduledDate === state.dateFilter;
      return matchQ && matchCat && matchStatus && matchDate;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const columns = [
      {
        label: 'Campaign Title',
        render: (r) => `
          <div class="flex flex-col max-w-xs">
            <button type="button" onclick="window.SCCampaigns.openCampaignDrawer('${UI.esc(r.id)}')" class="text-left font-medium text-light-on-surface hover:text-light-primary hover:underline truncate">${UI.esc(r.title)}</button>
            <span class="text-label-sm text-light-on-surface-variant truncate">${UI.esc(r.shortDescription || '')}</span>
          </div>
        `
      },
      {
        label: 'Category',
        render: (r) => `<span class="inline-flex items-center rounded bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-secondary-container whitespace-nowrap">${UI.esc(r.category)}</span>`
      },
      {
        label: 'Audience',
        render: (r) => {
          const resolved = resolveAudienceContacts(r.audienceGroups, r.selectedContactIds);
          const groupText = (r.audienceGroups || []).join(', ') || 'None';
          return `
            <div class="flex flex-col max-w-[220px]">
              <span class="text-body-sm truncate" title="${UI.esc(groupText)}">${UI.esc(groupText)}</span>
              <span class="text-label-sm text-light-on-surface-variant tabular-nums">${resolved.length} resolved contacts</span>
            </div>
          `;
        }
      },
      { label: 'Created By', render: (r) => `<span class="whitespace-nowrap">${UI.esc(r.createdBy)}</span>` },
      { label: 'Created Date', render: (r) => `<span class="tabular-nums whitespace-nowrap">${UI.esc(r.createdAt)}</span>` },
      {
        label: 'Publish Date',
        render: (r) => {
          if (r.status === 'Draft') return '<span class="text-light-on-surface-variant">Not published (Draft)</span>';
          if (r.status === 'Scheduled') return `<span class="tabular-nums whitespace-nowrap text-sky-700">${UI.esc(r.scheduledDate)} ${UI.esc(r.scheduledTime || '')}</span>`;
          return `<span class="tabular-nums whitespace-nowrap">${UI.esc(r.publishDate || '—')}</span>`;
        }
      },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => {
          const canEdit = canWrite && (r.status === 'Draft' || r.status === 'Scheduled');
          const canPublish = canWrite && (r.status === 'Draft' || r.status === 'Scheduled');
          const canCancel = canWrite && r.status !== 'Cancelled';
          return `
            <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
              <button type="button" onclick="window.SCCampaigns.openCampaignDrawer('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
              ${canEdit ? `<button type="button" onclick="window.SCCampaigns.openCampaignModal('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>` : ''}
              ${canPublish ? `<button type="button" onclick="window.SCCampaigns.publishCampaign('${UI.esc(r.id)}')" class="px-2 py-1 rounded bg-light-primary-container text-light-on-primary-container font-medium text-label-sm hover:opacity-90">Publish</button>` : ''}
              ${canCancel ? `<button type="button" onclick="window.SCCampaigns.cancelCampaign('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm hover:bg-red-50">Cancel</button>` : ''}
            </div>
          `;
        }
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Campaigns',
        description: 'Share facility news, events, service updates, and official notices with residents, families, and staff.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Engagement' }, { label: 'Campaigns' }],
        actionsHtml: canWrite ? UI.btnPrimary({ label: 'Create Campaign', icon: 'campaign', onclick: 'window.SCCampaigns.openCampaignModal()' }) : ''
      })}

      <!-- 4 Required Campaign Summary Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Campaigns', value: total, icon: 'campaign', tone: 'primary', subtitle: 'All announcement records', onclick: "window.SCCampaigns.quickStatusFilter('')" })}
        ${UI.kpiCard({ title: 'Draft Campaigns', value: drafts, icon: 'edit_note', tone: 'neutral', subtitle: 'Unpublished drafts', onclick: "window.SCCampaigns.quickStatusFilter('Draft')" })}
        ${UI.kpiCard({ title: 'Published Campaigns', value: published, icon: 'check_circle', tone: 'success', subtitle: 'Active announcements', onclick: "window.SCCampaigns.quickStatusFilter('Published')" })}
        ${UI.kpiCard({ title: 'Scheduled Campaigns', value: scheduled, icon: 'schedule_send', tone: 'info', subtitle: 'Queued by date & time', onclick: "window.SCCampaigns.quickStatusFilter('Scheduled')" })}
      </div>

      ${UI.searchFilterBar({
        id: 'cmp-filter-bar',
        searchId: 'cmp-search-input',
        placeholder: 'Search campaign title, content, audience, or creator...',
        searchValue: state.search,
        rightLabel: `${filtered.length} campaigns`,
        filters: [
          { id: 'cmp-cat-filter', label: 'Category', value: state.categoryFilter, options: [{ value: '', label: 'All Categories' }, ...CATEGORIES] },
          { id: 'cmp-status-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All Statuses' }, 'Draft', 'Scheduled', 'Published', 'Cancelled'] },
          { id: 'cmp-date-filter', type: 'date', label: 'Filter by Date', value: state.dateFilter }
        ]
      })}

      ${filtered.length === 0 ? UI.emptyState({
        icon: 'campaign',
        title: 'No campaigns match your filters',
        message: 'Create a new announcement or clear existing category, status, or date filters.',
        actionHtml: canWrite ? UI.btnPrimary({ label: 'Create Campaign', icon: 'campaign', onclick: 'window.SCCampaigns.openCampaignModal()' }) : ''
      }) : `
        <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
          <div class="w-full overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-light-outline-variant bg-light-surface-container-low">
                  ${columns.map((c) => `<th scope="col" class="px-gutter-md py-gutter-md font-label text-label-sm uppercase text-light-on-surface-variant whitespace-nowrap">${UI.esc(c.label)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-light-outline-variant">
                ${rows.map((row) => `
                  <tr class="hover:bg-light-surface-container-low/70 transition-colors">
                    ${columns.map((c) => `<td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface align-middle">${c.render ? c.render(row) : UI.esc(row[c.key] ?? '—')}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          ${UI.pagination({ page: state.page, pageSize: state.pageSize, total: filtered.length, onPageChange: 'window.SCCampaigns.setPage' })}
        </div>
      `}
    `;
  }

  function openCampaignDrawer(id) {
    syncScheduledCampaigns();
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.campaigns.find((x) => x.id === id);
    if (!c) return;

    const canWrite = window.SCApp.canWrite('campaigns');
    const resolved = resolveAudienceContacts(c.audienceGroups, c.selectedContactIds);

    UI.openDrawer({
      title: c.title,
      subtitle: `${c.category} · Created by ${c.createdBy} on ${c.createdAt}`,
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg">
          <div class="flex flex-wrap items-center gap-2">
            ${UI.statusBadge(c.status)}
            <span class="rounded bg-light-surface-container px-2 py-0.5 font-label text-label-sm">${UI.esc(c.category)}</span>
            <span class="text-label-sm text-light-on-surface-variant">${resolved.length} intended recipients resolved</span>
          </div>

          ${c.status === 'Published' ? `
            <div class="rounded-md bg-sky-50 border border-sky-200 px-3 py-2 text-label-sm text-sky-900">
              <strong>Publication Record Active:</strong> Marked Published on ${UI.esc(c.publishDate)}. Automated WhatsApp/message delivery is not triggered here; connect WhatsApp Templates &amp; Conversations in a future phase to dispatch.
            </div>
          ` : c.status === 'Draft' ? `
            <div class="rounded-md bg-light-surface-container border border-light-outline-variant px-3 py-2 text-label-sm text-light-on-surface-variant">
              <strong>Draft Only:</strong> Not published as an announcement yet.
            </div>
          ` : c.status === 'Cancelled' ? `
            <div class="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-label-sm text-red-900">
              <strong>Cancelled Campaign:</strong> Cancelled campaigns cannot be published.
            </div>
          ` : ''}

          <div class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg grid grid-cols-2 gap-3 text-body-sm">
            <div><span class="text-label-sm text-light-on-surface-variant block">Created By</span><strong>${UI.esc(c.createdBy)}</strong></div>
            <div><span class="text-label-sm text-light-on-surface-variant block">Creation Date</span><strong class="tabular-nums">${UI.esc(c.createdAt)}</strong></div>
            <div>
              <span class="text-label-sm text-light-on-surface-variant block">${c.status === 'Scheduled' ? 'Scheduled Publish' : 'Publication Date'}</span>
              <strong class="tabular-nums">${c.status === 'Scheduled' ? UI.esc(`${c.scheduledDate} ${c.scheduledTime || ''}`) : UI.esc(c.publishDate || 'Not yet published')}</strong>
            </div>
            <div><span class="text-label-sm text-light-on-surface-variant block">Published By</span><strong>${UI.esc(c.publishedBy || '—')}</strong></div>
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-1">Announcement Content</h4>
            ${c.shortDescription ? `<p class="text-body-sm font-medium text-light-on-surface mb-2">${UI.esc(c.shortDescription)}</p>` : ''}
            <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg text-body-sm text-light-on-surface whitespace-pre-line">${UI.esc(c.content)}</div>
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">Selected Audience (${resolved.length} Contacts)</h4>
            <div class="flex flex-wrap gap-1.5 mb-2">
              ${(c.audienceGroups || []).map((g) => `<span class="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm">${UI.esc(g)}</span>`).join('')}
            </div>
            <div class="max-h-40 overflow-y-auto rounded border border-light-outline-variant divide-y divide-light-outline-variant">
              ${resolved.length ? resolved.map(({ contact, matchedVia }) => `
                <div class="px-3 py-2 flex items-center justify-between gap-2 text-body-sm">
                  <div class="min-w-0">
                    <div class="font-medium truncate">${UI.esc(contact.name)} <span class="font-mono text-label-sm text-light-on-surface-variant">(${UI.esc(contact.contactId)})</span></div>
                    <div class="text-label-sm text-light-on-surface-variant truncate">${UI.esc(matchedVia.join(', '))}</div>
                  </div>
                  <span class="text-label-sm tabular-nums shrink-0">${UI.esc(contact.mobile || 'No phone')}</span>
                </div>
              `).join('') : '<div class="px-3 py-2 text-body-sm text-light-on-surface-variant">No audience groups selected.</div>'}
            </div>
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">Attachments (${(c.attachments || []).length})</h4>
            ${(c.attachments || []).length ? `
              <div class="flex flex-col gap-1.5">
                ${c.attachments.map((att) => `
                  <div class="rounded border border-light-outline-variant px-3 py-2 flex items-center justify-between text-body-sm">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="material-symbols-outlined text-[18px] text-light-primary">attach_file</span>
                      <span class="truncate font-medium">${UI.esc(att.name)}</span>
                    </div>
                    <span class="text-label-sm text-light-on-surface-variant shrink-0">${UI.esc(att.sizeLabel || 'File')} · ${UI.esc(att.uploadedAt || '')}</span>
                  </div>
                `).join('')}
              </div>
            ` : '<p class="text-body-sm text-light-on-surface-variant">No attachments added.</p>'}
          </div>

          <div class="rounded-md border border-dashed border-light-outline bg-light-surface-container-low p-3 text-label-sm text-light-on-surface-variant flex items-center justify-between gap-2">
            <span><strong>Communication Integration Ready:</strong> Structured for future dispatch via WhatsApp Templates &amp; Conversations.</span>
            <a href="#whatsapp-templates" onclick="window.SCUI.closeDrawer()" class="text-light-primary font-medium hover:underline shrink-0">View Templates</a>
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">Status Change History</h4>
            <div class="flex flex-col gap-2">
              ${(c.history || []).map((h) => `
                <div class="rounded border border-light-outline-variant px-3 py-2 text-body-sm">
                  <div class="flex items-center justify-between text-label-sm text-light-on-surface-variant">
                    <strong class="text-light-on-surface">${UI.esc(h.action)}</strong>
                    <span class="tabular-nums">${UI.esc(h.timestamp)} · ${UI.esc(h.actor)}</span>
                  </div>
                  ${h.note ? `<div class="text-body-sm text-light-on-surface-variant mt-0.5">${UI.esc(h.note)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <div class="flex flex-wrap items-center justify-between gap-2 w-full">
          <div class="flex flex-wrap gap-2">
            ${canWrite && (c.status === 'Draft' || c.status === 'Scheduled') ? UI.btnSecondary({ label: 'Edit', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCCampaigns.openCampaignModal('${UI.esc(c.id)}')` }) : ''}
            ${canWrite && (c.status === 'Draft' || c.status === 'Scheduled') ? UI.btnPrimary({ label: 'Publish Now', icon: 'send', onclick: `window.SCCampaigns.publishCampaign('${UI.esc(c.id)}')` }) : ''}
          </div>
          ${canWrite && c.status !== 'Cancelled' ? `<button type="button" onclick="window.SCCampaigns.cancelCampaign('${UI.esc(c.id)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-lg font-medium hover:bg-red-50">Cancel Campaign</button>` : ''}
        </div>
      `
    });
  }

  function renderAttachmentRowsHtml() {
    const UI = window.SCUI;
    if (!draftAttachments.length) {
      return '<div class="text-label-sm text-light-on-surface-variant">No files attached yet.</div>';
    }
    return draftAttachments.map((att, idx) => `
      <div class="flex items-center justify-between gap-2 rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 text-body-sm">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="material-symbols-outlined text-[16px] text-light-primary">attach_file</span>
          <span class="truncate">${UI.esc(att.name)}</span>
          <span class="text-label-sm text-light-on-surface-variant">(${UI.esc(att.sizeLabel)})</span>
        </div>
        <button type="button" onclick="window.SCCampaigns._removeAttachment(${idx})" class="text-light-error text-label-sm hover:underline shrink-0">Remove</button>
      </div>
    `).join('');
  }

  function openCampaignModal(id = '') {
    if (!window.SCApp.canWrite('campaigns')) {
      return window.SCUI.toast('Read-only access: cannot create or edit campaigns.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = id ? D.campaigns.find((c) => c.id === id) : null;
    if (existing && (existing.status === 'Published' || existing.status === 'Cancelled')) {
      return UI.toast(`${existing.status} campaigns cannot be edited.`, 'warning');
    }

    draftAttachments = existing && Array.isArray(existing.attachments) ? existing.attachments.map((a) => ({ ...a })) : [];
    const selGroups = existing ? (existing.audienceGroups || []) : ['All Senior Care Members'];
    const selContacts = existing ? (existing.selectedContactIds || []) : [];
    const pubMode = existing ? (existing.publishMode || (existing.status === 'Scheduled' ? 'scheduled' : 'draft')) : 'draft';

    UI.openModal({
      title: existing ? 'Edit Campaign' : 'Create Campaign',
      subtitle: 'Prepare announcements, events, or notices for Senior Care residents, families, and employees.',
      size: 'lg',
      bodyHtml: `
        <form id="cmp-form" onsubmit="return false;" class="flex flex-col gap-gutter-lg">
          <!-- Basic Information -->
          <section class="flex flex-col gap-gutter-md">
            <h3 class="font-title text-title-md text-light-on-surface border-b border-light-outline-variant pb-1">1. Basic Information</h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <div class="md:col-span-2">
                <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Campaign Title *</label>
                <input id="cmp-title" type="text" required value="${UI.esc(existing?.title || '')}" placeholder="e.g. Republic Day Celebration & Flag Hoisting"
                  class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              </div>
              <div>
                <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Campaign Category *</label>
                <select id="cmp-category" class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">
                  ${CATEGORIES.map((cat) => `<option value="${UI.esc(cat)}" ${existing?.category === cat ? 'selected' : ''}>${UI.esc(cat)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Short Description *</label>
              <input id="cmp-short" type="text" required value="${UI.esc(existing?.shortDescription || '')}" placeholder="Concise summary shown in the campaigns list"
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
            </div>
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Full Announcement Content *</label>
              <textarea id="cmp-content" rows="4" required placeholder="Write the complete notice, event schedule, or service update..."
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">${UI.esc(existing?.content || '')}</textarea>
            </div>
          </section>

          <!-- Audience Selection -->
          <section class="flex flex-col gap-gutter-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-1">
              <h3 class="font-title text-title-md text-light-on-surface">2. Audience Selection</h3>
              <span id="cmp-audience-preview" class="text-label-sm font-medium text-light-primary tabular-nums"></span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              ${AUDIENCE_GROUPS.map((grp) => `
                <label class="flex items-center gap-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm cursor-pointer hover:bg-light-surface-container-low">
                  <input type="checkbox" name="cmp-aud-group" value="${UI.esc(grp)}" ${selGroups.includes(grp) ? 'checked' : ''}
                    onchange="window.SCCampaigns._onAudienceChange()"
                    class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  <span>${UI.esc(grp)}</span>
                </label>
              `).join('')}
            </div>

            <div id="cmp-selected-contacts-box" class="mt-2 rounded border border-light-outline-variant p-3 bg-light-surface-container-low ${selGroups.includes('Selected Contacts') ? '' : 'hidden'}">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label class="font-label text-label-sm text-light-on-surface-variant">Pick Specific Contacts from Centralized Contacts</label>
                <input id="cmp-contact-filter" type="search" placeholder="Filter contacts..." oninput="window.SCCampaigns._filterPickedContacts(this.value)"
                  class="rounded border border-light-outline bg-light-surface-container-lowest px-2.5 py-1 text-label-sm" />
              </div>
              <div id="cmp-contact-checklist" class="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                ${D.contacts.map((c) => `
                  <label class="cmp-contact-item flex items-center gap-2 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5 text-label-sm cursor-pointer"
                    data-search="${UI.esc(`${c.name} ${c.mobile || ''} ${c.contactId} ${(c.categories || []).join(' ')}`.toLowerCase())}">
                    <input type="checkbox" name="cmp-sel-contact" value="${UI.esc(c.contactId)}" ${selContacts.includes(c.contactId) ? 'checked' : ''}
                      onchange="window.SCCampaigns._onAudienceChange()"
                      class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                    <span class="truncate">${UI.esc(c.name)} <span class="text-light-on-surface-variant">(${UI.esc(c.contactId)})</span></span>
                  </label>
                `).join('')}
              </div>
            </div>
          </section>

          <!-- Publication Settings -->
          <section class="flex flex-col gap-gutter-sm">
            <h3 class="font-title text-title-md text-light-on-surface border-b border-light-outline-variant pb-1">3. Publication Settings</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label class="flex items-center gap-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm cursor-pointer">
                <input type="radio" name="cmp-pub-mode" value="draft" ${pubMode === 'draft' ? 'checked' : ''} onchange="window.SCCampaigns._onPubModeChange()" />
                <span>Save as Draft</span>
              </label>
              <label class="flex items-center gap-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm cursor-pointer">
                <input type="radio" name="cmp-pub-mode" value="immediate" ${pubMode === 'immediate' ? 'checked' : ''} onchange="window.SCCampaigns._onPubModeChange()" />
                <span>Publish Immediately</span>
              </label>
              <label class="flex items-center gap-2 rounded border border-light-outline-variant px-3 py-2 text-body-sm cursor-pointer">
                <input type="radio" name="cmp-pub-mode" value="scheduled" ${pubMode === 'scheduled' ? 'checked' : ''} onchange="window.SCCampaigns._onPubModeChange()" />
                <span>Schedule for Later</span>
              </label>
            </div>
            <div id="cmp-sched-fields" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md mt-1 ${pubMode === 'scheduled' ? '' : 'hidden'}">
              <div>
                <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Scheduled Date *</label>
                <input id="cmp-sched-date" type="date" value="${UI.esc(existing?.scheduledDate || D.shiftDays(1))}"
                  class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              </div>
              <div>
                <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Scheduled Time *</label>
                <input id="cmp-sched-time" type="time" value="${UI.esc(existing?.scheduledTime || '09:00')}"
                  class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              </div>
            </div>
          </section>

          <!-- Attachments -->
          <section class="flex flex-col gap-gutter-sm">
            <h3 class="font-title text-title-md text-light-on-surface border-b border-light-outline-variant pb-1">4. Attachments (Images or Documents)</h3>
            <div class="flex flex-wrap items-center gap-2">
              <input id="cmp-file-input" type="file" multiple accept="image/*,.pdf,.doc,.docx,.txt"
                onchange="window.SCCampaigns._onFilesPicked(this)"
                class="text-label-sm file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-light-outline-variant file:bg-light-surface-container-lowest file:text-label-sm file:font-medium hover:file:bg-light-surface-container-low" />
            </div>
            <div id="cmp-attachments-list" class="flex flex-col gap-1.5">
              ${renderAttachmentRowsHtml()}
            </div>
          </section>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Update Campaign' : 'Save Campaign', icon: 'check', onclick: `window.SCCampaigns.saveCampaign('${UI.esc(id)}')` })}
      `
    });

    _onAudienceChange();
  }

  function _getCheckedGroups() {
    return Array.from(document.querySelectorAll('input[name="cmp-aud-group"]:checked')).map((el) => el.value);
  }

  function _getCheckedContactIds() {
    return Array.from(document.querySelectorAll('input[name="cmp-sel-contact"]:checked')).map((el) => el.value);
  }

  function _onAudienceChange() {
    const groups = _getCheckedGroups();
    const selBox = document.getElementById('cmp-selected-contacts-box');
    if (selBox) selBox.classList.toggle('hidden', !groups.includes('Selected Contacts'));
    const count = resolveAudienceContacts(groups, _getCheckedContactIds()).length;
    const label = document.getElementById('cmp-audience-preview');
    if (label) label.textContent = `${count} unique recipients resolved`;
  }

  function _filterPickedContacts(query) {
    const q = String(query || '').trim().toLowerCase();
    document.querySelectorAll('.cmp-contact-item').forEach((el) => {
      const hay = el.getAttribute('data-search') || '';
      el.classList.toggle('hidden', Boolean(q && !hay.includes(q)));
    });
  }

  function _onPubModeChange() {
    const mode = document.querySelector('input[name="cmp-pub-mode"]:checked')?.value || 'draft';
    document.getElementById('cmp-sched-fields')?.classList.toggle('hidden', mode !== 'scheduled');
  }

  function _onFilesPicked(input) {
    const files = Array.from(input?.files || []);
    const D = window.SCData;
    files.forEach((f) => {
      draftAttachments.push({
        id: 'ATT-' + Math.floor(1000 + Math.random() * 9000),
        name: f.name,
        type: f.type || 'document',
        sizeLabel: formatSize(f.size),
        uploadedAt: D.TODAY
      });
    });
    if (input) input.value = '';
    const listEl = document.getElementById('cmp-attachments-list');
    if (listEl) listEl.innerHTML = renderAttachmentRowsHtml();
  }

  function _removeAttachment(idx) {
    draftAttachments.splice(idx, 1);
    const listEl = document.getElementById('cmp-attachments-list');
    if (listEl) listEl.innerHTML = renderAttachmentRowsHtml();
  }

  function saveCampaign(id = '') {
    if (!window.SCApp.canWrite('campaigns')) {
      return window.SCUI.toast('Read-only access: cannot create or modify campaigns.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = id ? D.campaigns.find((c) => c.id === id) : null;
    if (existing && (existing.status === 'Published' || existing.status === 'Cancelled')) {
      return UI.toast(`${existing.status} campaigns cannot be modified.`, 'warning');
    }

    const title = document.getElementById('cmp-title')?.value.trim() || '';
    const category = document.getElementById('cmp-category')?.value || 'General';
    const shortDescription = document.getElementById('cmp-short')?.value.trim() || '';
    const content = document.getElementById('cmp-content')?.value.trim() || '';
    const audienceGroups = _getCheckedGroups();
    const selectedContactIds = audienceGroups.includes('Selected Contacts') ? _getCheckedContactIds() : [];
    const publishMode = document.querySelector('input[name="cmp-pub-mode"]:checked')?.value || 'draft';
    const scheduledDate = document.getElementById('cmp-sched-date')?.value || '';
    const scheduledTime = document.getElementById('cmp-sched-time')?.value || '09:00';

    if (!title) return UI.toast('Campaign Title is required.', 'warning');
    if (!shortDescription) return UI.toast('Short Description is required.', 'warning');
    if (!content) return UI.toast('Full Announcement Content is required.', 'warning');
    if (!audienceGroups.length) return UI.toast('Select at least one audience group.', 'warning');
    if (audienceGroups.includes('Selected Contacts') && audienceGroups.length === 1 && !selectedContactIds.length) {
      return UI.toast('Please pick at least one contact under Selected Contacts.', 'warning');
    }
    if (publishMode === 'scheduled' && !scheduledDate) {
      return UI.toast('Please choose a Scheduled Date and Time.', 'warning');
    }

    const actorObj = D.getActiveUser();
    const actor = actorObj.fullName;
    const stamp = nowLocalStamp();

    let status = 'Draft';
    let publishDate = '';
    let publishedBy = '';
    let historyAction = existing ? 'Updated Draft' : 'Saved Draft';
    let historyNote = 'Saved as Draft (not published)';

    if (publishMode === 'immediate') {
      status = 'Published';
      publishDate = stamp;
      publishedBy = actor;
      historyAction = 'Published Immediately';
      historyNote = 'Marked Published in facility records; message delivery requires Messaging integration.';
    } else if (publishMode === 'scheduled') {
      const schedDt = new Date(`${scheduledDate}T${scheduledTime}:00`);
      if (schedDt <= new Date()) {
        return UI.toast('Scheduled date & time must be in the future, or select Publish Immediately.', 'warning');
      }
      status = 'Scheduled';
      publishDate = `${scheduledDate} ${scheduledTime}`;
      historyAction = 'Scheduled';
      historyNote = `Scheduled for publication on ${scheduledDate} at ${scheduledTime}`;
    }

    if (existing) {
      existing.title = title;
      existing.category = category;
      existing.shortDescription = shortDescription;
      existing.content = content;
      existing.audienceGroups = audienceGroups;
      existing.selectedContactIds = selectedContactIds;
      existing.publishMode = publishMode;
      existing.scheduledDate = publishMode === 'scheduled' ? scheduledDate : '';
      existing.scheduledTime = publishMode === 'scheduled' ? scheduledTime : '';
      existing.publishDate = publishDate;
      existing.publishedBy = publishedBy;
      existing.status = status;
      existing.attachments = draftAttachments.map((a) => ({ ...a }));
      existing.history = existing.history || [];
      existing.history.unshift({ timestamp: stamp, actor, action: historyAction, note: historyNote });

      UI.closeModal();
      UI.toast(`Campaign "${title}" updated (${status})`);
      window.SCApp.refresh();
      return;
    }

    const record = {
      id: 'CMP-' + String(201 + D.campaigns.length + Math.floor(Math.random() * 40)),
      title,
      category,
      shortDescription,
      content,
      audienceGroups,
      selectedContactIds,
      publishMode,
      scheduledDate: publishMode === 'scheduled' ? scheduledDate : '',
      scheduledTime: publishMode === 'scheduled' ? scheduledTime : '',
      publishDate,
      status,
      attachments: draftAttachments.map((a) => ({ ...a })),
      createdByUserId: actorObj.userId,
      createdBy: actor,
      createdAt: D.TODAY,
      publishedBy,
      history: [{ timestamp: stamp, actor, action: historyAction, note: historyNote }]
    };

    D.campaigns.unshift(record);
    UI.closeModal();
    UI.toast(`Campaign "${title}" created (${status})`);
    window.SCApp.refresh();
  }

  function publishCampaign(id) {
    if (!window.SCApp.canWrite('campaigns')) {
      return window.SCUI.toast('Read-only access: only authorized users can publish campaigns.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.campaigns.find((x) => x.id === id);
    if (!c) return;
    if (c.status === 'Cancelled') {
      return UI.toast('Cancelled campaigns cannot be published.', 'warning');
    }
    if (c.status === 'Published') {
      return UI.toast('Campaign is already Published.', 'info');
    }

    UI.confirmDialog({
      title: 'Publish Campaign Announcement?',
      message: `"${c.title}" will be marked Published in Engagement records. Actual WhatsApp/message delivery is not performed until Messaging integration is connected.`,
      confirmLabel: 'Publish Campaign',
      onConfirm: () => {
        const actor = D.getActiveUser().fullName;
        const stamp = nowLocalStamp();
        c.status = 'Published';
        c.publishMode = 'immediate';
        c.publishDate = stamp;
        c.publishedBy = actor;
        c.history = c.history || [];
        c.history.unshift({
          timestamp: stamp,
          actor,
          action: 'Published',
          note: 'Marked Published for facility announcement records (no external message delivery triggered).'
        });
        UI.closeDrawer();
        UI.toast(`Published "${c.title}"`);
        window.SCApp.refresh();
      }
    });
  }

  function cancelCampaign(id) {
    if (!window.SCApp.canWrite('campaigns')) {
      return window.SCUI.toast('Read-only access: cannot cancel campaigns.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const c = D.campaigns.find((x) => x.id === id);
    if (!c || c.status === 'Cancelled') return;

    UI.confirmDialog({
      title: 'Cancel Campaign?',
      message: `Cancel "${c.title}"? Cancelled campaigns are preserved in history and cannot be published later.`,
      confirmLabel: 'Confirm Cancellation',
      tone: 'danger',
      onConfirm: () => {
        const actor = D.getActiveUser().fullName;
        c.status = 'Cancelled';
        c.history = c.history || [];
        c.history.unshift({
          timestamp: nowLocalStamp(),
          actor,
          action: 'Cancelled',
          note: 'Campaign cancelled; blocked from future publication.'
        });
        UI.closeDrawer();
        UI.toast(`Cancelled "${c.title}"`);
        window.SCApp.refresh();
      }
    });
  }

  function bindEvents() {
    document.getElementById('cmp-search-input')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      window.SCApp.refresh({ focusId: 'cmp-search-input' });
    });
    document.getElementById('cmp-cat-filter')?.addEventListener('change', (e) => {
      state.categoryFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
    document.getElementById('cmp-status-filter')?.addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
    document.getElementById('cmp-date-filter')?.addEventListener('change', (e) => {
      state.dateFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
  }

  return {
    render,
    bindEvents,
    syncScheduledCampaigns,
    resolveAudienceContacts,
    setPage: (p) => { state.page = p; window.SCApp.refresh(); },
    quickStatusFilter: (status) => { state.statusFilter = status || ''; state.page = 1; window.SCApp.refresh(); },
    openCampaignDrawer,
    openCampaignModal,
    _onAudienceChange,
    _filterPickedContacts,
    _onPubModeChange,
    _onFilesPicked,
    _removeAttachment,
    saveCampaign,
    publishCampaign,
    cancelCampaign
  };
})();
