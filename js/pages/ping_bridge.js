/**
 * Existing Ping Platform Pages (Preserved & Integrated)
 * Demonstrates that Ping's core modules (Contacts, Products, Consultations, WhatsApp Templates)
 * remain intact and seamlessly share Contact IDs with Senior Care.
 */
window.SCPingBridge = (function () {
  function renderContacts() {
    const D = window.SCData;
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'Ping Centralized Contacts',
        description: 'Single source of truth across Senior Care, Physiotherapy, and Guest House modules.',
        crumbs: [{ label: 'Ping Core' }, { label: 'Contacts' }]
      })}
      ${UI.dataTable({
        rows: D.contacts,
        columns: [
          { label: 'Contact ID', render: (r) => `<span class="font-mono font-medium text-light-primary">${UI.esc(r.contactId)}</span>` },
          { label: 'Name', render: (r) => `<div class="font-medium">${UI.esc(r.name)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.email)}</div>` },
          { label: 'Mobile', key: 'mobile' },
          { label: 'Age', render: (r) => `${r.age} yrs` },
          { label: 'Ping Services Linked', render: (r) => r.servicesUsed.map((s) => `<span class="inline-block mr-1 rounded-full bg-light-primary-container text-light-primary px-2 py-0.5 text-[11px]">${UI.esc(s)}</span>`).join('') },
          {
            label: 'Senior Care Profile',
            render: (r) => D.getMemberByContactId(r.contactId)
              ? `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="text-label-sm text-light-primary hover:underline">Open Member Profile</button>`
              : `<span class="text-label-sm text-light-on-surface-variant">Not enrolled in Senior Care</span>`
          }
        ]
      })}
    `;
  }

  function renderProducts() {
    const UI = window.SCUI;
    const sampleProducts = [
      { name: 'NOV-1500 Standard', brand: 'NovaTech', category: 'Accessories', mrp: '8,891', bestBuy: '8,794', qty: 10, tags: ['home', 'bestseller', 'sale'], updated: '01 Dec 2026' },
      { name: 'URB-1499 XL', brand: 'UrbanNest', category: 'Home & Kitchen', mrp: '3,551', bestBuy: '3,522', qty: 0, tags: [], updated: '01 Dec 2026' },
      { name: 'AER-1498 256GB', brand: 'AeroFit', category: 'Sports', mrp: '4,749', bestBuy: '3,306', qty: 2, tags: [], updated: '01 Dec 2026' },
      { name: 'GRE-1497 Mini', brand: 'GreenLeaf', category: 'Home & Kitchen', mrp: '13,712', bestBuy: '10,651', qty: 5, tags: [], updated: '01 Dec 2026' },
      { name: 'NOV-1496 Black', brand: 'NovaTech', category: 'Computers', mrp: '1,026', bestBuy: '958', qty: 20, tags: ['home'], updated: '01 Dec 2026' }
    ];
    return `
      ${UI.pageHeader({
        title: 'Products',
        description: 'Your product catalogue (Existing Ping module preserved)',
        crumbs: [{ label: 'Ping Core' }, { label: 'Sales' }, { label: 'Products' }],
        actionsHtml: UI.btnPrimary({ label: 'Manage Senior Care Plans', icon: 'card_membership', onclick: "window.location.hash='#membership-plans'" })
      })}
      ${UI.dataTable({
        rows: sampleProducts,
        columns: [
          { label: 'NAME', key: 'name' },
          { label: 'BRAND', key: 'brand' },
          { label: 'CATEGORY', key: 'category' },
          { label: 'MRP', key: 'mrp' },
          { label: 'BEST BUY', key: 'bestBuy' },
          { label: 'QTY', key: 'qty' },
          { label: 'TAGS', render: (r) => r.tags.length ? r.tags.map((t) => `<span class="inline-block mr-1 rounded-full bg-light-surface-container px-2 py-0.5 text-label-sm">${UI.esc(t)}</span>`).join('') : '—' },
          { label: 'UPDATED', key: 'updated' }
        ]
      })}
    `;
  }

  function renderConsultations() {
    const D = window.SCData;
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'Physiotherapy Consultations & Sessions',
        description: 'Integrated Ping Physiotherapy visits linked directly to Senior Care Contact IDs.',
        crumbs: [{ label: 'Ping Core' }, { label: 'Operations' }, { label: 'Consultations' }]
      })}
      ${UI.dataTable({
        rows: D.pingConsultations,
        columns: [
          { label: 'ID', key: 'id' },
          { label: 'Contact ID', render: (r) => `<span class="font-mono text-light-primary">${UI.esc(r.contactId)}</span>` },
          { label: 'Member / Patient', key: 'patient' },
          { label: 'Specialist', key: 'specialist' },
          { label: 'Date & Time', render: (r) => `${r.date} ${r.time}` },
          { label: 'Clinical Focus', key: 'focus' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) }
        ]
      })}
    `;
  }

  function renderWhatsAppTemplates() {
    const D = window.SCData;
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'WhatsApp Templates',
        description: 'Ping messaging templates reused for Senior Care attendance alerts, care updates & renewal reminders.',
        crumbs: [{ label: 'Ping Core' }, { label: 'Engagement' }, { label: 'WhatsApp Templates' }]
      })}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        ${D.whatsappTemplates.map((t) => `
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <span class="font-mono text-mono-sm text-light-primary">${UI.esc(t.name)}</span>
              ${UI.statusBadge('Active')}
            </div>
            <div class="text-label-sm text-light-on-surface-variant">Category: ${UI.esc(t.category)}</div>
            <div class="rounded bg-emerald-50 border border-emerald-200 p-3 text-body-sm text-emerald-950">${UI.esc(t.preview)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderProfile() {
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'My Profile',
        description: 'Demo Owner · Thinkonic Ping Senior Care & Physiotherapy Workspace',
        crumbs: [{ label: 'Account' }, { label: 'My Profile' }]
      })}
      <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl max-w-xl flex flex-col gap-3 text-body-sm">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center font-headline font-bold text-lg">D</div>
          <div>
            <div class="font-headline text-headline-sm">Demo Owner</div>
            <div class="text-light-on-surface-variant">demo@flexicarephysio.test</div>
          </div>
        </div>
        <div class="pt-2 border-t border-light-outline-variant">Active Modules: <strong>Ping Core, Physiotherapy, Senior Care (14 Modules)</strong></div>
      </div>
    `;
  }

  return { renderContacts, renderProducts, renderConsultations, renderWhatsAppTemplates, renderProfile };
})();
