const ROLES = ['Owner', 'Admin', 'User'];
const PERM_LEVELS = ['none', 'read', 'write'];

const PERMISSION_GROUPS = [
  {
    group: 'General',
    modules: [
      { route: 'dashboard', label: 'Dashboard' },
      { route: 'reports', label: 'Reports' }
    ]
  },
  {
    group: 'Sales',
    modules: [
      { route: 'leads', label: 'Leads' },
      { route: 'contacts', label: 'Contacts' },
      { route: 'membership-plans', label: 'Membership Plans' },
      { route: 'memberships', label: 'Memberships' },
      { route: 'billing-payments', label: 'Billing & Payments' }
    ]
  },
  {
    group: 'Members',
    modules: [
      { route: 'member-directory', label: 'Member Directory' },
      { route: 'attendance', label: 'Attendance' },
      { route: 'health-records', label: 'Health Records' },
      { route: 'family-contacts', label: 'Family & Emergency Contacts' }
    ]
  },
  {
    group: 'Operations',
    modules: [
      { route: 'activities-timetable', label: 'Activities & Timetable' },
      { route: 'care-management', label: 'Care Management' },
      { route: 'diet-nutrition', label: 'Diet & Nutrition' },
      { route: 'room-bed-management', label: 'Room & Bed Management' },
      { route: 'visitor-management', label: 'Visitor Management' },
      { route: 'incident-management', label: 'Incident Management' },
      { route: 'consultations', label: 'Consultations' },
      { route: 'sessions', label: 'Sessions' },
      { route: 'expenses', label: 'Expenses' },
      { route: 'leaves', label: 'Leaves' },
      { route: 'documents', label: 'Documents' },
      { route: 'users', label: 'Users' },
      { route: 'deletions', label: 'Deletions' },
      { route: 'settings', label: 'Settings' }
    ]
  },
  {
    group: 'Engagement',
    modules: [
      { route: 'greetings', label: 'Greetings' },
      { route: 'campaigns', label: 'Campaigns' },
      { route: 'whatsapp-templates', label: 'WhatsApp Templates' },
      { route: 'conversations', label: 'Conversations' }
    ]
  }
];

const ALL_MODULE_ROUTES = PERMISSION_GROUPS.flatMap((g) => g.modules.map((m) => m.route));

const SENSITIVE_PERMISSIONS = [
  { key: 'contacts_sensitive', label: 'Contacts — Phone Numbers, Emails, Addresses & Tax/IDs' },
  { key: 'health_sensitive', label: 'Health Records & Clinical Notes' },
  { key: 'medical_docs_sensitive', label: 'Medical Documents & Diagnostic Reports' },
  { key: 'family_sensitive', label: 'Family & Emergency Contacts (Private Contact Info)' },
  { key: 'incidents_sensitive', label: 'Incident Records & Investigation Details' },
  { key: 'financial_sensitive', label: 'Financial Information (Invoices, Expenses, Salaries & Revenue)' }
];

function buildDefaultModulePermissions(role, overrides = {}) {
  const perms = {};
  ALL_MODULE_ROUTES.forEach((route) => {
    if (role === 'Owner') {
      perms[route] = 'write';
    } else if (role === 'Admin') {
      if (['users', 'settings'].includes(route)) perms[route] = 'none';
      else if (['deletions', 'whatsapp-templates', 'conversations'].includes(route)) perms[route] = 'read';
      else perms[route] = 'write';
    } else {
      perms[route] = 'none';
    }
  });
  return Object.assign(perms, overrides);
}

function buildDefaultSensitivePermissions(role, overrides = {}) {
  const s = {};
  SENSITIVE_PERMISSIONS.forEach((item) => {
    s[item.key] = role === 'Owner' || role === 'Admin' ? 'write' : 'none';
  });
  return Object.assign(s, overrides);
}

function hasModulePermission(user, route, requiredLevel = 'read') {
  if (!user || user.status !== 'Active') return false;
  if (user.role === 'Owner') return true;
  if (['ping-profile', 'help-support'].includes(route)) return true;

  const actual = (user.modulePermissions && user.modulePermissions[route]) || 'none';
  if (requiredLevel === 'read') return actual === 'read' || actual === 'write';
  if (requiredLevel === 'write') return actual === 'write';
  return false;
}

function hasSensitivePermission(user, key, requiredLevel = 'read') {
  if (!user || user.status !== 'Active') return false;
  if (user.role === 'Owner') return true;
  const actual = (user.sensitivePermissions && user.sensitivePermissions[key]) || 'none';
  if (requiredLevel === 'read') return actual === 'read' || actual === 'write';
  if (requiredLevel === 'write') return actual === 'write';
  return false;
}

module.exports = {
  ROLES,
  PERM_LEVELS,
  PERMISSION_GROUPS,
  ALL_MODULE_ROUTES,
  SENSITIVE_PERMISSIONS,
  buildDefaultModulePermissions,
  buildDefaultSensitivePermissions,
  hasModulePermission,
  hasSensitivePermission
};
