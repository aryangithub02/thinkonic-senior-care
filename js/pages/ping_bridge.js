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

  const PROFILE_SECTIONS = [
    { key: 'personal', label: 'Personal details', subtitle: 'Name, family details, contact numbers and ID numbers (PF and ESIC forms ask for these)' },
    { key: 'dates', label: 'Key dates', subtitle: 'Birth date, employment milestones and important anniversary dates' },
    { key: 'address', label: 'Address', subtitle: 'Current residential address and permanent communication address' },
    { key: 'education', label: 'Education', subtitle: 'Academic qualifications, certifications and training history' },
    { key: 'emergency', label: 'Emergency contact', subtitle: 'Primary and alternate contacts to reach in case of an emergency' },
    { key: 'nominees', label: 'Nominees', subtitle: 'Nominee details for statutory benefits, insurance and welfare records' },
    { key: 'bank', label: 'Bank and tax', subtitle: 'Salary bank account, IFSC, UAN/PF and tax declaration details' },
    { key: 'documents', label: 'Documents', subtitle: 'Personal identity proofs, tax cards and onboarding files' }
  ];

  let activeProfileTab = 'personal';

  function ensureUserProfile(u) {
    if (!u) return null;
    if (!u.profileDetails) {
      const parts = String(u.fullName || 'Demo Owner').trim().split(/\s+/);
      const firstName = parts[0] || '';
      const lastName = parts.slice(1).join(' ') || '';
      const linkedContact = u.contactId ? window.SCData.contacts.find((c) => c.contactId === u.contactId) : null;
      u.profileDetails = {
        personal: {
          firstName,
          lastName,
          gender: linkedContact?.gender || '',
          maritalStatus: '',
          guardianName: '',
          phone: u.userId === 'USR-00' ? '919067645865' : (u.mobile || ''),
          altPhone: linkedContact?.altMobile || '',
          email: u.email || '',
          pan: '',
          aadhaar: '',
          esicNumber: ''
        },
        dates: {
          dob: linkedContact?.dob || '',
          joiningDate: linkedContact?.employeeMeta?.joiningDate || '',
          anniversaryDate: '',
          confirmationDate: '',
          retirementDate: ''
        },
        address: {
          currentAddress: linkedContact?.address || '',
          city: linkedContact?.city || '',
          state: linkedContact?.state || '',
          country: linkedContact?.country || '',
          pinCode: linkedContact?.pinCode || '',
          permanentAddress: ''
        },
        education: {
          qualification: linkedContact?.caregiverMeta?.qualification || '',
          institution: '',
          passingYear: '',
          specialization: linkedContact?.doctorMeta?.specialization || ''
        },
        emergency: {
          contactName: '',
          relationship: '',
          phone: '',
          altPhone: '',
          address: ''
        },
        nominees: {
          nomineeName: '',
          relationship: '',
          dob: '',
          sharePercent: '',
          phone: ''
        },
        bank: {
          accountHolder: u.fullName || '',
          bankName: '',
          accountNumber: '',
          ifsc: '',
          branch: '',
          uan: '',
          taxRegime: ''
        },
        documents: (linkedContact?.documents || []).map((d, idx) => ({
          id: `PDOC-${idx + 1}`,
          name: d.title || d.name || 'Document',
          category: d.category || 'Identity',
          uploadedAt: d.date || window.SCData.TODAY
        }))
      };
    }
    return u.profileDetails;
  }

  function getProfileFieldDefs(tabKey) {
    const map = {
      personal: [
        { key: 'firstName', label: 'First name', type: 'text' },
        { key: 'lastName', label: 'Last name', type: 'text' },
        { key: 'gender', label: 'Gender', type: 'select', options: ['', 'Male', 'Female', 'Other'] },
        { key: 'maritalStatus', label: 'Marital status', type: 'select', options: ['', 'Single', 'Married', 'Widowed', 'Separated'] },
        { key: 'guardianName', label: "Father's / spouse's name", type: 'text' },
        { key: 'phone', label: 'Phone', type: 'text' },
        { key: 'altPhone', label: 'Alternate phone', type: 'text' },
        { key: 'email', label: 'Email', type: 'email' },
        { key: 'pan', label: 'PAN', type: 'text' },
        { key: 'aadhaar', label: 'Aadhaar', type: 'text' },
        { key: 'esicNumber', label: 'ESIC number', type: 'text' }
      ],
      dates: [
        { key: 'dob', label: 'Date of birth', type: 'date' },
        { key: 'joiningDate', label: 'Joining date', type: 'date' },
        { key: 'anniversaryDate', label: 'Marriage anniversary', type: 'date' },
        { key: 'confirmationDate', label: 'Confirmation date', type: 'date' },
        { key: 'retirementDate', label: 'Retirement date', type: 'date' }
      ],
      address: [
        { key: 'currentAddress', label: 'Current address', type: 'text' },
        { key: 'city', label: 'City', type: 'text' },
        { key: 'state', label: 'State', type: 'text' },
        { key: 'country', label: 'Country', type: 'text' },
        { key: 'pinCode', label: 'PIN code', type: 'text' },
        { key: 'permanentAddress', label: 'Permanent address', type: 'text' }
      ],
      education: [
        { key: 'qualification', label: 'Highest qualification', type: 'text' },
        { key: 'institution', label: 'Institution / University', type: 'text' },
        { key: 'passingYear', label: 'Year of passing', type: 'text' },
        { key: 'specialization', label: 'Specialization / Certification', type: 'text' }
      ],
      emergency: [
        { key: 'contactName', label: 'Contact name', type: 'text' },
        { key: 'relationship', label: 'Relationship', type: 'text' },
        { key: 'phone', label: 'Phone', type: 'text' },
        { key: 'altPhone', label: 'Alternate phone', type: 'text' },
        { key: 'address', label: 'Address', type: 'text' }
      ],
      nominees: [
        { key: 'nomineeName', label: 'Nominee name', type: 'text' },
        { key: 'relationship', label: 'Relationship', type: 'text' },
        { key: 'dob', label: 'Date of birth', type: 'date' },
        { key: 'sharePercent', label: 'Share (%)', type: 'text' },
        { key: 'phone', label: 'Nominee phone', type: 'text' }
      ],
      bank: [
        { key: 'accountHolder', label: 'Account holder name', type: 'text' },
        { key: 'bankName', label: 'Bank name', type: 'text' },
        { key: 'accountNumber', label: 'Account number', type: 'text' },
        { key: 'ifsc', label: 'IFSC code', type: 'text' },
        { key: 'branch', label: 'Branch', type: 'text' },
        { key: 'uan', label: 'UAN / PF number', type: 'text' },
        { key: 'taxRegime', label: 'Tax regime', type: 'select', options: ['', 'New Tax Regime', 'Old Tax Regime'] }
      ]
    };
    return map[tabKey] || [];
  }

  function renderProfile() {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.getActiveUser();
    const profile = ensureUserProfile(u);
    const activeSec = PROFILE_SECTIONS.find((s) => s.key === activeProfileTab) || PROFILE_SECTIONS[0];

    let contentHtml = '';
    if (activeProfileTab === 'documents') {
      const docs = profile.documents || [];
      contentHtml = `
        <div class="flex flex-col gap-3">
          ${docs.length ? `
            <div class="rounded border border-light-outline-variant divide-y divide-light-outline-variant">
              ${docs.map((d) => `
                <div class="px-4 py-3 flex items-center justify-between gap-3 text-body-sm">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="material-symbols-outlined text-[18px] text-light-primary">description</span>
                    <div class="min-w-0">
                      <div class="font-medium text-light-on-surface truncate">${UI.esc(d.name)}</div>
                      <div class="text-label-sm text-light-on-surface-variant">${UI.esc(d.category)} · Uploaded ${UI.esc(d.uploadedAt)}</div>
                    </div>
                  </div>
                  <button type="button" onclick="window.SCPingBridge.removeProfileDoc('${UI.esc(d.id)}')" class="text-label-sm text-light-error hover:underline shrink-0">Remove</button>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="py-8 text-body-sm text-light-on-surface-variant">No personal documents uploaded yet. Click the edit icon above to add a document.</div>
          `}
        </div>
      `;
    } else {
      const fields = getProfileFieldDefs(activeProfileTab);
      const dataObj = profile[activeProfileTab] || {};
      contentHtml = `
        <dl class="flex flex-col gap-3.5 max-w-2xl">
          ${fields.map((f) => {
            const val = String(dataObj[f.key] ?? '').trim();
            return `
              <div class="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-baseline gap-1 sm:gap-4 text-body-sm">
                <dt class="text-light-on-surface-variant">${UI.esc(f.label)}</dt>
                <dd class="text-light-on-surface font-normal">${val ? UI.esc(val) : '-'}</dd>
              </div>
            `;
          }).join('')}
        </dl>
      `;
    }

    return `
      <header class="mb-2">
        <h1 class="font-headline text-headline-lg text-light-on-surface">My profile</h1>
      </header>

      <div class="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col md:flex-row min-h-[460px]">
        <!-- Left Profile Section Rail -->
        <nav aria-label="Profile Sections" class="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-light-outline-variant p-3 flex md:flex-col gap-1 overflow-x-auto bg-light-surface-container-lowest">
          ${PROFILE_SECTIONS.map((sec) => {
            const active = sec.key === activeProfileTab;
            return `
              <button type="button" onclick="window.SCPingBridge.setProfileTab('${sec.key}')"
                class="text-left px-3 py-2 rounded font-body text-body-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-light-primary-container text-light-primary font-medium'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }">
                ${UI.esc(sec.label)}
              </button>
            `;
          }).join('')}
        </nav>

        <!-- Right Detail Panel -->
        <div class="flex-1 p-6 md:p-8">
          <div class="flex items-center gap-2 mb-1">
            <h2 class="font-headline text-title-md text-light-on-surface font-semibold">${UI.esc(activeSec.label)}</h2>
            <button type="button" onclick="window.SCPingBridge.openEditProfileModal('${activeSec.key}')"
              aria-label="Edit ${UI.esc(activeSec.label)}" title="Edit ${UI.esc(activeSec.label)}"
              class="inline-flex items-center justify-center w-6 h-6 rounded hover:bg-light-primary-container text-light-primary transition-colors">
              <span class="material-symbols-outlined text-[16px]">edit</span>
            </button>
          </div>
          <p class="font-body text-body-sm text-light-on-surface-variant mb-6">${UI.esc(activeSec.subtitle)}</p>

          ${contentHtml}
        </div>
      </div>
    `;
  }

  function openEditProfileModal(tabKey) {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.getActiveUser();
    const profile = ensureUserProfile(u);
    const sec = PROFILE_SECTIONS.find((s) => s.key === tabKey) || PROFILE_SECTIONS[0];

    if (tabKey === 'documents') {
      return UI.openModal({
        title: 'Add Personal Document',
        subtitle: 'Attach identity proofs, bank proofs, or certificates to your profile.',
        size: 'sm',
        bodyHtml: `
          <form id="prof-doc-form" onsubmit="return false;" class="flex flex-col gap-gutter-md">
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Document Name *</label>
              <input id="pdoc-name" type="text" required placeholder="e.g. PAN Card Copy"
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
            </div>
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Category</label>
              <select id="pdoc-cat" class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">
                <option value="Identity">Identity</option>
                <option value="Bank / Tax">Bank / Tax</option>
                <option value="Education">Education</option>
                <option value="Employment">Employment</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Select File (Optional)</label>
              <input id="pdoc-file" type="file" onchange="var f=this.files&&this.files[0]; if(f && !document.getElementById('pdoc-name').value){document.getElementById('pdoc-name').value=f.name;}"
                class="text-label-sm w-full" />
            </div>
          </form>
        `,
        footerHtml: `
          ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
          ${UI.btnPrimary({ label: 'Save Document', icon: 'check', onclick: 'window.SCPingBridge.saveProfileDoc()' })}
        `
      });
    }

    const fields = getProfileFieldDefs(tabKey);
    const dataObj = profile[tabKey] || {};
    UI.openModal({
      title: `Edit ${sec.label}`,
      subtitle: sec.subtitle,
      size: 'md',
      bodyHtml: `
        <form id="prof-edit-form" onsubmit="return false;" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${fields.map((f) => {
            const val = dataObj[f.key] ?? '';
            if (f.type === 'select') {
              return `
                <div>
                  <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">${UI.esc(f.label)}</label>
                  <select id="pf-${UI.esc(f.key)}" class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">
                    ${f.options.map((opt) => `<option value="${UI.esc(opt)}" ${opt === val ? 'selected' : ''}>${opt ? UI.esc(opt) : '-- Select --'}</option>`).join('')}
                  </select>
                </div>
              `;
            }
            return `
              <div>
                <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">${UI.esc(f.label)}</label>
                <input id="pf-${UI.esc(f.key)}" type="${UI.esc(f.type)}" value="${UI.esc(val)}"
                  class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              </div>
            `;
          }).join('')}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Changes', icon: 'check', onclick: `window.SCPingBridge.saveProfileSection('${sec.key}')` })}
      `
    });
  }

  function saveProfileSection(tabKey) {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.getActiveUser();
    const profile = ensureUserProfile(u);
    const fields = getProfileFieldDefs(tabKey);
    profile[tabKey] = profile[tabKey] || {};
    fields.forEach((f) => {
      const el = document.getElementById(`pf-${f.key}`);
      if (el) profile[tabKey][f.key] = el.value.trim();
    });

    if (tabKey === 'personal') {
      const fn = profile.personal.firstName || '';
      const ln = profile.personal.lastName || '';
      const combined = `${fn} ${ln}`.trim();
      if (combined) u.fullName = combined;
      if (profile.personal.phone) u.mobile = profile.personal.phone;
      if (profile.personal.email) u.email = profile.personal.email;
    }

    UI.closeModal();
    UI.toast('Profile updated');
    window.SCApp.refresh();
  }

  function saveProfileDoc() {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.getActiveUser();
    const profile = ensureUserProfile(u);
    const name = document.getElementById('pdoc-name')?.value.trim();
    const category = document.getElementById('pdoc-cat')?.value || 'Identity';
    if (!name) return UI.toast('Please enter a Document Name.', 'warning');
    profile.documents = profile.documents || [];
    profile.documents.unshift({
      id: 'PDOC-' + Math.floor(100 + Math.random() * 900),
      name,
      category,
      uploadedAt: D.TODAY
    });
    UI.closeModal();
    UI.toast('Document added to profile');
    window.SCApp.refresh();
  }

  function removeProfileDoc(docId) {
    const u = window.SCData.getActiveUser();
    const profile = ensureUserProfile(u);
    profile.documents = (profile.documents || []).filter((d) => d.id !== docId);
    window.SCUI.toast('Document removed');
    window.SCApp.refresh();
  }

  function renderHelpSupport() {
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'Help & Support',
        description: 'Reach the team or browse our knowledge base.'
      })}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg max-w-4xl">
        <!-- Knowledge Base -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]">menu_book</span>
              </div>
              <h2 class="font-headline text-title-md text-light-on-surface font-semibold">Knowledge Base</h2>
            </div>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Browse our guides, tutorials, and FAQs for quick answers and how-to instructions.
            </p>
          </div>
          <div>
            <a href="https://pocketsaas.tawk.help/" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-lg hover:opacity-95 transition-opacity">
              <span class="material-symbols-outlined text-[18px]">menu_book</span>
              <span>Visit Knowledge Base</span>
            </a>
          </div>
        </article>

        <!-- Email Support -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]">mail</span>
              </div>
              <h2 class="font-headline text-title-md text-light-on-surface font-semibold">Email Support</h2>
            </div>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Email our support team — we typically respond within 24 hours.
            </p>
          </div>
          <div>
            <a href="mailto:support@thinkonic.com"
              class="inline-flex items-center justify-center gap-2 rounded border border-light-primary/40 bg-light-surface-container-lowest text-light-primary px-4 py-2 font-label text-label-lg hover:bg-light-primary-container transition-colors">
              <span class="material-symbols-outlined text-[18px]">mail</span>
              <span>support@thinkonic.com</span>
            </a>
          </div>
        </article>

        <!-- Phone Support -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]">call</span>
              </div>
              <h2 class="font-headline text-title-md text-light-on-surface font-semibold">Phone Support</h2>
            </div>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Call us during business hours (Mon–Fri, 9 AM – 6 PM IST).
            </p>
          </div>
          <div>
            <a href="tel:+917276053993"
              class="inline-flex items-center justify-center gap-2 rounded border border-light-primary/40 bg-light-surface-container-lowest text-light-primary px-4 py-2 font-label text-label-lg hover:bg-light-primary-container transition-colors tabular-nums">
              <span class="material-symbols-outlined text-[18px]">call</span>
              <span>+91 72760 53993</span>
            </a>
          </div>
        </article>

        <!-- Live Chat -->
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]">chat_bubble_outline</span>
              </div>
              <h2 class="font-headline text-title-md text-light-on-surface font-semibold">Live Chat</h2>
            </div>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Get instant help via live chat. Our support team is available in real time.
            </p>
          </div>
          <div>
            <button type="button" onclick="window.SCPingBridge.openLiveChatModal()"
              class="inline-flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-lg hover:opacity-95 transition-opacity">
              <span class="material-symbols-outlined text-[18px]">chat_bubble_outline</span>
              <span>Start Live Chat</span>
            </button>
          </div>
        </article>
      </div>
    `;
  }

  function openLiveChatModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.getActiveUser();
    UI.openModal({
      title: 'Thinkonic Live Support Chat',
      subtitle: 'Connect with Thinkonic Support or browse the Knowledge Base.',
      size: 'sm',
      bodyHtml: `
        <form id="sc-live-chat-form" onsubmit="return false;" class="flex flex-col gap-gutter-md">
          <div class="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-label-sm text-light-on-surface-variant">
            Signed in as <strong class="text-light-on-surface">${UI.esc(u.fullName)}</strong> (${UI.esc(u.email)})
          </div>
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Topic</label>
            <select id="sc-chat-topic" class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">
              <option value="Senior Care Module Query">Senior Care Module Query</option>
              <option value="Billing &amp; Memberships">Billing &amp; Memberships</option>
              <option value="Users &amp; Permissions">Users &amp; Permissions</option>
              <option value="Technical Assistance">Technical Assistance</option>
            </select>
          </div>
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Message *</label>
            <textarea id="sc-chat-msg" rows="3" placeholder="How can our support team help you today?"
              class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm"></textarea>
          </div>
          <a href="https://pocketsaas.tawk.help/" target="_blank" rel="noopener noreferrer" class="text-label-sm text-light-primary hover:underline">
            Open Help Center (pocketsaas.tawk.help) →
          </a>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Send Message', icon: 'send', onclick: 'window.SCPingBridge.submitLiveChat()' })}
      `
    });
  }

  function submitLiveChat() {
    const msg = document.getElementById('sc-chat-msg')?.value.trim();
    if (!msg) return window.SCUI.toast('Please enter your support message.', 'warning');
    window.SCUI.closeModal();
    window.SCUI.toast('Support message queued for Thinkonic Live Chat (support@thinkonic.com)');
  }

  return {
    renderContacts,
    renderProducts,
    renderConsultations,
    renderWhatsAppTemplates,
    renderProfile,
    renderHelpSupport,
    openLiveChatModal,
    submitLiveChat,
    setProfileTab: (tab) => { activeProfileTab = tab; window.SCApp.refresh(); },
    openEditProfileModal,
    saveProfileSection,
    saveProfileDoc,
    removeProfileDoc
  };
})();
