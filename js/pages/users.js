/**
 * USERS & ACCESS MANAGEMENT MODULE — Operations Section (#users & #settings)
 * Reuses Parent Ping Thinkonic user records & Contact IDs, extending module-level
 * permissions (Read / Read & Write / No Access) & Sensitive Information controls
 * across all 24 Senior Care navigation modules.
 */
window.SCUsers = (function () {
  const ROLES = ['Owner', 'Admin', 'User'];
  const STATUSES = ['Active', 'Inactive', 'Pending'];

  const state = {
    search: '',
    roleFilter: '',
    statusFilter: '',
    page: 1,
    pageSize: 8
  };

  function getActiveActor() {
    return window.SCData.getActiveUser();
  }

  function isOwnerActor() {
    return getActiveActor().role === 'Owner';
  }

  function canManageTargetUser(target) {
    const actor = getActiveActor();
    if (actor.role === 'Owner') return true;
    if (actor.role !== 'Admin') return false;
    // Admin cannot edit Owner or escalate/modify their own permissions
    if (target && (target.role === 'Owner' || target.userId === actor.userId)) return false;
    return true;
  }

  function countModuleAccess(u) {
    const perms = u.modulePermissions || {};
    let read = 0;
    let write = 0;
    let none = 0;
    window.SCData.PERMISSION_GROUPS.forEach((g) => {
      g.modules.forEach((m) => {
        const p = u.role === 'Owner' ? 'write' : (perms[m.route] || 'none');
        if (p === 'write') write += 1;
        else if (p === 'read') read += 1;
        else none += 1;
      });
    });
    return { totalModules: read + write + none, accessible: read + write, read, write, none };
  }

  /* =========================================================
   * 1. USERS LISTING PAGE
   * ========================================================= */
  function render() {
    const D = window.SCData;
    const UI = window.SCUI;
    const actor = getActiveActor();

    const filtered = D.systemUsers.filter((u) => {
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${u.fullName} ${u.email} ${u.employeeId || ''} ${u.department || ''} ${u.username || ''}`.toLowerCase().includes(q);
      const matchRole = !state.roleFilter || u.role === state.roleFilter;
      const matchSt = !state.statusFilter || u.status === state.statusFilter;
      return matchQ && matchRole && matchSt;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const ownerCount = D.systemUsers.filter((u) => u.role === 'Owner').length;
    const adminCount = D.systemUsers.filter((u) => u.role === 'Admin').length;
    const userCount = D.systemUsers.filter((u) => u.role === 'User').length;

    const columns = [
      {
        label: 'Name',
        render: (r) => `
          <button type="button" onclick="window.SCUsers.openUserDrawer('${UI.esc(r.userId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.fullName)}</button>
          <div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.designation || r.department || 'Staff')}${r.contactId ? ` · <span class="font-mono">${UI.esc(r.contactId)}</span>` : ''}</div>
        `
      },
      { label: 'Email', render: (r) => `<span class="text-body-sm">${UI.esc(r.email)}</span>` },
      { label: 'Role', render: (r) => `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${r.role === 'Owner' ? 'bg-light-primary text-white' : r.role === 'Admin' ? 'bg-light-primary-container text-light-primary' : 'bg-light-surface-container text-light-on-surface'}">${UI.esc(r.role)}</span>` },
      {
        label: 'Access',
        render: (r) => {
          const cnt = countModuleAccess(r);
          return `
            <button type="button" onclick="window.SCUsers.openUserDrawer('${UI.esc(r.userId)}')" class="text-left hover:underline">
              <strong class="tabular-nums">${cnt.accessible}</strong> <span class="text-light-on-surface-variant text-label-sm">/ ${cnt.totalModules} modules</span>
            </button>
          `;
        }
      },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => {
          const editable = canManageTargetUser(r);
          return `
            <div class="flex flex-wrap items-center gap-1 whitespace-nowrap">
              <button type="button" onclick="window.SCUsers.openUserDrawer('${UI.esc(r.userId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
              ${editable ? `
                <button type="button" onclick="window.SCUsers.openUserModal('${UI.esc(r.userId)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
                <button type="button" onclick="window.SCUsers.openUserModal('${UI.esc(r.userId)}', true)" class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">Manage Access</button>
                ${r.role !== 'Owner' ? `
                  <button type="button" onclick="window.SCUsers.toggleUserStatus('${UI.esc(r.userId)}')" class="px-2 py-1 rounded border ${r.status === 'Active' ? 'border-red-200 text-light-error' : 'border-emerald-200 text-emerald-700'} text-label-sm">
                    ${r.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                ` : ''}
              ` : ''}
            </div>
          `;
        }
      }
    ];

    const canCreate = isOwnerActor() || (actor.role === 'Admin' && window.SCApp.canWrite('users'));

    return `
      ${UI.pageHeader({
        title: 'Users',
        subtitle: 'Manage team members and their access.',
        description: 'Manage team members and their access.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Users' }],
        actionsHtml: `
          <div class="inline-flex items-center gap-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5">
            <span class="material-symbols-outlined text-[16px] text-light-primary">login</span>
            <span class="text-label-sm text-light-on-surface-variant">Session Preview:</span>
            <select aria-label="Switch Active Session User" onchange="window.SCUsers.switchPreviewSession(this.value)"
              class="border-0 bg-transparent p-0 pr-5 font-label text-label-sm font-semibold text-light-primary focus:ring-0 cursor-pointer">
              ${D.systemUsers.filter((u) => u.status === 'Active').map((u) => `
                <option value="${UI.esc(u.userId)}" ${u.userId === actor.userId ? 'selected' : ''}>${UI.esc(u.fullName)} (${UI.esc(u.role)})</option>
              `).join('')}
            </select>
          </div>
          ${canCreate ? UI.btnPrimary({ label: 'Add User', icon: 'person_add', onclick: 'window.SCUsers.openUserModal()' }) : ''}
        `
      })}

      <!-- 4 Clickable Role Summary Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'All Roles', value: D.systemUsers.length, icon: 'group', subtitle: 'Total registered users', tone: 'primary', onclick: "window.SCUsers.setRoleFilter('')" })}
        ${UI.kpiCard({ title: 'Owner', value: ownerCount, icon: 'verified_user', subtitle: 'Full system authority', tone: 'info', onclick: "window.SCUsers.setRoleFilter('Owner')" })}
        ${UI.kpiCard({ title: 'Admin', value: adminCount, icon: 'admin_panel_settings', subtitle: 'Configurable administrators', tone: 'success', onclick: "window.SCUsers.setRoleFilter('Admin')" })}
        ${UI.kpiCard({ title: 'User', value: userCount, icon: 'person', subtitle: 'Role-scoped team members', tone: 'neutral', onclick: "window.SCUsers.setRoleFilter('User')" })}
      </div>

      <!-- Search & Filter Bar with Search Button -->
      <form onsubmit="event.preventDefault(); window.SCUsers.triggerSearch();"
        class="w-full flex flex-wrap items-center gap-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-sm">
        <div class="flex-1 min-w-[220px] flex items-center gap-gutter-sm">
          <span class="material-symbols-outlined text-[18px] text-light-on-surface-variant">search</span>
          <input id="usr-search-input" type="search" value="${UI.esc(state.search)}" placeholder="Search by user name or email address..."
            class="w-full border-0 bg-transparent p-0 font-body text-body-sm text-light-on-surface focus:ring-0" />
        </div>
        <select id="usr-role-filter" class="rounded border border-light-outline-variant py-1.5 pl-2.5 pr-7 text-body-sm">
          <option value="">All Roles</option>
          ${ROLES.map((r) => `<option value="${r}" ${state.roleFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
        <select id="usr-status-filter" class="rounded border border-light-outline-variant py-1.5 pl-2.5 pr-7 text-body-sm">
          <option value="">All Statuses</option>
          ${STATUSES.map((s) => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        ${UI.btnSecondary({ label: 'Search', icon: 'search', type: 'submit' })}
        <span class="font-label text-label-sm text-light-on-surface-variant tabular-nums">${filtered.length} total users</span>
      </form>

      ${UI.dataTable({ showPagination: false, columns, rows })}

      <div class="flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
        <span>Showing ${filtered.length ? (state.page - 1) * state.pageSize + 1 : 0}–${Math.min(state.page * state.pageSize, filtered.length)} of ${filtered.length} users</span>
        <div class="flex items-center gap-1.5">
          <button type="button" ${state.page <= 1 ? 'disabled' : ''} onclick="window.SCUsers.setPage(${state.page - 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Prev</button>
          <span class="px-2">Page ${state.page} / ${totalPages}</span>
          <button type="button" ${state.page >= totalPages ? 'disabled' : ''} onclick="window.SCUsers.setPage(${state.page + 1})" class="px-2.5 py-1 rounded border border-light-outline-variant disabled:opacity-40">Next</button>
        </div>
      </div>
    `;
  }

  /* =========================================================
   * 2 & 3. ADD / EDIT USER FORM & MODULE PERMISSIONS MATRIX
   * ========================================================= */
  function openUserModal(userId = '', focusPerms = false) {
    const D = window.SCData;
    const UI = window.SCUI;
    const ex = userId ? D.systemUsers.find((u) => u.userId === userId) : null;

    if (ex && !canManageTargetUser(ex)) {
      return UI.toast('Permission Denied: Only Owner can modify Owner accounts or escalate Admin access.', 'error');
    }

    const defaultRole = ex?.role || 'User';
    const curPerms = ex?.modulePermissions || D.buildDefaultPerms(defaultRole);
    const curSens = ex?.sensitivePermissions || D.buildDefaultSensitive(defaultRole);
    const availContacts = D.contacts.filter((c) => (c.categories || []).some((cat) => ['Employee', 'Caregiver', 'Doctor / Medical Professional'].includes(cat)));
    const allowedRoles = isOwnerActor() ? ROLES : ['User'];

    const moduleRowsHtml = D.PERMISSION_GROUPS.map((grp) => `
      <div class="rounded border border-light-outline-variant overflow-hidden">
        <div class="bg-light-surface-container-low px-3 py-2 font-label text-label-sm uppercase text-light-on-surface-variant font-semibold border-b border-light-outline-variant">
          ${UI.esc(grp.group)}
        </div>
        <div class="divide-y divide-light-outline-variant/60">
          ${grp.modules.map((m) => {
            const p = defaultRole === 'Owner' ? 'write' : (curPerms[m.route] || 'none');
            return `
              <div class="grid grid-cols-12 items-center px-3 py-2 text-body-sm hover:bg-light-surface-container-low/50">
                <div class="col-span-6 font-medium text-light-on-surface">${UI.esc(m.label)}</div>
                <label class="col-span-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <input type="checkbox" data-mod-perm="read" data-route="${UI.esc(m.route)}" ${p === 'read' ? 'checked' : ''}
                    onchange="window.SCUsers._toggleExclusivePerm(this, '${UI.esc(m.route)}', 'read')"
                    class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  <span class="text-label-sm">Read</span>
                </label>
                <label class="col-span-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <input type="checkbox" data-mod-perm="write" data-route="${UI.esc(m.route)}" ${p === 'write' ? 'checked' : ''}
                    onchange="window.SCUsers._toggleExclusivePerm(this, '${UI.esc(m.route)}', 'write')"
                    class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  <span class="text-label-sm">Read &amp; Write</span>
                </label>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');

    const sensitiveHtml = D.SENSITIVE_PERMISSIONS.map((sp) => {
      const val = defaultRole === 'Owner' ? 'write' : (curSens[sp.key] || 'none');
      return `
        <div class="grid grid-cols-12 items-center px-3 py-2 text-body-sm border-b last:border-b-0 border-light-outline-variant/60">
          <div class="col-span-6 text-light-on-surface">${UI.esc(sp.label)}</div>
          <label class="col-span-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <input type="checkbox" data-sens-perm="read" data-sens="${UI.esc(sp.key)}" ${val === 'read' ? 'checked' : ''}
              onchange="window.SCUsers._toggleExclusiveSens(this, '${UI.esc(sp.key)}', 'read')"
              class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
            <span class="text-label-sm">Read</span>
          </label>
          <label class="col-span-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <input type="checkbox" data-sens-perm="write" data-sens="${UI.esc(sp.key)}" ${val === 'write' ? 'checked' : ''}
              onchange="window.SCUsers._toggleExclusiveSens(this, '${UI.esc(sp.key)}', 'write')"
              class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
            <span class="text-label-sm">Read &amp; Write</span>
          </label>
        </div>
      `;
    }).join('');

    UI.openModal({
      title: ex ? `Edit User & Permissions — ${ex.fullName}` : 'Add User',
      subtitle: 'Configure personal profile, secure invitation account, and granular module + sensitive-data permissions.',
      size: 'xl',
      bodyHtml: `
        <form id="usr-form" class="flex flex-col gap-gutter-lg">
          <!-- A. Personal Information -->
          <div class="rounded border border-light-outline-variant p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2 font-title text-title-md">Personal Information</div>
            ${!ex ? `
              <div class="sm:col-span-2">
                ${UI.selectInput({
                  id: 'uf-link-contact',
                  label: 'Prefill from Existing Employee / Contact (Prevents duplicate employee records)',
                  options: [{ value: '', label: 'Create new / unlinked profile' }, ...availContacts.map((c) => ({ value: c.contactId, label: `${c.name} (${c.contactId} · ${c.department})` }))]
                })}
              </div>
            ` : ''}
            ${UI.formInput({ id: 'uf-name', label: 'Full Name *', value: ex?.fullName || '', required: true })}
            ${UI.formInput({ id: 'uf-email', label: 'Email Address *', type: 'email', value: ex?.email || '', required: true })}
            ${UI.formInput({ id: 'uf-mobile', label: 'Mobile Number *', value: ex?.mobile || '', required: true })}
            ${UI.formInput({ id: 'uf-empid', label: 'Employee ID (Optional)', value: ex?.employeeId || '' })}
            ${UI.formInput({ id: 'uf-dept', label: 'Department *', value: ex?.department || 'Operations', required: true })}
            ${UI.formInput({ id: 'uf-desig', label: 'Designation *', value: ex?.designation || 'Care Coordinator', required: true })}
          </div>

          <!-- B. Account Information -->
          <div class="rounded border border-light-outline-variant p-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-3 font-title text-title-md">Account Information</div>
            ${UI.formInput({ id: 'uf-username', label: 'Username', value: ex?.username || '', placeholder: 'e.g., anjali.kulkarni' })}
            ${UI.selectInput({ id: 'uf-role', label: 'Role *', value: defaultRole, options: allowedRoles, required: true })}
            ${UI.selectInput({ id: 'uf-status', label: 'Account Status', value: ex?.status || 'Pending', options: STATUSES })}
            <div class="sm:col-span-3 rounded bg-sky-50 border border-sky-200 px-3 py-2 text-label-sm text-sky-900">
              Security policy: Passwords are never stored or displayed in plain text. New users receive a secure invitation / account setup link.
            </div>
          </div>

          <!-- C. Module Access -->
          <div id="uf-module-access-sec" class="flex flex-col gap-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="font-title text-title-md text-light-on-surface">Module Access</h3>
                <p class="text-body-sm text-light-on-surface-variant">Select which modules this user can access and their permission level.</p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button type="button" onclick="window.SCUsers._bulkPerms('read')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Select All Read</button>
                <button type="button" onclick="window.SCUsers._bulkPerms('write')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Select All Read &amp; Write</button>
                <button type="button" onclick="window.SCUsers._bulkPerms('none')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Clear All</button>
                <button type="button" onclick="window.SCUsers._applyRoleDefaults()" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary text-label-sm font-medium">Role Defaults</button>
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${moduleRowsHtml}</div>
          </div>

          <!-- D. Sensitive Information Permissions -->
          <div class="rounded border border-light-outline-variant overflow-hidden">
            <div class="bg-amber-50 px-3 py-2 border-b border-amber-200">
              <div class="font-title text-title-md text-amber-950">Sensitive Information Permissions</div>
              <div class="text-label-sm text-amber-900">Unchecked categories mask private phone numbers, emails, addresses, tax IDs &amp; clinical notes even when the module is accessible.</div>
            </div>
            <div>${sensitiveHtml}</div>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: ex ? 'Save Changes' : 'Create User', icon: 'check_circle', onclick: `window.SCUsers.saveUser('${UI.esc(userId)}')` })}
      `
    });

    setTimeout(() => {
      document.getElementById('uf-link-contact')?.addEventListener('change', (e) => {
        const c = D.contacts.find((x) => x.contactId === e.target.value);
        if (!c) return;
        document.getElementById('uf-name').value = c.name || '';
        document.getElementById('uf-email').value = c.email || '';
        document.getElementById('uf-mobile').value = c.mobile || '';
        document.getElementById('uf-empid').value = c.employeeMeta?.employeeId || '';
        document.getElementById('uf-dept').value = c.department || c.employeeMeta?.department || '';
        document.getElementById('uf-desig').value = c.employeeMeta?.designation || (c.categories || []).join(', ');
        document.getElementById('uf-username').value = (c.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
      });
      document.getElementById('uf-role')?.addEventListener('change', () => _applyRoleDefaults());
      if (focusPerms) document.getElementById('uf-module-access-sec')?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  }

  function _toggleExclusivePerm(el, route, mode) {
    if (el.checked) {
      const otherMode = mode === 'read' ? 'write' : 'read';
      const other = document.querySelector(`input[data-mod-perm="${otherMode}"][data-route="${route}"]`);
      if (other) other.checked = false;
    }
  }

  function _toggleExclusiveSens(el, key, mode) {
    if (el.checked) {
      const otherMode = mode === 'read' ? 'write' : 'read';
      const other = document.querySelector(`input[data-sens-perm="${otherMode}"][data-sens="${key}"]`);
      if (other) other.checked = false;
    }
  }

  function _bulkPerms(mode) {
    document.querySelectorAll('input[data-mod-perm]').forEach((cb) => {
      cb.checked = cb.getAttribute('data-mod-perm') === mode;
    });
  }

  function _applyRoleDefaults() {
    const D = window.SCData;
    const role = document.getElementById('uf-role')?.value || 'User';
    const defPerms = D.buildDefaultPerms(role);
    const defSens = D.buildDefaultSensitive(role);
    document.querySelectorAll('input[data-mod-perm]').forEach((cb) => {
      const r = cb.getAttribute('data-route');
      const m = cb.getAttribute('data-mod-perm');
      cb.checked = defPerms[r] === m;
    });
    document.querySelectorAll('input[data-sens-perm]').forEach((cb) => {
      const k = cb.getAttribute('data-sens');
      const m = cb.getAttribute('data-sens-perm');
      cb.checked = defSens[k] === m;
    });
  }

  function saveUser(userId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('usr-form');
    if (!form.reportValidity()) return;

    const fullName = document.getElementById('uf-name').value.trim();
    const email = document.getElementById('uf-email').value.trim();
    const mobile = document.getElementById('uf-mobile').value.trim();
    const employeeId = document.getElementById('uf-empid').value.trim();
    const department = document.getElementById('uf-dept').value.trim();
    const designation = document.getElementById('uf-desig').value.trim();
    const username = document.getElementById('uf-username').value.trim() || fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    const role = document.getElementById('uf-role').value;
    const status = document.getElementById('uf-status').value;

    if (role === 'Owner' && !isOwnerActor()) {
      return UI.toast('Privilege escalation blocked: only an Owner can assign Owner role.', 'error');
    }

    const dupEmail = D.systemUsers.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.userId !== userId);
    if (dupEmail) return UI.toast(`Email ${email} is already registered to ${dupEmail.userId}.`, 'error');

    const modulePermissions = {};
    D.PERMISSION_GROUPS.forEach((g) => {
      g.modules.forEach((m) => {
        if (role === 'Owner') {
          modulePermissions[m.route] = 'write';
        } else {
          const w = document.querySelector(`input[data-mod-perm="write"][data-route="${m.route}"]`)?.checked;
          const r = document.querySelector(`input[data-mod-perm="read"][data-route="${m.route}"]`)?.checked;
          modulePermissions[m.route] = w ? 'write' : (r ? 'read' : 'none');
        }
      });
    });

    const sensitivePermissions = {};
    D.SENSITIVE_PERMISSIONS.forEach((sp) => {
      if (role === 'Owner') {
        sensitivePermissions[sp.key] = 'write';
      } else {
        const w = document.querySelector(`input[data-sens-perm="write"][data-sens="${sp.key}"]`)?.checked;
        const r = document.querySelector(`input[data-sens-perm="read"][data-sens="${sp.key}"]`)?.checked;
        sensitivePermissions[sp.key] = w ? 'write' : (r ? 'read' : 'none');
      }
    });

    const actorName = getActiveActor().fullName;
    if (userId) {
      const ex = D.systemUsers.find((u) => u.userId === userId);
      if (!ex || !canManageTargetUser(ex)) return;
      Object.assign(ex, { fullName, email, mobile, employeeId, department, designation, username, role, systemRole: role, status, modulePermissions, sensitivePermissions });
      ex.auditTrail = ex.auditTrail || [];
      ex.auditTrail.unshift({ timestamp: `${D.TODAY} 16:52`, actor: actorName, action: 'Permissions & Profile Updated', details: `Role: ${role}, Status: ${status}, Accessible modules: ${countModuleAccess(ex).accessible}` });
      UI.toast(`Saved changes for ${fullName} (${userId})`);
    } else {
      const linkedCid = document.getElementById('uf-link-contact')?.value || '';
      const newUid = 'USR-' + String(11 + D.systemUsers.length);
      D.systemUsers.unshift({
        userId: newUid,
        contactId: linkedCid,
        fullName,
        email,
        mobile,
        employeeId,
        department,
        designation,
        username,
        role,
        systemRole: role,
        status,
        lastLogin: status === 'Pending' ? 'Never (Invite Sent)' : 'Active Session',
        inviteSentAt: D.TODAY,
        modulePermissions,
        sensitivePermissions,
        auditTrail: [{ timestamp: `${D.TODAY} 16:52`, actor: actorName, action: 'User Created & Invitation Sent', details: `Secure setup link sent to ${email} (${role})` }]
      });
      UI.toast(`Created user ${fullName} (${newUid}) & dispatched secure invitation link to ${email}`);
    }

    UI.closeModal();
    window.SCApp.refresh();
  }

  /* =========================================================
   * 7 & 8. USER DETAILS & ACCESS SUMMARY DRAWER
   * ========================================================= */
  function openUserDrawer(userId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const u = D.systemUsers.find((x) => x.userId === userId);
    if (!u) return;
    const cnt = countModuleAccess(u);
    const editable = canManageTargetUser(u);

    UI.openDrawer({
      title: `${u.fullName} (${u.userId})`,
      subtitle: `${u.role} · ${u.department} · ${u.email}`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <!-- User Information -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Role</span><strong>${UI.esc(u.role)}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Account Status</span>${UI.statusBadge(u.status)}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Employee ID</span>${UI.esc(u.employeeId || '—')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Mobile</span>${UI.esc(u.mobile || '—')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Department</span>${UI.esc(u.department || '—')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Designation</span>${UI.esc(u.designation || '—')}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Username</span><span class="font-mono">${UI.esc(u.username || '—')}</span></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Last Login</span>${UI.esc(u.lastLogin || '—')}</div>
          </div>

          <!-- Access Summary -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="rounded border border-light-outline-variant p-3"><span class="text-[11px] text-light-on-surface-variant block">Accessible Modules</span><strong class="text-headline-sm text-light-primary">${cnt.accessible}</strong> / ${cnt.totalModules}</div>
            <div class="rounded border border-light-outline-variant p-3"><span class="text-[11px] text-light-on-surface-variant block">Read Only</span><strong class="text-headline-sm text-sky-700">${cnt.read}</strong></div>
            <div class="rounded border border-light-outline-variant p-3"><span class="text-[11px] text-light-on-surface-variant block">Read &amp; Write</span><strong class="text-headline-sm text-emerald-700">${cnt.write}</strong></div>
            <div class="rounded border border-light-outline-variant p-3"><span class="text-[11px] text-light-on-surface-variant block">No Access</span><strong class="text-headline-sm text-light-on-surface-variant">${cnt.none}</strong></div>
          </div>

          <!-- Permissions Breakdown -->
          <div class="rounded border border-light-outline-variant p-3">
            <div class="font-title text-title-md mb-2">Granted Module Permissions</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${D.PERMISSION_GROUPS.map((g) => `
                <div class="rounded bg-light-surface-container-low p-2.5">
                  <div class="font-label text-label-sm uppercase text-light-on-surface-variant mb-1">${UI.esc(g.group)}</div>
                  <div class="flex flex-col gap-1">
                    ${g.modules.map((m) => {
                      const p = u.role === 'Owner' ? 'write' : (u.modulePermissions?.[m.route] || 'none');
                      return `<div class="flex justify-between text-[12px]"><span>${UI.esc(m.label)}</span><strong class="${p === 'write' ? 'text-emerald-700' : p === 'read' ? 'text-sky-700' : 'text-light-outline'}">${p === 'write' ? 'Read & Write' : p === 'read' ? 'Read' : 'No Access'}</strong></div>`;
                    }).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Management Actions -->
          <div class="flex flex-wrap gap-2">
            ${u.status === 'Active' ? UI.btnPrimary({ label: 'Test Preview as This User', icon: 'login', onclick: `window.SCUI.closeDrawer(); window.SCUsers.switchPreviewSession('${UI.esc(u.userId)}')` }) : ''}
            ${editable ? UI.btnSecondary({ label: 'Resend Invitation', icon: 'mail', onclick: `window.SCUsers.sendInviteAction('${UI.esc(u.userId)}', 'Invitation')` }) : ''}
            ${editable ? UI.btnSecondary({ label: 'Reset Password Link', icon: 'lock_reset', onclick: `window.SCUsers.sendInviteAction('${UI.esc(u.userId)}', 'Password Reset')` }) : ''}
          </div>

          <!-- Audit Trail -->
          <div>
            <h4 class="font-title text-title-md mb-2">Permission &amp; Security Audit History</h4>
            <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
              ${(u.auditTrail || []).map((a) => `
                <div class="p-2.5 flex justify-between gap-2">
                  <div><strong>${UI.esc(a.action)}</strong> by ${UI.esc(a.actor)} — ${UI.esc(a.details || '')}</div>
                  <span class="font-mono text-[11px] text-light-on-surface-variant shrink-0">${UI.esc(a.timestamp)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        ${editable ? UI.btnSecondary({ label: 'Edit User / Manage Access', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCUsers.openUserModal('${UI.esc(u.userId)}')` }) : ''}
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
      `
    });
  }

  function toggleUserStatus(userId) {
    const D = window.SCData;
    const u = D.systemUsers.find((x) => x.userId === userId);
    if (!u || !canManageTargetUser(u) || u.role === 'Owner') return;
    const next = u.status === 'Active' ? 'Inactive' : 'Active';
    window.SCUI.confirmDialog({
      title: `${next === 'Inactive' ? 'Deactivate' : 'Activate'} ${u.fullName}?`,
      message: next === 'Inactive'
        ? 'Deactivating revokes module login access while preserving historical operational & audit records.'
        : 'Reactivating restores access according to configured module permissions.',
      confirmLabel: next === 'Inactive' ? 'Deactivate' : 'Activate',
      tone: next === 'Inactive' ? 'danger' : 'primary',
      onConfirm: () => {
        u.status = next;
        u.auditTrail = u.auditTrail || [];
        u.auditTrail.unshift({ timestamp: `${D.TODAY} 16:53`, actor: getActiveActor().fullName, action: `Account ${next}`, details: 'Historical operational logs preserved' });
        window.SCUI.toast(`${u.fullName} is now ${next}`);
        window.SCApp.refresh();
      }
    });
  }

  function sendInviteAction(userId, kind) {
    const D = window.SCData;
    const u = D.systemUsers.find((x) => x.userId === userId);
    if (!u) return;
    u.auditTrail = u.auditTrail || [];
    u.auditTrail.unshift({ timestamp: `${D.TODAY} 16:54`, actor: getActiveActor().fullName, action: `${kind} Link Dispatched`, details: `Secure ${kind.toLowerCase()} link sent to ${u.email}` });
    window.SCUI.toast(`Sent secure ${kind.toLowerCase()} link to ${u.email}`);
    openUserDrawer(userId);
  }

  function switchPreviewSession(userId) {
    const D = window.SCData;
    D.setActiveUser(userId);
    const u = D.getActiveUser();
    window.SCUI.toast(`Previewing Workspace as ${u.fullName} (${u.role})`);
    window.SCApp.refresh();
  }

  function renderSettings() {
    const D = window.SCData;
    const UI = window.SCUI;
    return `
      ${UI.pageHeader({
        title: 'Settings',
        description: 'Facility security policy, password invitation defaults & Senior Care module configuration.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Settings' }],
        actionsHtml: UI.btnPrimary({ label: 'Manage Users', icon: 'manage_accounts', onclick: "window.location.hash='#users'" })
      })}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-2">
          <h3 class="font-headline text-title-md">Authentication &amp; Invitation Policy</h3>
          <p class="text-body-sm text-light-on-surface-variant">All new users receive a time-bound secure invitation link. Plain-text passwords are never stored or displayed.</p>
          <div class="mt-2">${UI.statusBadge('Active')} Enforced via Parent Ping Authentication Boundary</div>
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-2">
          <h3 class="font-headline text-title-md">Active Users Summary</h3>
          <p class="text-body-sm text-light-on-surface-variant">${D.systemUsers.filter((u) => u.status === 'Active').length} active users · ${D.systemUsers.filter((u) => u.status === 'Pending').length} pending invitations.</p>
          <div class="mt-2">${UI.btnSecondary({ label: 'Open Users & Permissions', onclick: "window.location.hash='#users'" })}</div>
        </article>
        <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-3 md:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-headline text-title-md">Backend API &amp; Supabase Health (Phase 1)</h3>
              <p class="text-body-sm text-light-on-surface-variant">Test Express backend reachability and Supabase connectivity from localhost or GitHub Codespaces.</p>
            </div>
            ${UI.btnPrimary({ label: 'Test /api/health', icon: 'health_and_safety', onclick: 'window.SCUsers.testBackendHealth()' })}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="sc-api-base-url" type="url" value="${UI.esc(window.SCApi?.getBaseUrl() || 'http://localhost:3000/api')}"
              placeholder="http://localhost:3000/api or https://<codespace>-3000.app.github.dev/api"
              class="flex-1 min-w-[260px] rounded border border-light-outline bg-light-surface-container-lowest px-3 py-1.5 text-body-sm font-mono" />
            ${UI.btnSecondary({ label: 'Save API URL', onclick: 'window.SCUsers.saveApiBaseUrl()' })}
          </div>
          <div id="sc-health-result" class="text-label-sm text-light-on-surface-variant">Not tested in this browser session yet.</div>
        </article>
      </div>
    `;
  }

  function bindEvents() {
    const s = document.getElementById('usr-search-input');
    const r = document.getElementById('usr-role-filter');
    const st = document.getElementById('usr-status-filter');
    if (s) s.addEventListener('input', (e) => { state.search = e.target.value; state.page = 1; window.SCApp.refresh({ focusId: 'usr-search-input' }); });
    if (r) r.addEventListener('change', (e) => { state.roleFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
    if (st) st.addEventListener('change', (e) => { state.statusFilter = e.target.value; state.page = 1; window.SCApp.refresh(); });
  }

  return {
    render,
    renderSettings,
    bindEvents,
    setRoleFilter: (r) => { state.roleFilter = r; state.page = 1; window.SCApp.refresh(); },
    setPage: (p) => { state.page = p; window.SCApp.refresh(); },
    triggerSearch: () => { state.page = 1; window.SCApp.refresh(); },
    openUserModal,
    _toggleExclusivePerm,
    _toggleExclusiveSens,
    _bulkPerms,
    _applyRoleDefaults,
    saveUser,
    openUserDrawer,
    toggleUserStatus,
    sendInviteAction,
    switchPreviewSession,
    saveApiBaseUrl: () => {
      const val = document.getElementById('sc-api-base-url')?.value || '';
      const saved = window.SCApi?.setBaseUrl(val);
      window.SCUI.toast(`API URL set to ${saved}`);
    },
    testBackendHealth: async () => {
      const box = document.getElementById('sc-health-result');
      const inputVal = document.getElementById('sc-api-base-url')?.value;
      if (inputVal && window.SCApi) window.SCApi.setBaseUrl(inputVal);
      if (box) box.textContent = 'Checking backend health...';
      try {
        const res = await window.SCApi.checkHealth();
        const db = res.payload?.data?.database || {};
        const okText = `HTTP ${res.status} (${res.url}) — DB connected: ${Boolean(db.connected)}, status: ${db.status || 'unknown'}, tables: ${db.tablesDiscovered ?? 0}${db.latencyMs != null ? `, latency: ${db.latencyMs}ms` : ''}`;
        if (box) box.innerHTML = `<span class="${res.ok ? 'text-light-success font-medium' : 'text-light-warning font-medium'}">${window.SCUI.esc(okText)}</span>`;
      } catch (err) {
        if (box) box.innerHTML = `<span class="text-light-error font-medium">Connection failed: ${window.SCUI.esc(err.message)}</span>`;
      }
    }
  };
})();
