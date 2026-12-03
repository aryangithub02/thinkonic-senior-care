/**
 * Centralized Mock Data for Ping — Senior Care Module
 * Sample UI Prototype Data — clearly separated from backend production storage.
 * Every Senior Care member links directly to a centralized Ping Contact ID (CNT-xxxx).
 */
window.SCData = (function () {
  function formatYMD(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getToday() {
    return formatYMD(new Date());
  }

  function shiftDays(days, baseYmd = '') {
    const dt = baseYmd ? new Date(`${baseYmd}T00:00:00`) : new Date();
    dt.setDate(dt.getDate() + Number(days || 0));
    return formatYMD(dt);
  }

  function formatDisplayTimestamp(dt = new Date()) {
    const day = String(dt.getDate()).padStart(2, '0');
    const mon = dt.toLocaleString('en-GB', { month: 'short' });
    const year = dt.getFullYear();
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${day} ${mon} ${year}, ${hh}:${mm}`;
  }

  const TODAY = getToday();

  // Complete Grouped Module Permission Registry (Section 3)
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

  const SENSITIVE_PERMISSIONS = [
    { key: 'contacts_sensitive', label: 'Contacts — Phone Numbers, Emails, Addresses & Tax/IDs' },
    { key: 'health_sensitive', label: 'Health Records & Clinical Notes' },
    { key: 'medical_docs_sensitive', label: 'Medical Documents & Diagnostic Reports' },
    { key: 'family_sensitive', label: 'Family & Emergency Contacts (Private Contact Info)' },
    { key: 'incidents_sensitive', label: 'Incident Records & Investigation Details' },
    { key: 'financial_sensitive', label: 'Financial Information (Invoices, Expenses, Salaries & Revenue)' }
  ];

  function buildDefaultPerms(role, overrides = {}) {
    const perms = {};
    PERMISSION_GROUPS.forEach((g) => {
      g.modules.forEach((m) => {
        if (role === 'Owner') perms[m.route] = 'write';
        else if (role === 'Admin') {
          if (['users', 'settings'].includes(m.route)) perms[m.route] = 'none';
          else if (['deletions', 'whatsapp-templates', 'conversations'].includes(m.route)) perms[m.route] = 'read';
          else perms[m.route] = 'write';
        } else perms[m.route] = 'none';
      });
    });
    return Object.assign(perms, overrides);
  }

  function buildDefaultSensitive(role, overrides = {}) {
    const s = {};
    SENSITIVE_PERMISSIONS.forEach((item) => {
      if (role === 'Owner') s[item.key] = 'write';
      else if (role === 'Admin') s[item.key] = 'write';
      else s[item.key] = 'none';
    });
    return Object.assign(s, overrides);
  }

  let activeUserId = 'USR-00';

  const staff = [
    { id: 'USR-01', name: 'Dr. Meera Deshmukh', role: 'Senior Care Physician', department: 'Medical', phone: '+91 98201 11201', shift: '08:00 - 16:00' },
    { id: 'USR-02', name: 'Anjali Kulkarni', role: 'Lead Care Coordinator', department: 'Caregiving', phone: '+91 98201 11202', shift: '07:30 - 16:30' },
    { id: 'USR-03', name: 'Rohan Joshi', role: 'Physiotherapist', department: 'Physiotherapy', phone: '+91 98201 11203', shift: '09:00 - 18:00' },
    { id: 'USR-04', name: 'Sunita Pawar', role: 'Senior Caregiver', department: 'Caregiving', phone: '+91 98201 11204', shift: '07:00 - 15:00' },
    { id: 'USR-05', name: 'Vikram Nair', role: 'Activity & Yoga Instructor', department: 'Recreation', phone: '+91 98201 11205', shift: '07:00 - 14:00' },
    { id: 'USR-06', name: 'Kavita Sharma', role: 'Clinical Nutritionist', department: 'Diet & Kitchen', phone: '+91 98201 11206', shift: '08:00 - 16:00' },
    { id: 'USR-07', name: 'Prakash Sawant', role: 'Caregiver (Night)', department: 'Caregiving', phone: '+91 98201 11207', shift: '20:00 - 08:00' },
    { id: 'USR-08', name: 'Neha Patwardhan', role: 'Admissions & Sales Counselor', department: 'Sales', phone: '+91 98201 11208', shift: '09:30 - 18:30' }
  ];

  // Unified Parent Ping System Users (Linked via contactId — No plain-text passwords stored)
  const systemUsers = [
    {
      userId: 'USR-00', contactId: '', fullName: 'Demo Owner', email: 'demo@flexicarephysio.test', mobile: '+91 98201 11200',
      employeeId: 'OWN-001', department: 'Administration', designation: 'Facility Owner', username: 'demo.owner',
      role: 'Owner', systemRole: 'Owner', status: 'Active', lastLogin: `${TODAY} 08:45`, inviteSentAt: '2026-01-01',
      modulePermissions: buildDefaultPerms('Owner'),
      sensitivePermissions: buildDefaultSensitive('Owner'),
      auditTrail: [{ timestamp: '2026-01-01 09:00', actor: 'System', action: 'Owner Account Provisioned', details: 'Full module & administration access' }]
    },
    {
      userId: 'USR-01', contactId: 'CNT-1017', fullName: 'Dr. Meera Deshmukh', email: 'dr.meera@thinkonic.in', mobile: '+91 98201 11201',
      employeeId: 'EMP-001', department: 'Medical', designation: 'Senior Care Physician', username: 'meera.deshmukh',
      role: 'Admin', systemRole: 'Doctor / Clinical Admin', status: 'Active', lastLogin: `${TODAY} 09:05`, inviteSentAt: '2026-01-01',
      modulePermissions: buildDefaultPerms('Admin', { users: 'read', settings: 'none', expenses: 'read' }),
      sensitivePermissions: buildDefaultSensitive('Admin', { financial_sensitive: 'read' }),
      auditTrail: [{ timestamp: '2026-01-01 09:30', actor: 'Demo Owner', action: 'Role & Permissions Set', details: 'Assigned Admin role with clinical write access' }]
    },
    {
      userId: 'USR-02', contactId: 'CNT-1019', fullName: 'Anjali Kulkarni', email: 'anjali.k@thinkonic.in', mobile: '+91 98201 11202',
      employeeId: 'EMP-002', department: 'Caregiving', designation: 'Lead Care Coordinator', username: 'anjali.kulkarni',
      role: 'User', systemRole: 'Care Coordinator', status: 'Active', lastLogin: `${TODAY} 08:15`, inviteSentAt: '2026-01-02',
      modulePermissions: buildDefaultPerms('User', {
        dashboard: 'read', 'member-directory': 'read', attendance: 'write', 'health-records': 'read',
        'family-contacts': 'read', 'activities-timetable': 'write', 'care-management': 'write',
        'diet-nutrition': 'write', 'room-bed-management': 'read', 'visitor-management': 'write',
        'incident-management': 'write', leaves: 'write', documents: 'read'
      }),
      sensitivePermissions: buildDefaultSensitive('User', { health_sensitive: 'read', family_sensitive: 'read', incidents_sensitive: 'write' }),
      auditTrail: [{ timestamp: '2026-01-02 10:00', actor: 'Demo Owner', action: 'User Invited & Activated', details: 'Care operations access granted (no financial or user admin access)' }]
    },
    {
      userId: 'USR-08', contactId: 'CNT-1021', fullName: 'Neha Patwardhan', email: 'neha.p@thinkonic.in', mobile: '+91 98201 11208',
      employeeId: 'EMP-008', department: 'Sales', designation: 'Admissions & Sales Counselor', username: 'neha.patwardhan',
      role: 'User', systemRole: 'Admissions & Sales', status: 'Active', lastLogin: `${TODAY} 09:40`, inviteSentAt: '2026-01-05',
      modulePermissions: buildDefaultPerms('User', {
        dashboard: 'read', leads: 'write', contacts: 'write', 'membership-plans': 'read',
        memberships: 'write', 'billing-payments': 'write', 'member-directory': 'read', documents: 'write', leaves: 'write'
      }),
      sensitivePermissions: buildDefaultSensitive('User', { contacts_sensitive: 'write', financial_sensitive: 'read' }),
      auditTrail: [{ timestamp: '2026-01-05 11:00', actor: 'Demo Owner', action: 'User Invited & Activated', details: 'Sales & Admissions permissions assigned' }]
    },
    {
      userId: 'USR-09', contactId: 'CNT-1025', fullName: 'Vikram Nair', email: 'vikram.nair@thinkonic.in', mobile: '+91 98201 11205',
      employeeId: 'EMP-005', department: 'Recreation', designation: 'Activity & Yoga Instructor', username: 'vikram.nair',
      role: 'User', systemRole: 'Instructor', status: 'Pending', lastLogin: 'Never (Invite Pending)', inviteSentAt: TODAY,
      modulePermissions: buildDefaultPerms('User', {
        dashboard: 'read', 'activities-timetable': 'write', sessions: 'read', leaves: 'write'
      }),
      sensitivePermissions: buildDefaultSensitive('User'),
      auditTrail: [{ timestamp: `${TODAY} 10:15`, actor: 'Demo Owner', action: 'Invitation Sent', details: 'Pending password setup link' }]
    },
    {
      userId: 'USR-10', contactId: 'CNT-1027', fullName: 'Kavita Sharma', email: 'kavita.s@thinkonic.in', mobile: '+91 98201 11206',
      employeeId: 'EMP-006', department: 'Diet & Kitchen', designation: 'Clinical Nutritionist', username: 'kavita.sharma',
      role: 'User', systemRole: 'Nutritionist', status: 'Inactive', lastLogin: shiftDays(-12), inviteSentAt: '2026-01-20',
      modulePermissions: buildDefaultPerms('User', {
        dashboard: 'read', 'diet-nutrition': 'write', 'member-directory': 'read'
      }),
      sensitivePermissions: buildDefaultSensitive('User'),
      auditTrail: [{ timestamp: `${shiftDays(-5)} 17:00`, actor: 'Demo Owner', action: 'Account Deactivated', details: 'Preserved historical audit & meal tracking logs' }]
    }
  ];

  function getActiveUser() {
    return systemUsers.find((u) => u.userId === activeUserId) || systemUsers[0];
  }

  function setActiveUser(userId) {
    const found = systemUsers.find((u) => u.userId === userId);
    if (found) activeUserId = found.userId;
  }

  function getModulePerm(route) {
    const u = getActiveUser();
    if (!u || u.status !== 'Active') return 'none';
    if (u.role === 'Owner') return 'write';
    if (route === 'ping-profile' || route === 'help-support') return 'write';
    if (route === 'ping-consultations') return u.modulePermissions?.consultations || 'none';
    if (route === 'ping-contacts') return u.modulePermissions?.contacts || 'none';
    return (u.modulePermissions && u.modulePermissions[route]) || 'none';
  }

  function getSensitivePerm(key) {
    const u = getActiveUser();
    if (!u || u.status !== 'Active') return 'none';
    if (u.role === 'Owner') return 'write';
    return (u.sensitivePermissions && u.sensitivePermissions[key]) || 'none';
  }

  const currentUser = {
    get userId() { return getActiveUser().userId; },
    get fullName() { return getActiveUser().fullName; },
    get firstName() { return getActiveUser().fullName.split(' ')[0]; },
    get email() { return getActiveUser().email; },
    get role() { return getActiveUser().role; }
  };

  // Centralized Ping Contacts (Single source of truth for Senior Care, Family, Staff, Doctors, Visitors, Vendors, Leads)
  const contacts = [
    {
      contactId: 'CNT-1001', firstName: 'Raghavendra', middleName: '', lastName: 'Rao', name: 'Raghavendra Rao',
      mobile: '+91 98112 34001', altMobile: '', email: 'raghav.rao@example.in', age: 74, gender: 'Male', dob: '1952-04-14', bloodGroup: 'B+',
      address: '402 Gulmohar Residency, Kothrud', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411038',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-101 (Self)', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Neha Patwardhan', createdAt: '2026-06-12',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Siddharth Rao (CNT-1015)', specialNotes: 'Diabetic; knee support during walking.' },
      relationships: [{ contactId: 'CNT-1015', name: 'Siddharth Rao', relation: 'Son', isPrimary: true, isEmergency: true }],
      documents: [{ title: 'Aadhaar KYC', category: 'Identity', accessLevel: 'Standard', date: '2026-06-12' }],
      notes: 'Active morning yoga attendee.', internalRemarks: 'Prefers vegetarian low-GI lunch.',
      activityLog: [{ timestamp: '2026-11-15 10:00', action: 'Membership Upgraded', details: 'Upgraded to Monthly Day Care Gold' }, { timestamp: '2026-06-12 09:30', action: 'Contact Created', details: 'Registered via Doctor Referral' }]
    },
    {
      contactId: 'CNT-1002', firstName: 'Sushila', middleName: '', lastName: 'Gokhale', name: 'Sushila Gokhale',
      mobile: '+91 98112 34002', altMobile: '', email: 'sushila.g@example.in', age: 71, gender: 'Female', dob: '1955-08-22', bloodGroup: 'O+',
      address: '18 Prabhat Road, Deccan', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-102 (Self)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-08-05',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Pranav Gokhale (+91 98500 77112)', specialNotes: 'Hypertension; morning BP check.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: [{ timestamp: '2026-08-05 11:00', action: 'Contact Created', details: 'Walk-in registration' }]
    },
    {
      contactId: 'CNT-1003', firstName: 'Harishchandra', middleName: '', lastName: 'Mehta', name: 'Harishchandra Mehta',
      mobile: '+91 98112 34003', altMobile: '', email: 'harish.mehta@example.in', age: 79, gender: 'Male', dob: '1947-11-03', bloodGroup: 'A+',
      address: 'B-12 Sapphire Enclave, Baner', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411045',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-103 (Self)', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy', 'Guest House'], createdBy: 'Demo Owner', createdAt: '2026-09-19',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Kiran Mehta (CNT-1016)', specialNotes: 'Post-hip replacement; walker support.' },
      relationships: [{ contactId: 'CNT-1016', name: 'Kiran Mehta', relation: 'Daughter', isPrimary: true, isEmergency: true }],
      documents: [{ title: 'Hip Replacement Discharge Summary', category: 'Medical', accessLevel: 'Restricted', date: '2026-10-08' }],
      notes: '', internalRemarks: '', activityLog: [{ timestamp: '2026-09-19 10:15', action: 'Contact Created', details: 'Linked across Physio & Guest House' }]
    },
    {
      contactId: 'CNT-1004', firstName: 'Kamala', middleName: '', lastName: 'Iyer', name: 'Kamala Iyer',
      mobile: '+91 98112 34004', altMobile: '', email: 'kamala.iyer@example.in', age: 68, gender: 'Female', dob: '1958-01-29', bloodGroup: 'AB+',
      address: '704 Silver Oak, Aundh', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411007',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-104 (Self)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-10-14',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Ramesh Iyer (+91 98220 11223)', specialNotes: 'Mild vertigo' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1005', firstName: 'Dattatraya', middleName: '', lastName: 'Kulkarni', name: 'Dattatraya Kulkarni',
      mobile: '+91 98112 34005', altMobile: '', email: 'datta.k@example.in', age: 82, gender: 'Male', dob: '1944-06-18', bloodGroup: 'O-',
      address: 'Room 201, Thinkonic Residential Wing', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Residential', associatedEntity: 'SCM-105 (R-201-A)', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Anjali Kulkarni', createdAt: '2026-05-02',
      seniorMeta: { careType: 'Residential', emergencyContact: 'Milind Kulkarni (+91 97654 88101)', specialNotes: 'Early dementia; 24x7 supervision.' },
      relationships: [], documents: [{ title: 'Guardian Consent Form', category: 'Consent', accessLevel: 'Standard', date: '2026-05-05' }],
      notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1006', firstName: 'Vasudha', middleName: '', lastName: 'Chitale', name: 'Vasudha Chitale',
      mobile: '+91 98112 34006', altMobile: '', email: 'vasudha.c@example.in', age: 76, gender: 'Female', dob: '1950-09-10', bloodGroup: 'B-',
      address: 'Room 102, Thinkonic Residential Wing', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Residential', associatedEntity: 'SCM-106 (R-102-A)', status: 'Active',
      servicesUsed: ['Senior Care', 'Guest House'], createdBy: 'Neha Patwardhan', createdAt: '2026-10-27',
      seniorMeta: { careType: 'Residential', emergencyContact: 'Shruti Paranjape (+91 98220 99881)', specialNotes: 'Lactose intolerant.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1007', firstName: 'Mohanlal', middleName: '', lastName: 'Verma', name: 'Mohanlal Verma',
      mobile: '+91 98112 34007', altMobile: '', email: 'mohan.verma@example.in', age: 73, gender: 'Male', dob: '1953-03-08', bloodGroup: 'A-',
      address: '22 Park View, Shivajinagar', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411005',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-107', status: 'Inactive',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-11-04',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Rohit Verma', specialNotes: 'Membership expired.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1008', firstName: 'Nalini', middleName: '', lastName: 'Banerjee', name: 'Nalini Banerjee',
      mobile: '+91 98112 34008', altMobile: '', email: 'nalini.b@example.in', age: 77, gender: 'Female', dob: '1949-12-15', bloodGroup: 'O+',
      address: 'Room 204, Thinkonic Residential Wing', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Residential', associatedEntity: 'SCM-108 (R-204-A)', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Anjali Kulkarni', createdAt: '2026-11-18',
      seniorMeta: { careType: 'Residential', emergencyContact: 'Subrata Banerjee', specialNotes: 'Post-stroke swallow monitoring.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1009', firstName: 'Arvind', middleName: '', lastName: 'Deshpande', name: 'Arvind Deshpande',
      mobile: '+91 98112 34009', altMobile: '', email: 'arvind.d@example.in', age: 69, gender: 'Male', dob: '1957-07-19', bloodGroup: 'B+',
      address: '9 Lotus Court, Karve Nagar', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411052',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-109', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-11-28',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Meera Deshpande', specialNotes: 'Temporarily suspended.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1010', firstName: 'Padmavati', middleName: '', lastName: 'Nair', name: 'Padmavati Nair',
      mobile: '+91 98112 34010', altMobile: '', email: 'padma.nair@example.in', age: 80, gender: 'Female', dob: '1946-02-25', bloodGroup: 'A+',
      address: 'Room 104, Thinkonic Residential Wing', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Residential', associatedEntity: 'SCM-110 (R-104-A)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-12-01',
      seniorMeta: { careType: 'Residential', emergencyContact: 'Vikram Nair (CNT-1005)', specialNotes: 'Evening eye drops.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1011', firstName: 'Bhalchandra', middleName: '', lastName: 'Patwardhan', name: 'Bhalchandra Patwardhan',
      mobile: '+91 98112 34011', altMobile: '', email: 'bhal.p@example.in', age: 75, gender: 'Male', dob: '1951-10-05', bloodGroup: 'O+',
      address: '14 Anandvan Society, Pashan', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411021',
      categories: ['Lead / Prospective Customer'], department: 'Sales', associatedEntity: 'LD-301 (Qualified)', status: 'Active',
      servicesUsed: ['Physiotherapy'], createdBy: 'Neha Patwardhan', createdAt: '2026-11-28',
      relationships: [], documents: [], notes: 'Attends physiotherapy; prospective Day Care Gold member.', internalRemarks: '',
      activityLog: [{ timestamp: '2026-11-28 14:00', action: 'Lead Created', details: 'Enquired for Monthly Day Care Gold (LD-301)' }]
    },
    {
      contactId: 'CNT-1012', firstName: 'Sarojini', middleName: '', lastName: 'Kapoor', name: 'Sarojini Kapoor',
      mobile: '+91 98112 34012', altMobile: '', email: 'sarojini.k@example.in', age: 72, gender: 'Female', dob: '1954-05-12', bloodGroup: 'A+',
      address: '305 Crestwood Apt, Koregaon Park', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411001',
      categories: ['Lead / Prospective Customer', 'Senior Citizen'], department: 'Residential', associatedEntity: 'LD-302 / MEM-2012', status: 'Active',
      servicesUsed: ['Guest House', 'Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-11-30',
      seniorMeta: { careType: 'Residential', emergencyContact: 'Ananya Kapoor', specialNotes: 'Upcoming Jan 2027 short stay' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1013', firstName: 'Chandrakant', middleName: '', lastName: 'Joshi', name: 'Chandrakant Joshi',
      mobile: '+91 98112 34013', altMobile: '', email: 'chandra.j@example.in', age: 72, gender: 'Male', dob: '1954-04-11', bloodGroup: 'O+',
      address: '11 Bhandarkar Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-111 (MEM-2011)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-12-02',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Rajeshwari Joshi (CNT-1022)', specialNotes: 'Chair yoga preferred.' },
      relationships: [{ contactId: 'CNT-1022', name: 'Rajeshwari Joshi', relation: 'Spouse', isPrimary: true, isEmergency: true }],
      documents: [], notes: 'Converted from LD-305.', internalRemarks: '', activityLog: [{ timestamp: '2026-12-02 10:15', action: 'Converted to Member', details: 'Enrolled in Monthly Day Care Standard' }]
    },
    {
      contactId: 'CNT-1014', firstName: 'Leela', middleName: '', lastName: 'Deshmukh', name: 'Leela Deshmukh',
      mobile: '+91 98112 34014', altMobile: '', email: 'leela.d@example.in', age: 75, gender: 'Female', dob: '1951-03-19', bloodGroup: 'A+',
      address: '45 Mayur Colony, Kothrud', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411038',
      categories: ['Senior Citizen'], department: 'Day Care', associatedEntity: 'SCM-112 (Cancelled)', status: 'Inactive',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-07-14',
      seniorMeta: { careType: 'Day Care', emergencyContact: 'Sandeep Deshmukh', specialNotes: 'Trial completed.' },
      relationships: [], documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1015', firstName: 'Siddharth', middleName: '', lastName: 'Rao', name: 'Siddharth Rao',
      mobile: '+91 98231 55001', altMobile: '+91 98231 55002', email: 'siddharth.rao@example.in', age: 45, gender: 'Male', dob: '1981-02-10', bloodGroup: 'B+',
      address: '402 Gulmohar Residency, Kothrud', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411038',
      categories: ['Family Member', 'Guardian'], department: '—', associatedEntity: 'Raghavendra Rao (CNT-1001)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-06-12',
      familyMeta: { relationship: 'Son', seniorContactId: 'CNT-1001', seniorName: 'Raghavendra Rao', isPrimary: true, isEmergency: true, consentDetails: 'Authorized legal guardian & medical decision maker' },
      relationships: [{ contactId: 'CNT-1001', name: 'Raghavendra Rao', relation: 'Father', isPrimary: true, isEmergency: false }],
      documents: [{ title: 'Signed Guardian Authorization', category: 'Consent', accessLevel: 'Standard', date: '2026-06-12' }],
      notes: 'Receives daily WhatsApp check-in alerts.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1016', firstName: 'Kiran', middleName: '', lastName: 'Mehta', name: 'Kiran Mehta',
      mobile: '+91 98811 22334', altMobile: '+91 98811 22335', email: 'kiran.mehta@example.in', age: 49, gender: 'Female', dob: '1977-09-14', bloodGroup: 'A+',
      address: 'B-12 Sapphire Enclave, Baner', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411045',
      categories: ['Family Member', 'Guardian', 'Visitor'], department: '—', associatedEntity: 'Harishchandra Mehta (CNT-1003)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Demo Owner', createdAt: '2026-09-19',
      familyMeta: { relationship: 'Daughter', seniorContactId: 'CNT-1003', seniorName: 'Harishchandra Mehta', isPrimary: true, isEmergency: true, consentDetails: 'Primary emergency contact & pick-up authorization' },
      visitorMeta: { visitorCategory: 'Family Visitor', organization: '', seniorContactId: 'CNT-1003' },
      relationships: [{ contactId: 'CNT-1003', name: 'Harishchandra Mehta', relation: 'Father', isPrimary: true, isEmergency: false }],
      documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1017', firstName: 'Meera', middleName: '', lastName: 'Deshmukh', name: 'Dr. Meera Deshmukh',
      mobile: '+91 98201 11201', altMobile: '', email: 'dr.meera@thinkonic.in', age: 44, gender: 'Female', dob: '1982-06-02', bloodGroup: 'O+',
      address: '210 Senapati Bapat Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411016',
      categories: ['Doctor / Medical Professional', 'Employee'], department: 'Medical', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Demo Owner', createdAt: '2026-01-01',
      employeeMeta: { employeeId: 'EMP-001', designation: 'Senior Care Physician', department: 'Medical', joiningDate: '2025-04-01', employmentType: 'Full-time', reportingManager: 'Demo Owner', workEmail: 'dr.meera@thinkonic.in', workPhone: '+91 98201 11201', status: 'Active' },
      doctorMeta: { specialization: 'Geriatric Medicine', regNo: 'MMC-2009-44812', hospital: 'Thinkonic & Sahyadri Clinic', associatedSeniors: 'CNT-1001, CNT-1002, CNT-1005, CNT-1008' },
      documents: [{ title: 'MMC Medical Registration Certificate', category: 'Employment', accessLevel: 'Restricted', date: '2025-04-01' }],
      relationships: [], notes: 'Linked to System User USR-01.', internalRemarks: '', activityLog: [{ timestamp: '2026-01-01 09:00', action: 'User Account Linked', details: 'Linked to system user USR-01' }]
    },
    {
      contactId: 'CNT-1018', firstName: 'Arvind', middleName: '', lastName: 'Kelkar', name: 'Dr. Arvind Kelkar',
      mobile: '+91 98230 55411', altMobile: '', email: 'dr.kelkar@jupiter.example.in', age: 52, gender: 'Male', dob: '1974-11-22', bloodGroup: 'A+',
      address: 'Jupiter Hospital, Baner', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411045',
      categories: ['Doctor / Medical Professional'], department: 'Orthopedics (External)', associatedEntity: 'Jupiter Hospital', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Dr. Meera Deshmukh', createdAt: '2026-09-22',
      doctorMeta: { specialization: 'Orthopedic Surgeon', regNo: 'MMC-2001-19820', hospital: 'Jupiter Hospital, Baner', associatedSeniors: 'CNT-1003 (Harishchandra Mehta)' },
      relationships: [], documents: [], notes: 'External consulting orthopedic for CNT-1003.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1019', firstName: 'Anjali', middleName: '', lastName: 'Kulkarni', name: 'Anjali Kulkarni',
      mobile: '+91 98201 11202', altMobile: '', email: 'anjali.k@thinkonic.in', age: 38, gender: 'Female', dob: '1988-03-17', bloodGroup: 'B+',
      address: '14 Law College Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Employee', 'Caregiver', 'Family Member'], department: 'Caregiving', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Demo Owner', createdAt: '2026-01-02',
      employeeMeta: { employeeId: 'EMP-002', designation: 'Lead Care Coordinator', department: 'Caregiving', joiningDate: '2025-05-10', employmentType: 'Full-time', reportingManager: 'Dr. Meera Deshmukh', workEmail: 'anjali.k@thinkonic.in', workPhone: '+91 98201 11202', status: 'Active' },
      caregiverMeta: { caregiverId: 'CG-002', qualification: 'B.Sc Nursing & Geriatric Care', experience: '9 Years', department: 'Caregiving', shift: '07:30 - 16:30', supervisor: 'Dr. Meera Deshmukh', status: 'Active' },
      familyMeta: { relationship: 'Niece (Local Emergency Contact)', seniorContactId: 'CNT-1005', seniorName: 'Dattatraya Kulkarni', isPrimary: false, isEmergency: true, consentDetails: 'Secondary local emergency contact' },
      documents: [{ title: 'Nursing Council Verification', category: 'Employment', accessLevel: 'Restricted', date: '2025-05-10' }],
      relationships: [{ contactId: 'CNT-1005', name: 'Dattatraya Kulkarni', relation: 'Uncle (Resident)', isPrimary: false, isEmergency: true }],
      notes: 'Multi-role contact: Employee, Caregiver, and Secondary Emergency Contact.', internalRemarks: 'Linked to USR-02.', activityLog: []
    },
    {
      contactId: 'CNT-1020', firstName: 'Sunita', middleName: '', lastName: 'Pawar', name: 'Sunita Pawar',
      mobile: '+91 98201 11204', altMobile: '', email: 'sunita.pawar@thinkonic.in', age: 34, gender: 'Female', dob: '1992-07-08', bloodGroup: 'O+',
      address: '88 Warje Malwadi', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411058',
      categories: ['Employee', 'Caregiver'], department: 'Caregiving', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Anjali Kulkarni', createdAt: '2026-02-14',
      employeeMeta: { employeeId: 'EMP-004', designation: 'Senior Caregiver', department: 'Caregiving', joiningDate: '2026-02-14', employmentType: 'Full-time', reportingManager: 'Anjali Kulkarni', workEmail: 'sunita.pawar@thinkonic.in', workPhone: '+91 98201 11204', status: 'Active' },
      caregiverMeta: { caregiverId: 'CG-004', qualification: 'Certified Geriatric Care Assistant', experience: '6 Years', department: 'Caregiving', shift: '07:00 - 15:00', supervisor: 'Anjali Kulkarni', status: 'Active' },
      documents: [{ title: 'Police Verification & ID', category: 'Employment', accessLevel: 'Restricted', date: '2026-02-14' }],
      relationships: [], notes: 'Employee contact WITHOUT system login account (Care tasks assigned via Care Management).', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1021', firstName: 'Neha', middleName: '', lastName: 'Patwardhan', name: 'Neha Patwardhan',
      mobile: '+91 98201 11208', altMobile: '', email: 'neha.p@thinkonic.in', age: 31, gender: 'Female', dob: '1995-12-04', bloodGroup: 'AB+',
      address: '27 Karve Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Employee'], department: 'Sales', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Demo Owner', createdAt: '2026-01-05',
      employeeMeta: { employeeId: 'EMP-008', designation: 'Admissions & Sales Counselor', department: 'Sales', joiningDate: '2026-01-05', employmentType: 'Full-time', reportingManager: 'Demo Owner', workEmail: 'neha.p@thinkonic.in', workPhone: '+91 98201 11208', status: 'Active' },
      documents: [], relationships: [], notes: 'Linked to System User USR-08.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1022', firstName: 'Rajeshwari', middleName: '', lastName: 'Joshi', name: 'Rajeshwari Joshi',
      mobile: '+91 98229 44100', altMobile: '', email: 'rajeshwari.j@example.in', age: 67, gender: 'Female', dob: '1959-05-20', bloodGroup: 'O+',
      address: '11 Bhandarkar Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Visitor', 'Family Member'], department: '—', associatedEntity: 'Chandrakant Joshi (CNT-1013)', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Neha Patwardhan', createdAt: '2026-12-02',
      familyMeta: { relationship: 'Spouse', seniorContactId: 'CNT-1013', seniorName: 'Chandrakant Joshi', isPrimary: true, isEmergency: true, consentDetails: 'Spouse & primary pick-up' },
      visitorMeta: { visitorCategory: 'Family Visitor', organization: '', seniorContactId: 'CNT-1013' },
      relationships: [{ contactId: 'CNT-1013', name: 'Chandrakant Joshi', relation: 'Husband', isPrimary: true, isEmergency: false }],
      documents: [], notes: '', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1023', firstName: 'Ramesh', middleName: '', lastName: 'Bhosale', name: 'Sahyadri NutriFoods Pvt Ltd',
      mobile: '+91 98221 77001', altMobile: '', email: 'orders@sahyadrinutri.in', age: null, gender: 'Other', dob: '', bloodGroup: '',
      address: 'Plot 14, Market Yard, Gultekdi', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411037',
      categories: ['Vendor'], department: 'Diet & Kitchen', associatedEntity: 'Sahyadri NutriFoods Pvt Ltd', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Kavita Sharma', createdAt: '2026-11-10',
      vendorMeta: { companyName: 'Sahyadri NutriFoods Pvt Ltd', vendorCategory: 'Fresh Produce & Dairy-Free Supplies', contactPerson: 'Ramesh Bhosale', businessPhone: '+91 98221 77001', businessEmail: 'orders@sahyadrinutri.in', businessAddress: 'Plot 14, Market Yard, Gultekdi, Pune' },
      relationships: [], documents: [{ title: 'FSSAI Vendor Certificate', category: 'Other', accessLevel: 'Standard', date: '2026-11-10' }],
      notes: 'Daily morning organic vegetable & millet supplier.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1024', firstName: 'Pradeep', middleName: '', lastName: 'Shinde', name: 'MedEquip Care Supplies',
      mobile: '+91 98900 33119', altMobile: '', email: 'support@medequip.in', age: null, gender: 'Other', dob: '', bloodGroup: '',
      address: '302 Tilak Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411030',
      categories: ['Vendor', 'Other'], department: 'Operations', associatedEntity: 'MedEquip Care Supplies', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Dr. Meera Deshmukh', createdAt: '2026-11-22',
      vendorMeta: { companyName: 'MedEquip Care Supplies', vendorCategory: 'Mobility & Medical Beds', contactPerson: 'Pradeep Shinde', businessPhone: '+91 98900 33119', businessEmail: 'support@medequip.in', businessAddress: '302 Tilak Road, Pune' },
      relationships: [], documents: [], notes: 'Walkers, semi-fowler beds & grab rail vendor.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1025', firstName: 'Vikram', middleName: '', lastName: 'Nair', name: 'Vikram Nair',
      mobile: '+91 98201 11205', altMobile: '', email: 'vikram.nair@thinkonic.in', age: 36, gender: 'Male', dob: '1990-02-14', bloodGroup: 'O+',
      address: '15 Paud Road, Kothrud', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411038',
      categories: ['Employee'], department: 'Recreation', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Demo Owner', createdAt: '2026-01-10',
      employeeMeta: { employeeId: 'EMP-005', designation: 'Activity & Yoga Instructor', department: 'Recreation', joiningDate: '2026-01-10', employmentType: 'Full-time', reportingManager: 'Anjali Kulkarni', workEmail: 'vikram.nair@thinkonic.in', workPhone: '+91 98201 11205', status: 'Active' },
      documents: [{ title: 'Certified Senior Yoga Instructor Credential', category: 'Employment', accessLevel: 'Standard', date: '2026-01-10' }],
      relationships: [], notes: 'Leads daily Chair Yoga, Morning Walks, and Evening Meditation.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1026', firstName: 'Rohan', middleName: '', lastName: 'Joshi', name: 'Rohan Joshi',
      mobile: '+91 98201 11203', altMobile: '', email: 'rohan.joshi@thinkonic.in', age: 32, gender: 'Male', dob: '1994-09-10', bloodGroup: 'A+',
      address: '9 Shivajinagar', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411005',
      categories: ['Employee'], department: 'Physiotherapy', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Dr. Meera Deshmukh', createdAt: '2026-01-15',
      employeeMeta: { employeeId: 'EMP-003', designation: 'Physiotherapist', department: 'Physiotherapy', joiningDate: '2026-01-15', employmentType: 'Full-time', reportingManager: 'Dr. Meera Deshmukh', workEmail: 'rohan.joshi@thinkonic.in', workPhone: '+91 98201 11203', status: 'Active' },
      documents: [], relationships: [], notes: 'Mobility and post-op physiotherapy lead.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1027', firstName: 'Kavita', middleName: '', lastName: 'Sharma', name: 'Kavita Sharma',
      mobile: '+91 98201 11206', altMobile: '', email: 'kavita.s@thinkonic.in', age: 35, gender: 'Female', dob: '1991-04-28', bloodGroup: 'B+',
      address: '42 Aundh Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411007',
      categories: ['Employee'], department: 'Diet & Kitchen', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Demo Owner', createdAt: '2026-01-20',
      employeeMeta: { employeeId: 'EMP-006', designation: 'Clinical Nutritionist', department: 'Diet & Kitchen', joiningDate: '2026-01-20', employmentType: 'Full-time', reportingManager: 'Dr. Meera Deshmukh', workEmail: 'kavita.s@thinkonic.in', workPhone: '+91 98201 11206', status: 'Active' },
      documents: [], relationships: [], notes: 'Manages therapeutic menus and diet compliance.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1028', firstName: 'Prakash', middleName: '', lastName: 'Sawant', name: 'Prakash Sawant',
      mobile: '+91 98201 11207', altMobile: '', email: 'prakash.s@thinkonic.in', age: 40, gender: 'Male', dob: '1986-08-19', bloodGroup: 'AB+',
      address: '63 Sinhagad Road', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411030',
      categories: ['Employee', 'Caregiver'], department: 'Caregiving', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care'], createdBy: 'Anjali Kulkarni', createdAt: '2026-02-01',
      employeeMeta: { employeeId: 'EMP-007', designation: 'Caregiver (Night)', department: 'Caregiving', joiningDate: '2026-02-01', employmentType: 'Full-time', reportingManager: 'Anjali Kulkarni', workEmail: 'prakash.s@thinkonic.in', workPhone: '+91 98201 11207', status: 'Active' },
      caregiverMeta: { caregiverId: 'CG-007', qualification: 'Geriatric Support Attendant', experience: '7 Years', department: 'Caregiving', shift: '20:00 - 08:00', supervisor: 'Anjali Kulkarni', status: 'Active' },
      documents: [], relationships: [], notes: 'Night shift residential supervision.', internalRemarks: '', activityLog: []
    },
    {
      contactId: 'CNT-1029', firstName: 'Sneha', middleName: '', lastName: 'Patankar', name: 'Dr. Sneha Patankar',
      mobile: '+91 98201 11209', altMobile: '', email: 'sneha.patankar@thinkonic.in', age: 37, gender: 'Female', dob: '1989-10-12', bloodGroup: 'A+',
      address: '104 Prabhat Road, Deccan', city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '411004',
      categories: ['Employee', 'Doctor / Medical Professional'], department: 'Rehabilitation', associatedEntity: 'Thinkonic Senior Care', status: 'Active',
      servicesUsed: ['Senior Care', 'Physiotherapy'], createdBy: 'Dr. Meera Deshmukh', createdAt: '2026-03-01',
      employeeMeta: { employeeId: 'EMP-009', designation: 'Occupational & Rehabilitation Specialist', department: 'Rehabilitation', joiningDate: '2026-03-01', employmentType: 'Full-time', reportingManager: 'Dr. Meera Deshmukh', workEmail: 'sneha.patankar@thinkonic.in', workPhone: '+91 98201 11209', status: 'Active' },
      doctorMeta: { specialization: 'Occupational Therapy & Post-Stroke Rehabilitation', regNo: 'OT-MH-2014-8821', hospital: 'Thinkonic Senior Care Rehab Wing', associatedSeniors: 'CNT-1003, CNT-1008' },
      documents: [{ title: 'BOT / MOT Rehabilitation License', category: 'Employment', accessLevel: 'Restricted', date: '2026-03-01' }],
      relationships: [], notes: 'Qualified for clinical occupational, neuro-rehab & swallow therapy.', internalRemarks: '', activityLog: []
    }
  ];

  // Registered Senior Care Members (linked via contactId)
  const members = [
    {
      memberId: 'SCM-101', contactId: 'CNT-1001', name: 'Raghavendra Rao', mobile: '+91 98112 34001', email: 'raghav.rao@example.in',
      age: 74, gender: 'Male', bloodGroup: 'B+', memberType: 'Day Care', planName: 'Monthly Day Care Gold',
      membershipStatus: 'Active', joinDate: '2026-06-15', specialAttention: false,
      allergies: ['Penicillin', 'Peanuts'], conditions: ['Type 2 Diabetes', 'Mild Osteoarthritis'],
      medications: ['Metformin 500mg (Morning/Night)', 'Vitamin D3 60k Weekly'],
      careRequirements: ['Knee support during walking', 'Post-lunch blood sugar check on Mondays'],
      dietPlan: 'Diabetic Balanced Plan', doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Sahyadri Super Speciality Hospital, Deccan', avatarBg: 'bg-violet-100 text-violet-700', initials: 'RR'
    },
    {
      memberId: 'SCM-102', contactId: 'CNT-1002', name: 'Sushila Gokhale', mobile: '+91 98112 34002', email: 'sushila.g@example.in',
      age: 71, gender: 'Female', bloodGroup: 'O+', memberType: 'Day Care', planName: 'Quarterly Wellness Pass',
      membershipStatus: 'Active', joinDate: '2026-08-10', specialAttention: false,
      allergies: ['Dust'], conditions: ['Hypertension'], medications: ['Amlodipine 5mg (Morning)'],
      careRequirements: ['Morning BP check before Yoga'], dietPlan: 'Low Sodium Heart Care',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-emerald-100 text-emerald-700', initials: 'SG'
    },
    {
      memberId: 'SCM-103', contactId: 'CNT-1003', name: 'Harishchandra Mehta', mobile: '+91 98112 34003', email: 'harish.mehta@example.in',
      age: 79, gender: 'Male', bloodGroup: 'A+', memberType: 'Day Care', planName: 'Annual Senior Companion',
      membershipStatus: 'Active', joinDate: '2026-09-20', specialAttention: true,
      allergies: ['Sulfa drugs'], conditions: ['Post-Hip Replacement Recovery', 'Hypertension'],
      medications: ['Telmisartan 40mg', 'Calcium + D3', 'Aspirin 75mg'],
      careRequirements: ['Walking assistance with walker', 'Afternoon rest bed (13:30 - 15:00)'],
      dietPlan: 'Regular Senior Nutrition', doctorName: 'Dr. Arvind Kelkar (Orthopedic)', doctorPhone: '+91 98230 55411',
      emergencyHospital: 'Jupiter Hospital, Baner', avatarBg: 'bg-amber-100 text-amber-800', initials: 'HM'
    },
    {
      memberId: 'SCM-104', contactId: 'CNT-1004', name: 'Kamala Iyer', mobile: '+91 98112 34004', email: 'kamala.iyer@example.in',
      age: 68, gender: 'Female', bloodGroup: 'AB+', memberType: 'Day Care', planName: 'Weekly Recreation Pass',
      membershipStatus: 'Active', joinDate: '2026-10-15', specialAttention: false,
      allergies: ['None known'], conditions: ['Mild Vertigo'], medications: ['Betahistine 16mg SOS'],
      careRequirements: ['Avoid rapid posture changes during exercise'], dietPlan: 'Regular Senior Nutrition',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Sahyadri Super Speciality Hospital, Deccan', avatarBg: 'bg-sky-100 text-sky-700', initials: 'KI'
    },
    {
      memberId: 'SCM-105', contactId: 'CNT-1005', name: 'Dattatraya Kulkarni', mobile: '+91 98112 34005', email: 'datta.k@example.in',
      age: 82, gender: 'Male', bloodGroup: 'O-', memberType: 'Residential', planName: 'Residential Full Care (Single)',
      membershipStatus: 'Active', joinDate: '2026-05-05', specialAttention: true,
      allergies: ['Shellfish', 'Latex'], conditions: ['Early Stage Dementia', 'Type 2 Diabetes', 'Mobility Limitation'],
      medications: ['Donepezil 5mg', 'Metformin 500mg', 'Atorvastatin 10mg'],
      careRequirements: ['24x7 supervision alert', 'Assisted bathing', 'Medication supervision'],
      dietPlan: 'Soft Diabetic Diet', doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-rose-100 text-rose-700', initials: 'DK'
    },
    {
      memberId: 'SCM-106', contactId: 'CNT-1006', name: 'Vasudha Chitale', mobile: '+91 98112 34006', email: 'vasudha.c@example.in',
      age: 76, gender: 'Female', bloodGroup: 'B-', memberType: 'Residential', planName: 'Residential Comfort (Double)',
      membershipStatus: 'Active', joinDate: '2026-10-28', specialAttention: false,
      allergies: ['Lactose intolerant'], conditions: ['Osteoporosis'], medications: ['Alendronate 70mg Weekly', 'Calcium Citrate'],
      careRequirements: ['Fall-prevention support in washroom'], dietPlan: 'Dairy-Free Soft Food',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-purple-100 text-purple-700', initials: 'VC'
    },
    {
      memberId: 'SCM-107', contactId: 'CNT-1007', name: 'Mohanlal Verma', mobile: '+91 98112 34007', email: 'mohan.verma@example.in',
      age: 73, gender: 'Male', bloodGroup: 'A-', memberType: 'Day Care', planName: 'Monthly Day Care Standard',
      membershipStatus: 'Expired', joinDate: '2026-11-04', specialAttention: false,
      allergies: ['None known'], conditions: ['Mild Asthma'], medications: ['Budecort Inhaler SOS'],
      careRequirements: ['Keep inhaler accessible during outdoor walk'], dietPlan: 'Regular Senior Nutrition',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Ruby Hall Clinic', avatarBg: 'bg-teal-100 text-teal-700', initials: 'MV'
    },
    {
      memberId: 'SCM-108', contactId: 'CNT-1008', name: 'Nalini Banerjee', mobile: '+91 98112 34008', email: 'nalini.b@example.in',
      age: 77, gender: 'Female', bloodGroup: 'O+', memberType: 'Residential', planName: 'Residential Full Care (Single)',
      membershipStatus: 'Active', joinDate: '2026-11-18', specialAttention: true,
      allergies: ['Ibuprofen'], conditions: ['Post-Stroke Rehab', 'Dysphagia (Mild)'],
      medications: ['Clopidogrel 75mg', 'Rosuvastatin 10mg'],
      careRequirements: ['Speech & swallow monitoring at meals', 'Daily physiotherapy'],
      dietPlan: 'Soft & Pureed Low Sodium', doctorName: 'Dr. S. Kulkarni (Neurologist)', doctorPhone: '+91 98220 44901',
      emergencyHospital: 'Sahyadri Super Speciality Hospital, Deccan', avatarBg: 'bg-indigo-100 text-indigo-700', initials: 'NB'
    },
    {
      memberId: 'SCM-109', contactId: 'CNT-1009', name: 'Arvind Deshpande', mobile: '+91 98112 34009', email: 'arvind.d@example.in',
      age: 69, gender: 'Male', bloodGroup: 'B+', memberType: 'Day Care', planName: 'Monthly Day Care Gold',
      membershipStatus: 'Suspended', joinDate: '2026-11-28', specialAttention: false,
      allergies: ['None known'], conditions: ['Controlled Hypertension'], medications: ['Losartan 50mg'],
      careRequirements: ['Standard day-care check-in'], dietPlan: 'Low Sodium Heart Care',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-lime-100 text-lime-800', initials: 'AD'
    },
    {
      memberId: 'SCM-110', contactId: 'CNT-1010', name: 'Padmavati Nair', mobile: '+91 98112 34010', email: 'padma.nair@example.in',
      age: 80, gender: 'Female', bloodGroup: 'A+', memberType: 'Residential', planName: 'Residential Comfort (Double)',
      membershipStatus: 'Active', joinDate: '2026-12-01', specialAttention: false,
      allergies: ['Sulfa drugs'], conditions: ['Cataract Post-Op', 'Mild Arthritis'],
      medications: ['Lubricating Eye Drops', 'Paracetamol SOS'], careRequirements: ['Evening eye drops at 19:00'],
      dietPlan: 'Regular Senior Nutrition', doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-pink-100 text-pink-700', initials: 'PN'
    },
    {
      memberId: 'SCM-111', contactId: 'CNT-1013', name: 'Chandrakant Joshi', mobile: '+91 98112 34013', email: 'chandra.j@example.in',
      age: 72, gender: 'Male', bloodGroup: 'O+', memberType: 'Day Care', planName: 'Monthly Day Care Standard',
      membershipStatus: 'Active', joinDate: '2026-12-02', specialAttention: false,
      allergies: ['None known'], conditions: ['Mild Back Stiffness'], medications: ['Vitamin B12'],
      careRequirements: ['Chair yoga preferred'], dietPlan: 'Regular Senior Nutrition',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Sahyadri Super Speciality Hospital, Deccan', avatarBg: 'bg-cyan-100 text-cyan-700', initials: 'CJ'
    },
    {
      memberId: 'SCM-112', contactId: 'CNT-1014', name: 'Leela Deshmukh', mobile: '+91 98112 34014', email: 'leela.d@example.in',
      age: 75, gender: 'Female', bloodGroup: 'A+', memberType: 'Day Care', planName: 'Day Care Trial Pass',
      membershipStatus: 'Cancelled', joinDate: '2026-07-14', specialAttention: false,
      allergies: ['None known'], conditions: ['None'], medications: [],
      careRequirements: ['Standard supervision'], dietPlan: 'Regular Senior Nutrition',
      doctorName: 'Dr. Meera Deshmukh', doctorPhone: '+91 98201 11201',
      emergencyHospital: 'Deenanath Mangeshkar Hospital', avatarBg: 'bg-slate-100 text-slate-700', initials: 'LD'
    }
  ];

  // Module 1: Leads (Sales & Marketing pipelines)
  const leads = [
    { leadId: 'LD-301', pipeline: 'Sales', marketingStage: 'Stage 4', name: 'Bhalchandra Patwardhan', mobile: '+91 98112 34011', email: 'bhal.p@example.in', address: '14 Anandvan Society, Pashan, Pune', age: 75, enquiryType: 'Day Care', enquiryDate: '2026-11-28', interestedPlan: 'Monthly Day Care Gold', leadSource: 'Referral', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-02', leadStatus: 'Qualified', existingContactId: 'CNT-1011', remarks: 'Already attends Ping Physiotherapy sessions; daughter wants full day-care engagement.' },
    { leadId: 'LD-302', pipeline: 'Sales', marketingStage: 'Stage 3', name: 'Sarojini Kapoor', mobile: '+91 98112 34012', email: 'sarojini.k@example.in', address: '305 Crestwood Apt, Koregaon Park, Pune', age: 72, enquiryType: 'Residential (Short Stay)', enquiryDate: '2026-11-30', interestedPlan: 'Residential Comfort (Double)', leadSource: 'Walk-in', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-02', leadStatus: 'Follow-up', existingContactId: 'CNT-1012', remarks: 'Family travelling abroad for 3 weeks in Jan 2027. Tour completed.' },
    { leadId: 'LD-303', pipeline: 'Sales', marketingStage: 'Stage 1', name: 'Vasantrao Shinde', mobile: '+91 98901 22334', email: 'vasant.shinde@example.in', address: '56 Sahakar Nagar, Pune', age: 78, enquiryType: 'Day Care', enquiryDate: '2026-12-02', interestedPlan: 'Quarterly Wellness Pass', leadSource: 'Website', assignedStaff: 'Anjali Kulkarni', followUpDate: '2026-12-03', leadStatus: 'New', existingContactId: '', remarks: 'Enquired about morning yoga, lunch, and pickup/drop guidance.' },
    { leadId: 'LD-304', pipeline: 'Sales', marketingStage: 'Stage 2', name: 'Meenakshi Chitnis', mobile: '+91 98223 44556', email: 'meenakshi.c@example.in', address: '802 Shivtirth Nagar, Paud Road, Pune', age: 70, enquiryType: 'Day Care', enquiryDate: '2026-11-24', interestedPlan: 'Weekly Recreation Pass', leadSource: 'Campaign', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-02', leadStatus: 'Contacted', existingContactId: '', remarks: 'Sent brochure and pricing over WhatsApp. Interested in trial week.' },
    { leadId: 'LD-305', pipeline: 'Sales', marketingStage: 'Stage 5', name: 'Chandrakant Joshi', mobile: '+91 98112 34013', email: 'chandra.j@example.in', address: '11 Bhandarkar Road, Pune', age: 72, enquiryType: 'Day Care', enquiryDate: '2026-11-29', interestedPlan: 'Monthly Day Care Standard', leadSource: 'Phone Call', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-01', leadStatus: 'Converted', existingContactId: 'CNT-1013', remarks: 'Converted to SCM-111 today.' },
    { leadId: 'LD-306', pipeline: 'Sales', marketingStage: 'Stage 6', name: 'Govindram Bajaj', mobile: '+91 98765 11990', email: 'g.bajaj@example.in', address: '12 Camp Road, Pune', age: 81, enquiryType: 'Residential', enquiryDate: '2026-11-12', interestedPlan: 'Residential Full Care (Single)', leadSource: 'Walk-in', assignedStaff: 'Anjali Kulkarni', followUpDate: '2026-11-20', leadStatus: 'Lost', existingContactId: '', remarks: 'Relocated with son to Bengaluru.' },
    { leadId: 'LD-307', pipeline: 'Sales', marketingStage: 'Stage 4', name: 'Sulochana Bhave', mobile: '+91 98230 91234', email: 'sulo.bhave@example.in', address: '204 Prabhat Enclave, Pune', age: 74, enquiryType: 'Day Care', enquiryDate: '2026-12-01', interestedPlan: 'Monthly Day Care Gold', leadSource: 'Social Media', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-04', leadStatus: 'Qualified', existingContactId: '', remarks: 'Responded to Instagram senior wellness video; visit booked.' },
    { leadId: 'LD-308', pipeline: 'Sales', marketingStage: 'Stage 1', name: 'Prabhakar Sane', mobile: '+91 98601 77221', email: 'prabhakar.s@example.in', address: '42 Model Colony, Pune', age: 76, enquiryType: 'Day Care', enquiryDate: '2026-12-02', interestedPlan: 'Day Care Trial Pass', leadSource: 'Phone Call', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-03', leadStatus: 'New', existingContactId: '', remarks: 'Requested Saturday trial visit.' },
    { leadId: 'LD-309', pipeline: 'Sales', marketingStage: 'Stage 5', name: 'Padmavati Nair', mobile: '+91 98112 34010', email: 'padma.nair@example.in', address: 'Room 104, Thinkonic Residential Wing', age: 80, enquiryType: 'Residential', enquiryDate: '2026-11-10', interestedPlan: 'Residential Comfort (Double)', leadSource: 'Referral', assignedStaff: 'Anjali Kulkarni', followUpDate: '2026-11-18', leadStatus: 'Converted', existingContactId: 'CNT-1010', remarks: 'Converted to SCM-110.' },
    { leadId: 'LD-310', pipeline: 'Sales', marketingStage: 'Stage 5', name: 'Raghavendra Rao', mobile: '+91 98112 34001', email: 'raghav.rao@example.in', address: '402 Gulmohar Residency, Kothrud, Pune', age: 74, enquiryType: 'Day Care', enquiryDate: '2026-06-10', interestedPlan: 'Monthly Day Care Gold', leadSource: 'Other', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-06-14', leadStatus: 'Converted', existingContactId: 'CNT-1001', remarks: 'Converted to SCM-101.' },
    { leadId: 'LD-311', pipeline: 'Marketing', marketingStage: 'Stage 2', name: 'Madhavrao Phadke', mobile: '+91 98224 58965', email: 'madhav.p@example.in', address: '712 Sinhagad Road, Pune', age: 73, enquiryType: 'Day Care', enquiryDate: '2026-12-01', interestedPlan: 'Monthly Day Care Standard', leadSource: 'Social Media', assignedStaff: 'Neha Patwardhan', followUpDate: '2026-12-04', leadStatus: 'Contacted', existingContactId: '', remarks: 'Lead from Senior Wellness Facebook campaign.' },
    { leadId: 'LD-312', pipeline: 'Marketing', marketingStage: 'Stage 6', name: 'Shakuntala Limaye', mobile: '+91 91444 45658', email: 'shakuntala.l@example.in', address: '15 Erandwane, Pune', age: 77, enquiryType: 'Day Care', enquiryDate: '2026-11-26', interestedPlan: 'Quarterly Wellness Pass', leadSource: 'Campaign', assignedStaff: 'Anjali Kulkarni', followUpDate: '2026-12-05', leadStatus: 'Follow-up', existingContactId: '', remarks: 'WhatsApp broadcast nurture campaign.' }
  ];

  // Module 2: Membership Plans (supports all 7 duration categories & full pricing config)
  const plans = [
    {
      planId: 'PLN-01', planCode: 'SC-DAY-01', planName: 'Day Care Trial Pass', membershipType: 'Day Care', planType: 'Daily',
      duration: '1 Day', durationDays: 1, basePrice: 650, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 650,
      maxVisits: 1, allowedDays: 'Mon–Sat (08:30 - 17:30)', accommodationType: 'Not Applicable', roomSharingType: 'None',
      status: 'Active', category: 'Day Care', createdDate: '2026-01-05',
      description: 'Single-day supervised recreational access with morning tea, lunch, and afternoon activities.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalBenefits: ['Trial orientation with care coordinator'],
      terms: 'Valid for single-day visit within 30 days of purchase. Non-refundable.'
    },
    {
      planId: 'PLN-02', planCode: 'SC-WK-07', planName: 'Weekly Recreation Pass', membershipType: 'Day Care', planType: 'Weekly',
      duration: '7 Days', durationDays: 7, basePrice: 4000, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 200, taxPercent: 0, price: 3800,
      maxVisits: 6, allowedDays: 'Mon–Sat', accommodationType: 'Not Applicable', roomSharingType: 'None',
      status: 'Active', category: 'Day Care', createdDate: '2026-01-10',
      description: 'Six days of structured day-care engagement, peer interaction, and wellness monitoring.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Recreational Activities', 'Health Monitoring', 'Physiotherapy'],
      additionalBenefits: ['2 Group Physio Sessions', 'Garden Trail Access'],
      terms: 'Valid for 7 consecutive calendar days from start date.'
    },
    {
      planId: 'PLN-03', planCode: 'SC-MO-STD', planName: 'Monthly Day Care Standard', membershipType: 'Day Care', planType: 'Monthly',
      duration: '30 Days', durationDays: 30, basePrice: 12000, registrationFee: 500, securityDeposit: 0, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 12500,
      maxVisits: 26, allowedDays: 'Mon–Sat', accommodationType: 'Not Applicable', roomSharingType: 'None',
      status: 'Active', category: 'Day Care', createdDate: '2026-01-12',
      description: 'Comprehensive weekday & Saturday day-care membership with meals and daily vitals.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalBenefits: ['Bi-weekly Doctor Review', 'WhatsApp Family Updates'],
      terms: 'Monthly renewal cycle; 7-day notice for pause/cancellation.'
    },
    {
      planId: 'PLN-04', planCode: 'SC-MO-GLD', planName: 'Monthly Day Care Gold', membershipType: 'Day Care', planType: 'Monthly',
      duration: '30 Days', durationDays: 30, basePrice: 16500, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 16500,
      maxVisits: 26, allowedDays: 'Mon–Sat', accommodationType: 'Day Resting Bed', roomSharingType: 'Shared Lounge',
      status: 'Active', category: 'Day Care', createdDate: '2026-02-01',
      description: 'Premium day-care plan including personalized care assistance, diet customization, and physiotherapy.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Health Monitoring', 'Physiotherapy', 'Personal Care Assistance'],
      additionalBenefits: ['4 Physiotherapy Sessions/mo', 'Priority Resting Bed', 'Custom Diet Plan'],
      terms: 'Includes up to 4 individual physio sessions per month.'
    },
    {
      planId: 'PLN-05', planCode: 'SC-QT-WEL', planName: 'Quarterly Wellness Pass', membershipType: 'Day Care', planType: 'Quarterly',
      duration: '90 Days', durationDays: 90, basePrice: 36000, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 1500, taxPercent: 0, price: 34500,
      maxVisits: 78, allowedDays: 'Mon–Sat', accommodationType: 'Not Applicable', roomSharingType: 'None',
      status: 'Active', category: 'Day Care', createdDate: '2026-02-15',
      description: '90-day holistic active-ageing program with monthly health summary reports for families.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalBenefits: ['Monthly Health Trend Report', 'Family Review Meeting'],
      terms: 'Includes up to 10 days freeze window for travel.'
    },
    {
      planId: 'PLN-06', planCode: 'SC-HY-WEL', planName: 'Half-Yearly Active Ageing', membershipType: 'Day Care', planType: 'Half-Yearly',
      duration: '180 Days', durationDays: 180, basePrice: 72000, registrationFee: 0, securityDeposit: 0, discountType: 'Percentage', discountValue: 10, taxPercent: 0, price: 64800,
      maxVisits: 156, allowedDays: 'Mon–Sat', accommodationType: 'Day Resting Bed', roomSharingType: 'Shared Lounge',
      status: 'Active', category: 'Day Care', createdDate: '2026-03-01',
      description: 'Six-month comprehensive senior day-care, nutrition & physiotherapy care bundle.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Health Monitoring', 'Physiotherapy', 'Transportation'],
      additionalBenefits: ['6 Physio Sessions', 'Pickup/Drop Coordination'],
      terms: '10% semi-annual savings; prorated refund if cancelled after 30 days.'
    },
    {
      planId: 'PLN-07', planCode: 'SC-AN-CMP', planName: 'Annual Senior Companion', membershipType: 'Day Care', planType: 'Annual',
      duration: '365 Days', durationDays: 365, basePrice: 138000, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 10000, taxPercent: 0, price: 128000,
      maxVisits: 312, allowedDays: 'Mon–Sat', accommodationType: 'Day Resting Bed', roomSharingType: 'Shared Lounge',
      status: 'Active', category: 'Day Care', createdDate: '2026-01-01',
      description: 'Full-year day-care membership with dedicated caregiver coordination and annual geriatric screening.',
      includedServices: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring', 'Physiotherapy', 'Personal Care Assistance'],
      additionalBenefits: ['Quarterly Blood Panel', '12 Physio Sessions', 'Dedicated Coordinator'],
      terms: 'Annual plan with priority event & transport access.'
    },
    {
      planId: 'PLN-08', planCode: 'SC-RES-DBL', planName: 'Residential Comfort (Double)', membershipType: 'Residential', planType: 'Monthly',
      duration: '30 Days', durationDays: 30, basePrice: 32000, registrationFee: 0, securityDeposit: 35000, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 32000,
      maxVisits: null, allowedDays: 'All Days (24x7)', accommodationType: 'Permanent / Short Stay', roomSharingType: 'Double Sharing',
      status: 'Active', category: 'Residential', createdDate: '2026-01-08',
      description: '24x7 shared twin-occupancy residential accommodation with all 4 meals, housekeeping, and nursing rounds.',
      includedServices: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Recreational Activities'],
      additionalBenefits: ['Daily Housekeeping & Laundry', '24x7 Nurse Station'],
      terms: 'Refundable security deposit ₹35,000 collected separately at admission.'
    },
    {
      planId: 'PLN-09', planCode: 'SC-RES-SGL', planName: 'Residential Full Care (Single)', membershipType: 'Residential', planType: 'Monthly',
      duration: '30 Days', durationDays: 30, basePrice: 45000, registrationFee: 0, securityDeposit: 50000, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 45000,
      maxVisits: null, allowedDays: 'All Days (24x7)', accommodationType: 'Permanent Assisted Suite', roomSharingType: 'Single Private',
      status: 'Active', category: 'Residential', createdDate: '2026-01-08',
      description: 'Private single suite with assisted daily living, medication supervision, and personalized diet.',
      includedServices: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Physiotherapy', 'Yoga and Meditation'],
      additionalBenefits: ['Private Suite', 'Weekly Doctor Consult', 'Custom Clinical Diet'],
      terms: 'Includes 24x7 supervised care; 15-day notice for room vacation.'
    },
    {
      planId: 'PLN-10', planCode: 'SC-CUS-REH', planName: 'Custom Post-Hospitalization Care', membershipType: 'Custom', planType: 'Custom',
      duration: '15 Days', durationDays: 15, basePrice: 21000, registrationFee: 0, securityDeposit: 0, discountType: 'Fixed', discountValue: 0, taxPercent: 0, price: 21000,
      maxVisits: 15, allowedDays: 'All Days (24x7)', accommodationType: 'Transitional Recovery', roomSharingType: 'Single / Double',
      status: 'Inactive', category: 'Residential', createdDate: '2026-04-12',
      description: 'Short-term transitional recovery package combining resting bed, physio, and wound/medication care.',
      includedServices: ['Residential Accommodation', 'Physiotherapy', 'Health Monitoring', 'Personal Care Assistance', 'Meals and Refreshments'],
      additionalBenefits: ['Vital Charting 3x/day', 'Modified Recovery Diet'],
      terms: 'Deactivated legacy package — existing assignments remain intact.'
    }
  ];

  // Module 3: Memberships (Snapshot records preserving historical price, renewals, plan changes, & audit logs)
  const memberships = [
    {
      membershipId: 'MEM-2001', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', planId: 'PLN-04', planName: 'Monthly Day Care Gold',
      membershipType: 'Day Care', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-15', endDate: '2026-12-14',
      basePrice: 16500, registrationFee: 0, securityDeposit: 0, discount: 500, taxAmount: 0, amount: 16500, netAmount: 16000, paidAmount: 16000, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Active', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Health Monitoring', 'Physiotherapy', 'Personal Care Assistance'],
      additionalServices: ['Priority Afternoon Rest Bed'], usageLimits: '26 visits / month', termsSnapshot: 'Includes up to 4 individual physio sessions per month.',
      specialInstructions: 'Knee support during walking; check post-lunch sugar Mondays.', internalNotes: 'Upgraded from Standard in Nov', remarks: 'Includes 4 physio coordination slots',
      renewalHistory: [
        { prevMembershipId: 'MEM-1950', renewalDate: '2026-11-15', prevExpiryDate: '2026-11-14', newStartDate: '2026-11-15', newEndDate: '2026-12-14', renewedPlan: 'Monthly Day Care Gold', renewalAmount: 16000 }
      ],
      planChangeHistory: [
        { date: '2026-11-15', type: 'Upgrade', fromPlan: 'Monthly Day Care Standard', toPlan: 'Monthly Day Care Gold', priceDiff: 4000, adjustmentAmount: 3500, effectiveDate: '2026-11-15', reason: 'Requested physiotherapy & personal care add-on' }
      ],
      suspensionHistory: [],
      cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-16 09:30', action: 'Payment Recorded', details: '₹16,000 collected via UPI (INV-2026-081)', actor: 'Neha Patwardhan' },
        { timestamp: '2026-11-15 10:00', action: 'Plan Upgraded', details: 'Upgraded from Monthly Day Care Standard to Monthly Day Care Gold', actor: 'Neha Patwardhan' },
        { timestamp: '2026-10-15 09:15', action: 'Membership Created', details: 'Initial enrollment linked to CNT-1001', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2002', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', planId: 'PLN-05', planName: 'Quarterly Wellness Pass',
      membershipType: 'Day Care', durationLabel: '90 Days', durationDays: 90, startDate: '2026-10-01', endDate: '2026-12-29',
      basePrice: 34500, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 34500, netAmount: 34500, paidAmount: 34500, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Active', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalServices: [], usageLimits: '78 visits / quarter', termsSnapshot: 'Includes up to 10 days freeze window for travel.',
      specialInstructions: 'Low sodium meal plan; morning BP check.', internalNotes: '', remarks: 'Morning transport coordinated by family',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-10-05 10:00', action: 'Payment Recorded', details: '₹34,500 collected via NEFT', actor: 'Neha Patwardhan' },
        { timestamp: '2026-10-01 09:00', action: 'Membership Created', details: 'Enrolled in Quarterly Wellness Pass', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2003', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', planId: 'PLN-07', planName: 'Annual Senior Companion',
      membershipType: 'Day Care', durationLabel: '365 Days', durationDays: 365, startDate: '2026-01-01', endDate: '2026-12-31',
      basePrice: 128000, registrationFee: 0, securityDeposit: 0, discount: 8000, taxAmount: 0, amount: 128000, netAmount: 120000, paidAmount: 120000, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Active', assignedBy: 'Demo Owner',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring', 'Physiotherapy', 'Personal Care Assistance'],
      additionalServices: ['Afternoon Rest Bed (13:30-15:00)'], usageLimits: '312 visits / year', termsSnapshot: 'Annual plan with priority event & transport access.',
      specialInstructions: 'Walker assistance required.', internalNotes: 'Annual renewal discussion mid-Dec', remarks: 'Annual renewal due end of Dec',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-01-02 11:00', action: 'Payment Recorded', details: '₹1,20,000 settled via NEFT', actor: 'Demo Owner' },
        { timestamp: '2026-01-01 09:30', action: 'Membership Created', details: 'Enrolled in Annual Senior Companion', actor: 'Demo Owner' }
      ]
    },
    {
      membershipId: 'MEM-2004', contactId: 'CNT-1004', memberName: 'Kamala Iyer', planId: 'PLN-02', planName: 'Weekly Recreation Pass',
      membershipType: 'Day Care', durationLabel: '7 Days', durationDays: 7, startDate: '2026-11-28', endDate: '2026-12-04',
      basePrice: 3800, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 3800, netAmount: 3800, paidAmount: 3800, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Expiring Soon', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Recreational Activities', 'Health Monitoring', 'Physiotherapy'],
      additionalServices: [], usageLimits: '6 visits / week', termsSnapshot: 'Valid for 7 consecutive calendar days.',
      specialInstructions: 'Avoid rapid posture transitions.', internalNotes: 'Interested in upgrading to Monthly', remarks: 'Expiring in 2 days',
      renewalHistory: [
        { prevMembershipId: 'MEM-1982', renewalDate: '2026-11-28', prevExpiryDate: '2026-11-27', newStartDate: '2026-11-28', newEndDate: '2026-12-04', renewedPlan: 'Weekly Recreation Pass', renewalAmount: 3800 }
      ],
      planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-28 09:45', action: 'Membership Renewed', details: 'Renewed Weekly Recreation Pass for 7 days', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2005', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', planId: 'PLN-09', planName: 'Residential Full Care (Single)',
      membershipType: 'Residential', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-05', endDate: '2026-12-04',
      basePrice: 45000, registrationFee: 0, securityDeposit: 50000, discount: 0, taxAmount: 0, amount: 45000, netAmount: 45000, paidAmount: 30000, outstandingAmount: 15000,
      paymentStatus: 'Partial', membershipStatus: 'Expiring Soon', assignedBy: 'Anjali Kulkarni',
      includedServicesSnapshot: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Physiotherapy', 'Yoga and Meditation'],
      additionalServices: ['24x7 Dementia Supervision'], usageLimits: '24x7 Suite R-201-A', termsSnapshot: 'Includes 24x7 supervised care; 15-day notice for room vacation.',
      specialInstructions: 'Dementia care protocol & soft diabetic meals.', internalNotes: 'Balance ₹21,500 on INV-2026-082', remarks: 'Upcoming renewal on Dec 5; balance pending',
      renewalHistory: [
        { prevMembershipId: 'MEM-1944', renewalDate: '2026-11-05', prevExpiryDate: '2026-11-04', newStartDate: '2026-11-05', newEndDate: '2026-12-04', renewedPlan: 'Residential Full Care (Single)', renewalAmount: 45000 }
      ],
      planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-08 12:20', action: 'Partial Payment', details: '₹30,000 received via Bank Transfer; ₹15,000 balance', actor: 'Anjali Kulkarni' },
        { timestamp: '2026-11-05 09:00', action: 'Membership Renewed', details: 'Monthly residential cycle renewed', actor: 'Anjali Kulkarni' }
      ]
    },
    {
      membershipId: 'MEM-2006', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', planId: 'PLN-08', planName: 'Residential Comfort (Double)',
      membershipType: 'Residential', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-10', endDate: '2026-12-09',
      basePrice: 32000, registrationFee: 0, securityDeposit: 35000, discount: 0, taxAmount: 0, amount: 32000, netAmount: 32000, paidAmount: 32000, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Expiring Soon', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Recreational Activities'],
      additionalServices: ['Dairy-Free Soft Menu'], usageLimits: '24x7 Room R-102-A', termsSnapshot: 'Refundable security deposit ₹35,000 collected separately.',
      specialInstructions: 'Fall-prevention support in washroom.', internalNotes: '', remarks: 'Room 102 Bed A',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-12 16:05', action: 'Payment Recorded', details: '₹32,000 via Card', actor: 'Neha Patwardhan' },
        { timestamp: '2026-11-10 10:00', action: 'Membership Created', details: 'Assigned Residential Comfort (Double)', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2007', contactId: 'CNT-1007', memberName: 'Mohanlal Verma', planId: 'PLN-03', planName: 'Monthly Day Care Standard',
      membershipType: 'Day Care', durationLabel: '30 Days', durationDays: 30, startDate: '2026-10-20', endDate: '2026-11-19',
      basePrice: 12500, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 12500, netAmount: 12500, paidAmount: 0, outstandingAmount: 12500,
      paymentStatus: 'Overdue', membershipStatus: 'Expired', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalServices: [], usageLimits: '26 visits / month', termsSnapshot: 'Monthly renewal cycle.',
      specialInstructions: 'Keep asthma inhaler accessible.', internalNotes: 'Follow-up call scheduled', remarks: 'Member out of town; renewal call scheduled',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-20 00:01', action: 'Membership Expired', details: 'Validity ended on 2026-11-19 without renewal', actor: 'System' }
      ]
    },
    {
      membershipId: 'MEM-2008', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', planId: 'PLN-09', planName: 'Residential Full Care (Single)',
      membershipType: 'Residential', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-18', endDate: '2026-12-17',
      basePrice: 45000, registrationFee: 0, securityDeposit: 50000, discount: 2000, taxAmount: 0, amount: 45000, netAmount: 43000, paidAmount: 0, outstandingAmount: 43000,
      paymentStatus: 'Overdue', membershipStatus: 'Active', assignedBy: 'Anjali Kulkarni',
      includedServicesSnapshot: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Physiotherapy', 'Yoga and Meditation'],
      additionalServices: ['Post-Stroke Rehab Physio'], usageLimits: '24x7 Suite R-204-A', termsSnapshot: 'Includes 24x7 supervised care.',
      specialInstructions: 'Swallow monitoring during meals.', internalNotes: 'Family requested invoice split with physio', remarks: 'Family requested invoice split with physio',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-18 11:30', action: 'Membership Created', details: 'Assigned Residential Full Care (Single) to CNT-1008', actor: 'Anjali Kulkarni' }
      ]
    },
    {
      membershipId: 'MEM-2009', contactId: 'CNT-1009', memberName: 'Arvind Deshpande', planId: 'PLN-04', planName: 'Monthly Day Care Gold',
      membershipType: 'Day Care', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-01', endDate: '2026-11-30',
      basePrice: 16500, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 16500, netAmount: 16500, paidAmount: 16500, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Suspended', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Health Monitoring', 'Physiotherapy', 'Personal Care Assistance'],
      additionalServices: [], usageLimits: '26 visits / month', termsSnapshot: 'Includes up to 4 individual physio sessions per month.',
      specialInstructions: 'Standard day-care check-in', internalNotes: 'Paused for family travel', remarks: 'Temporarily paused for family wedding travel',
      renewalHistory: [], planChangeHistory: [],
      suspensionHistory: [
        { startDate: '2026-11-22', expectedReactivationDate: '2026-12-10', extendValidity: true, reason: 'Outstation family wedding travel' }
      ],
      cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-22 10:15', action: 'Membership Suspended', details: 'Paused for family travel; expected return 2026-12-10', actor: 'Neha Patwardhan' },
        { timestamp: '2026-11-01 09:00', action: 'Membership Created', details: 'Enrolled in Monthly Day Care Gold', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2010', contactId: 'CNT-1010', memberName: 'Padmavati Nair', planId: 'PLN-08', planName: 'Residential Comfort (Double)',
      membershipType: 'Residential', durationLabel: '30 Days', durationDays: 30, startDate: '2026-11-20', endDate: '2026-12-19',
      basePrice: 32000, registrationFee: 0, securityDeposit: 35000, discount: 0, taxAmount: 0, amount: 32000, netAmount: 32000, paidAmount: 32000, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Active', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Recreational Activities'],
      additionalServices: [], usageLimits: '24x7 Room R-104-A', termsSnapshot: 'Refundable security deposit collected.',
      specialInstructions: 'Evening eye drops at 19:00.', internalNotes: '', remarks: 'Room 104 Bed A',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-11-29 15:10', action: 'Advance Payment', details: '₹32,000 advance received via UPI', actor: 'Neha Patwardhan' },
        { timestamp: '2026-11-20 12:00', action: 'Membership Created', details: 'Assigned Room 104-A Residential Comfort', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2011', contactId: 'CNT-1013', memberName: 'Chandrakant Joshi', planId: 'PLN-03', planName: 'Monthly Day Care Standard',
      membershipType: 'Day Care', durationLabel: '30 Days', durationDays: 30, startDate: '2026-12-02', endDate: '2027-01-01',
      basePrice: 12000, registrationFee: 500, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 12500, netAmount: 12500, paidAmount: 12500, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Active', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalServices: [], usageLimits: '26 visits / month', termsSnapshot: 'Monthly renewal cycle.',
      specialInstructions: 'Chair yoga preferred.', internalNotes: 'Converted from LD-305', remarks: 'New admission today',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-12-02 10:25', action: 'Payment Recorded', details: '₹12,500 via UPI (INV-2026-086)', actor: 'Neha Patwardhan' },
        { timestamp: '2026-12-02 10:15', action: 'Membership Created', details: 'New Day Care enrollment from LD-305', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-2012', contactId: 'CNT-1012', memberName: 'Sarojini Kapoor', planId: 'PLN-08', planName: 'Residential Comfort (Double)',
      membershipType: 'Residential', durationLabel: '30 Days', durationDays: 30, startDate: '2027-01-05', endDate: '2027-02-03',
      basePrice: 32000, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 32000, netAmount: 32000, paidAmount: 0, outstandingAmount: 32000,
      paymentStatus: 'Pending', membershipStatus: 'Upcoming', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Residential Accommodation', 'Meals and Refreshments', 'Health Monitoring', 'Personal Care Assistance', 'Recreational Activities'],
      additionalServices: ['Provisional Room R-102-B'], usageLimits: '24x7 Room R-102-B', termsSnapshot: 'Starts 05 Jan 2027 while family travels.',
      specialInstructions: 'Pre-booked short residential stay.', internalNotes: 'Linked to LD-302', remarks: 'Upcoming short residential booking',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [], cancellationHistory: null,
      activityLog: [
        { timestamp: '2026-12-01 16:40', action: 'Membership Scheduled', details: 'Upcoming residential booking starting 2027-01-05', actor: 'Neha Patwardhan' }
      ]
    },
    {
      membershipId: 'MEM-1988', contactId: 'CNT-1014', memberName: 'Leela Deshmukh', planId: 'PLN-01', planName: 'Day Care Trial Pass',
      membershipType: 'Day Care', durationLabel: '1 Day', durationDays: 1, startDate: '2026-07-14', endDate: '2026-07-15',
      basePrice: 650, registrationFee: 0, securityDeposit: 0, discount: 0, taxAmount: 0, amount: 650, netAmount: 650, paidAmount: 650, outstandingAmount: 0,
      paymentStatus: 'Paid', membershipStatus: 'Cancelled', assignedBy: 'Neha Patwardhan',
      includedServicesSnapshot: ['Day Care Access', 'Meals and Refreshments', 'Yoga and Meditation', 'Recreational Activities', 'Health Monitoring'],
      additionalServices: [], usageLimits: '1 visit', termsSnapshot: 'Non-refundable single-day trial.',
      specialInstructions: '', internalNotes: 'Family opted for home care', remarks: 'Cancelled after trial',
      renewalHistory: [], planChangeHistory: [], suspensionHistory: [],
      cancellationHistory: { cancellationDate: '2026-07-15', reason: 'Family opted for full-time home nurse', refundEligible: false, refundAmount: 0, refundStatus: 'Not Applicable' },
      activityLog: [
        { timestamp: '2026-07-15 17:00', action: 'Membership Cancelled', details: 'Closed after 1-day trial; no refund due', actor: 'Neha Patwardhan' }
      ]
    }
  ];

  // Module 4: Invoices (Billed amounts & due dates)
  const invoices = [
    { invoiceNo: 'INV-2026-081', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', invoiceDate: '2026-11-15', dueDate: '2026-11-20', category: 'Membership Fee', amount: 16000, paidAmount: 16000, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'UPI', type: 'Invoice', lineItems: [{ label: 'Monthly Day Care Gold (Nov 15 - Dec 14)', category: 'Membership Fee', amount: 16500 }, { label: 'Loyalty Discount', category: 'Other Charges', amount: -500 }] },
    { invoiceNo: 'INV-2026-082', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', invoiceDate: '2026-11-05', dueDate: '2026-11-15', category: 'Accommodation Charges', amount: 51500, paidAmount: 30000, outstandingAmount: 21500, paymentStatus: 'Partial', paymentMethod: 'Bank Transfer', type: 'Invoice', lineItems: [{ label: 'Residential Full Care (Single)', category: 'Accommodation Charges', amount: 45000 }, { label: 'Special Dementia Supervision', category: 'Special Care Charges', amount: 4500 }, { label: 'Custom Soft Diabetic Meals', category: 'Food Charges', amount: 2000 }] },
    { invoiceNo: 'INV-2026-083', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', invoiceDate: '2026-11-18', dueDate: '2026-11-28', category: 'Physiotherapy Charges', amount: 49500, paidAmount: 0, outstandingAmount: 49500, paymentStatus: 'Overdue', paymentMethod: 'Pending', type: 'Invoice', lineItems: [{ label: 'Residential Full Care (Single)', category: 'Accommodation Charges', amount: 43000 }, { label: 'Post-Stroke Rehab Physio (12 Sessions)', category: 'Physiotherapy Charges', amount: 6500 }] },
    { invoiceNo: 'INV-2026-084', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', invoiceDate: '2026-11-10', dueDate: '2026-11-15', category: 'Accommodation Charges', amount: 32000, paidAmount: 32000, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'Card', type: 'Invoice', lineItems: [{ label: 'Residential Comfort (Double)', category: 'Accommodation Charges', amount: 32000 }] },
    { invoiceNo: 'INV-2026-085', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', invoiceDate: '2026-11-25', dueDate: '2026-12-08', category: 'Physiotherapy Charges', amount: 4800, paidAmount: 0, outstandingAmount: 4800, paymentStatus: 'Pending', paymentMethod: 'Pending', type: 'Service Charge', lineItems: [{ label: 'Hip Mobility Physiotherapy Add-on (6 Sessions)', category: 'Physiotherapy Charges', amount: 4800 }] },
    { invoiceNo: 'INV-2026-086', contactId: 'CNT-1013', memberName: 'Chandrakant Joshi', invoiceDate: '2026-12-02', dueDate: '2026-12-05', category: 'Membership Fee', amount: 12500, paidAmount: 12500, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'UPI', type: 'Invoice', lineItems: [{ label: 'Monthly Day Care Standard (Dec 02 - Jan 01)', category: 'Membership Fee', amount: 12500 }] },
    { invoiceNo: 'INV-2026-087', contactId: 'CNT-1004', memberName: 'Kamala Iyer', invoiceDate: '2026-11-28', dueDate: '2026-12-06', category: 'Food Charges', amount: 2400, paidAmount: 0, outstandingAmount: 2400, paymentStatus: 'Pending', paymentMethod: 'Pending', type: 'Service Charge', lineItems: [{ label: 'Custom Meal Add-on Package', category: 'Food Charges', amount: 2400 }] },
    { invoiceNo: 'DEP-2026-014', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', invoiceDate: '2026-05-05', dueDate: '2026-05-05', category: 'Other Charges', amount: 50000, paidAmount: 50000, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'NEFT', type: 'Security Deposit', lineItems: [{ label: 'Refundable Residential Security Deposit', category: 'Other Charges', amount: 50000 }] },
    { invoiceNo: 'ADV-2026-021', contactId: 'CNT-1010', memberName: 'Padmavati Nair', invoiceDate: '2026-11-29', dueDate: '2026-11-29', category: 'Accommodation Charges', amount: 32000, paidAmount: 32000, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'UPI', type: 'Advance Payment', lineItems: [{ label: 'Residential Comfort Advance for Dec Cycle', category: 'Accommodation Charges', amount: 32000 }] },
    { invoiceNo: 'INV-2026-088', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', invoiceDate: shiftDays(-10), dueDate: shiftDays(-5), category: 'Physiotherapy Charges', amount: 5000, paidAmount: 5000, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'UPI', type: 'Service Package', lineItems: [{ label: 'Physiotherapy – 5 Sessions Package (PKG-301)', category: 'Physiotherapy Charges', amount: 5000 }] },
    { invoiceNo: 'INV-2026-089', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', invoiceDate: shiftDays(-14), dueDate: shiftDays(-7), category: 'Physiotherapy Charges', amount: 11250, paidAmount: 11250, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'NEFT', type: 'Service Package', lineItems: [{ label: 'Rehabilitation – 10 Sessions Package (PKG-302)', category: 'Physiotherapy Charges', amount: 11250 }] },
    { invoiceNo: 'INV-2026-090', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', invoiceDate: shiftDays(-4), dueDate: shiftDays(5), category: 'Special Care Charges', amount: 5400, paidAmount: 2700, outstandingAmount: 2700, paymentStatus: 'Partial', paymentMethod: 'Card', type: 'Service Package', lineItems: [{ label: 'Personal Training – 8 Sessions Package (PKG-303)', category: 'Special Care Charges', amount: 5400 }] },
    { invoiceNo: 'INV-2026-091', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', invoiceDate: TODAY, dueDate: shiftDays(3), category: 'Physiotherapy Charges', amount: 1100, paidAmount: 0, outstandingAmount: 1100, paymentStatus: 'Pending', paymentMethod: 'Pending', type: 'Service Charge', lineItems: [{ label: 'Mobility and Balance Training (SES-503)', category: 'Physiotherapy Charges', amount: 1100 }] },
    { invoiceNo: 'INV-2026-092', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', invoiceDate: shiftDays(-1), dueDate: shiftDays(4), category: 'Physiotherapy Charges', amount: 1500, paidAmount: 1500, outstandingAmount: 0, paymentStatus: 'Paid', paymentMethod: 'UPI', type: 'Service Charge', lineItems: [{ label: 'Individualized Physical Rehabilitation (SES-501)', category: 'Physiotherapy Charges', amount: 1500 }] },
    { invoiceNo: 'INV-2026-093', contactId: 'CNT-1004', memberName: 'Kamala Iyer', invoiceDate: shiftDays(-2), dueDate: shiftDays(-2), category: 'Physiotherapy Charges', amount: 1200, paidAmount: 0, outstandingAmount: 0, paymentStatus: 'Refunded', paymentMethod: 'UPI', type: 'Service Charge', lineItems: [{ label: 'Clinical Physiotherapy Session (SES-506 - Cancelled & Refunded)', category: 'Physiotherapy Charges', amount: 1200 }] }
  ];

  // Successful Payment Transactions & Refunds (Revenue calculated strictly from transactions!)
  const paymentTransactions = [
    { txId: 'TXN-901', invoiceNo: 'INV-2026-086', contactId: 'CNT-1013', memberName: 'Chandrakant Joshi', date: '2026-12-02', time: '10:25', amount: 12500, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Day Care Membership' },
    { txId: 'TXN-902', invoiceNo: 'INV-2026-081', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', date: '2026-12-01', time: '11:40', amount: 6500, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Physiotherapy' },
    { txId: 'TXN-903', invoiceNo: 'ADV-2026-021', contactId: 'CNT-1010', memberName: 'Padmavati Nair', date: '2026-11-29', time: '15:10', amount: 32000, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Residential Accommodation' },
    { txId: 'TXN-904', invoiceNo: 'INV-2026-081', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', date: '2026-11-16', time: '09:30', amount: 16000, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Day Care Membership' },
    { txId: 'TXN-905', invoiceNo: 'INV-2026-084', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', date: '2026-11-12', time: '16:05', amount: 32000, type: 'Payment', status: 'Success', method: 'Card', serviceCategory: 'Residential Accommodation' },
    { txId: 'TXN-906', invoiceNo: 'INV-2026-082', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', date: '2026-11-08', time: '12:20', amount: 23500, type: 'Payment', status: 'Success', method: 'Bank Transfer', serviceCategory: 'Residential Accommodation' },
    { txId: 'TXN-907', invoiceNo: 'INV-2026-082', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', date: '2026-11-08', time: '12:22', amount: 4500, type: 'Payment', status: 'Success', method: 'Bank Transfer', serviceCategory: 'Additional Care Services' },
    { txId: 'TXN-908', invoiceNo: 'INV-2026-082', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', date: '2026-11-08', time: '12:25', amount: 2000, type: 'Payment', status: 'Success', method: 'Bank Transfer', serviceCategory: 'Food & Nutrition' },
    { txId: 'TXN-909', invoiceNo: 'INV-2026-070', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', date: '2026-10-05', time: '10:00', amount: 34500, type: 'Payment', status: 'Success', method: 'NEFT', serviceCategory: 'Day Care Membership' },
    { txId: 'TXN-910', invoiceNo: 'INV-2026-064', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', date: '2026-09-21', time: '14:15', amount: 120000, type: 'Payment', status: 'Success', method: 'NEFT', serviceCategory: 'Day Care Membership' },
    { txId: 'TXN-911', invoiceNo: 'INV-2026-060', contactId: 'CNT-1009', memberName: 'Arvind Deshpande', date: '2026-11-28', time: '17:05', amount: 3500, type: 'Refund', status: 'Refunded', method: 'UPI', serviceCategory: 'Other Charges' },
    { txId: 'TXN-912', invoiceNo: 'DEP-2026-014', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', date: '2026-05-05', time: '11:00', amount: 50000, type: 'Payment', status: 'Success', method: 'NEFT', serviceCategory: 'Other Charges' },
    { txId: 'TXN-913', invoiceNo: 'INV-2026-088', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', date: shiftDays(-10), time: '10:15', amount: 5000, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Paid Specialized Services' },
    { txId: 'TXN-914', invoiceNo: 'INV-2026-089', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', date: shiftDays(-14), time: '11:30', amount: 11250, type: 'Payment', status: 'Success', method: 'NEFT', serviceCategory: 'Paid Specialized Services' },
    { txId: 'TXN-915', invoiceNo: 'INV-2026-090', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', date: shiftDays(-4), time: '09:50', amount: 2700, type: 'Payment', status: 'Success', method: 'Card', serviceCategory: 'Paid Specialized Services' },
    { txId: 'TXN-916', invoiceNo: 'INV-2026-092', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', date: shiftDays(-1), time: '16:10', amount: 1500, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Paid Specialized Services' },
    { txId: 'TXN-917', invoiceNo: 'INV-2026-093', contactId: 'CNT-1004', memberName: 'Kamala Iyer', date: shiftDays(-2), time: '12:00', amount: 1200, type: 'Payment', status: 'Success', method: 'UPI', serviceCategory: 'Paid Specialized Services' },
    { txId: 'TXN-918', invoiceNo: 'INV-2026-093', contactId: 'CNT-1004', memberName: 'Kamala Iyer', date: shiftDays(-1), time: '14:00', amount: 1200, type: 'Refund', status: 'Refunded', method: 'UPI', serviceCategory: 'Paid Specialized Services' }
  ];

  // Module 6: Attendance (Today = 2026-12-02)
  const attendance = [
    { id: 'ATT-01', date: TODAY, contactId: 'CNT-1001', memberName: 'Raghavendra Rao', planName: 'Monthly Day Care Gold', checkIn: '08:45', checkOut: '', duration: '6h 10m', status: 'Present', whatsappSent: true },
    { id: 'ATT-02', date: TODAY, contactId: 'CNT-1002', memberName: 'Sushila Gokhale', planName: 'Quarterly Wellness Pass', checkIn: '09:05', checkOut: '', duration: '5h 50m', status: 'Present', whatsappSent: true },
    { id: 'ATT-03', date: TODAY, contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', planName: 'Annual Senior Companion', checkIn: '09:40', checkOut: '', duration: '5h 15m', status: 'Late', whatsappSent: true },
    { id: 'ATT-04', date: TODAY, contactId: 'CNT-1004', memberName: 'Kamala Iyer', planName: 'Weekly Recreation Pass', checkIn: '08:50', checkOut: '13:15', duration: '4h 25m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-05', date: TODAY, contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', planName: 'Residential Full Care (Single)', checkIn: '00:00', checkOut: '', duration: 'Residential', status: 'Present', whatsappSent: false },
    { id: 'ATT-06', date: TODAY, contactId: 'CNT-1006', memberName: 'Vasudha Chitale', planName: 'Residential Comfort (Double)', checkIn: '00:00', checkOut: '', duration: 'Residential', status: 'Present', whatsappSent: false },
    { id: 'ATT-07', date: TODAY, contactId: 'CNT-1007', memberName: 'Mohanlal Verma', planName: 'Monthly Day Care Standard', checkIn: '', checkOut: '', duration: '—', status: 'Absent', whatsappSent: false },
    { id: 'ATT-08', date: TODAY, contactId: 'CNT-1008', memberName: 'Nalini Banerjee', planName: 'Residential Full Care (Single)', checkIn: '00:00', checkOut: '', duration: 'Residential', status: 'Present', whatsappSent: false },
    { id: 'ATT-09', date: TODAY, contactId: 'CNT-1010', memberName: 'Padmavati Nair', planName: 'Residential Comfort (Double)', checkIn: '00:00', checkOut: '', duration: 'Residential', status: 'Present', whatsappSent: false },
    { id: 'ATT-10', date: TODAY, contactId: 'CNT-1013', memberName: 'Chandrakant Joshi', planName: 'Monthly Day Care Standard', checkIn: '10:30', checkOut: '', duration: '4h 25m', status: 'Present', whatsappSent: true },
    { id: 'ATT-11', date: TODAY, contactId: 'CNT-1009', memberName: 'Arvind Deshpande', planName: 'Monthly Day Care Gold', checkIn: '', checkOut: '', duration: '—', status: 'Absent', whatsappSent: false },
    // Prior days in current week/month for Attendance Overview Bar Chart
    { id: 'ATT-12', date: shiftDays(-1), contactId: 'CNT-1001', memberName: 'Raghavendra Rao', planName: 'Monthly Day Care Gold', checkIn: '08:50', checkOut: '17:10', duration: '8h 20m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-13', date: shiftDays(-1), contactId: 'CNT-1002', memberName: 'Sushila Gokhale', planName: 'Quarterly Wellness Pass', checkIn: '08:55', checkOut: '16:45', duration: '7h 50m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-14', date: shiftDays(-1), contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', planName: 'Annual Senior Companion', checkIn: '09:15', checkOut: '17:00', duration: '7h 45m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-15', date: shiftDays(-1), contactId: 'CNT-1004', memberName: 'Kamala Iyer', planName: 'Weekly Recreation Pass', checkIn: '', checkOut: '', duration: '—', status: 'Absent', whatsappSent: false },
    { id: 'ATT-16', date: shiftDays(-2), contactId: 'CNT-1001', memberName: 'Raghavendra Rao', planName: 'Monthly Day Care Gold', checkIn: '08:45', checkOut: '17:05', duration: '8h 20m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-17', date: shiftDays(-2), contactId: 'CNT-1002', memberName: 'Sushila Gokhale', planName: 'Quarterly Wellness Pass', checkIn: '09:00', checkOut: '16:50', duration: '7h 50m', status: 'Checked Out', whatsappSent: true },
    { id: 'ATT-18', date: shiftDays(-3), contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', planName: 'Annual Senior Companion', checkIn: '09:10', checkOut: '16:40', duration: '7h 30m', status: 'Checked Out', whatsappSent: true }
  ];

  // Module 7: Health Records
  const healthObservations = [
    { id: 'OBS-01', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', type: 'Blood Pressure', value: '128/82', numericValue: 128, unit: 'mmHg', recordedDate: '2026-12-02 09:10', recordedBy: 'Anjali Kulkarni', remarks: 'Stable post morning walk' },
    { id: 'OBS-02', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', type: 'Blood Sugar', value: '134', numericValue: 134, unit: 'mg/dL', recordedDate: '2026-12-02 09:12', recordedBy: 'Anjali Kulkarni', remarks: 'Post-breakfast check' },
    { id: 'OBS-03', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', type: 'Blood Sugar', value: '142', numericValue: 142, unit: 'mg/dL', recordedDate: '2026-11-28 09:30', recordedBy: 'Dr. Meera Deshmukh', remarks: 'Slight elevation; diet reviewed' },
    { id: 'OBS-04', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', type: 'Blood Sugar', value: '138', numericValue: 138, unit: 'mg/dL', recordedDate: '2026-11-24 09:20', recordedBy: 'Anjali Kulkarni', remarks: 'Within target range' },
    { id: 'OBS-05', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', type: 'Blood Pressure', value: '132/84', numericValue: 132, unit: 'mmHg', recordedDate: '2026-12-02 09:20', recordedBy: 'Sunita Pawar', remarks: 'Took morning medication' },
    { id: 'OBS-06', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', type: 'Pulse', value: '76', numericValue: 76, unit: 'bpm', recordedDate: '2026-12-02 10:00', recordedBy: 'Rohan Joshi', remarks: 'Pre-physiotherapy vitals' },
    { id: 'OBS-07', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', type: 'Temperature', value: '98.4', numericValue: 98.4, unit: '°F', recordedDate: '2026-12-02 08:00', recordedBy: 'Dr. Meera Deshmukh', remarks: 'Normal morning vitals' },
    { id: 'OBS-08', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', type: 'Weight', value: '58.5', numericValue: 58.5, unit: 'kg', recordedDate: '2026-12-01 09:00', recordedBy: 'Kavita Sharma', remarks: 'Stable weight; good appetite' },
    { id: 'OBS-09', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', type: 'Blood Sugar', value: '150', numericValue: 150, unit: 'mg/dL', recordedDate: '2026-11-20 09:15', recordedBy: 'Dr. Meera Deshmukh', remarks: 'Baseline check' }
  ];

  // Configurable Admission Document Checklist Policy
  const documentChecklistPolicy = [
    { key: 'aadhaar_id', document: 'Aadhaar / Identity Proof', category: 'Identity & Age Proof', docTypes: ['Aadhaar Card', 'Voter ID', 'Other Government-Issued Identity Proof'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'pan_id', document: 'PAN / Alternative ID', category: 'Identity & Age Proof', docTypes: ['PAN Card', 'Senior Citizen Card'], policy: 'Conditional', requiredLabel: 'As applicable' },
    { key: 'age_proof', document: 'Age Proof', category: 'Identity & Age Proof', docTypes: ['Aadhaar Card', 'PAN Card', 'Senior Citizen Card', 'Birth / Age Proof'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'med_checkup', document: 'Medical Check-up Report', category: 'Medical Records', docTypes: ['Recent Health Check-up Reports', 'Laboratory Reports', 'Medical History'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'med_list', document: 'Ongoing Medication List', category: 'Medical Records', docTypes: ['Ongoing Medication List'], policy: 'Conditional', requiredLabel: 'If applicable' },
    { key: 'med_rx', document: 'Doctor Prescription', category: 'Medical Records', docTypes: ['Doctor Prescriptions', 'Prescription Upload'], policy: 'Conditional', requiredLabel: 'If applicable' },
    { key: 'fitness_cert', document: 'Fitness Certificate', category: 'Medical Records', docTypes: ['Fitness Certificate', 'Medical Certificates'], policy: 'Conditional', requiredLabel: 'As required by admission policy' },
    { key: 'guardian_id', document: 'Guardian Identity Proof', category: 'Emergency Contact & Guardian Documents', docTypes: ['Guardian Aadhaar Card', 'Guardian PAN Card', 'Guardian Authorization Documents'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'emergency_details', document: 'Emergency Contact Details', category: 'Emergency Contact & Guardian Documents', docTypes: ['Emergency Contact Verification Form', 'Guardian Authorization Documents'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'resident_photo', document: 'Resident Photograph', category: 'Photographs', docTypes: ['Resident Recent Passport-Size Photograph'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'emergency_photo', document: 'Emergency Contact Photograph', category: 'Photographs', docTypes: ['Primary Emergency Contact Passport-Size Photograph'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'admission_agreement', document: 'Signed Admission Agreement', category: 'Admission Agreement & Indemnity Bond', docTypes: ['Signed Admission Agreement'], policy: 'Mandatory', requiredLabel: 'Yes' },
    { key: 'indemnity_bond', document: 'Indemnity Bond', category: 'Admission Agreement & Indemnity Bond', docTypes: ['Indemnity Bond'], policy: 'Conditional', requiredLabel: 'As required by admission policy' },
    { key: 'medical_consent', document: 'Medical Consent', category: 'Admission Agreement & Indemnity Bond', docTypes: ['Medical Consent Form', 'Emergency Medical Authorization'], policy: 'Mandatory', requiredLabel: 'Yes' }
  ];

  const admissionApprovals = {
    'CNT-1001': { status: 'Approved', exceptionNotes: 'Verified for Day Care renewal; Indemnity Bond waived per Day Care policy.', approvedBy: 'Demo Owner', approvedAt: '2026-06-15' },
    'CNT-1005': { status: 'Approved with Exception', exceptionNotes: 'Pan/Age verified via Aadhaar; updated medication list awaited from family.', approvedBy: 'Dr. Meera Deshmukh', approvedAt: '2026-05-05' }
  };

  // Single Centralized Documents Repository (Reused by Documents, Member Profile, Contacts, Health Records, Memberships & Billing)
  const documents = [
    {
      id: 'DOC-401', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Medical Records', docType: 'Doctor Prescriptions', title: 'Diabetic & Joint Care Rx - Nov 2026',
      doctor: 'Dr. Meera Deshmukh', documentDate: '2026-11-18', uploadDate: '2026-11-18', uploadedBy: 'Anjali Kulkarni',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2026-11-19', rejectionReason: '',
      fileName: 'raghavendra_rx_nov2026.pdf', fileFormat: 'PDF', fileSize: '420 KB', accessLevel: 'Clinical Staff',
      medicalNotes: 'Metformin 500mg BID & Vitamin D3 weekly; stable glycemic control.',
      versions: [{ version: 'v1.0', fileName: 'raghavendra_rx_nov2026.pdf', date: '2026-11-18', uploadedBy: 'Anjali Kulkarni' }],
      accessLogs: [{ timestamp: '2026-11-19 10:15', actor: 'Dr. Meera Deshmukh', role: 'Doctor / Clinical Staff', action: 'Verified Medical Record' }]
    },
    {
      id: 'DOC-402', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Medical Records', docType: 'Recent Health Check-up Reports', title: 'HbA1c & Lipid Profile Report',
      doctor: 'Golwilkar Metropolis Lab', documentDate: '2026-11-15', uploadDate: '2026-11-15', uploadedBy: 'Anjali Kulkarni',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2026-11-16', rejectionReason: '',
      fileName: 'raghavendra_hba1c_nov2026.pdf', fileFormat: 'PDF', fileSize: '1.2 MB', accessLevel: 'Clinical Staff',
      medicalNotes: 'HbA1c 6.9%; annual baseline screening reviewed.',
      versions: [{ version: 'v1.0', fileName: 'raghavendra_hba1c_nov2026.pdf', date: '2026-11-15', uploadedBy: 'Anjali Kulkarni' }],
      accessLogs: [{ timestamp: '2026-11-16 09:40', actor: 'Dr. Meera Deshmukh', role: 'Doctor / Clinical Staff', action: 'Verified Medical Record' }]
    },
    {
      id: 'DOC-403', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta',
      category: 'Medical Records', docType: 'Medical History', title: 'Right Hip Replacement Discharge Summary',
      doctor: 'Dr. Arvind Kelkar', documentDate: '2026-10-08', uploadDate: '2026-10-08', uploadedBy: 'Neha Patwardhan',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2026-10-09', rejectionReason: '',
      fileName: 'harish_hip_discharge.pdf', fileFormat: 'PDF', fileSize: '2.4 MB', accessLevel: 'Restricted (Doctor/Admin)',
      medicalNotes: 'Post-op walker mobility cleared; no DVT signs.',
      versions: [{ version: 'v1.0', fileName: 'harish_hip_discharge.pdf', date: '2026-10-08', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: [{ timestamp: '2026-10-09 11:00', actor: 'Dr. Meera Deshmukh', role: 'Doctor / Clinical Staff', action: 'Verified Restricted Medical Record' }]
    },
    {
      id: 'DOC-404', contactId: 'CNT-1008', memberName: 'Nalini Banerjee',
      category: 'Medical Records', docType: 'Diagnostic Reports', title: 'Brain MRI & Swallow Assessment',
      doctor: 'Dr. S. Kulkarni', documentDate: '2026-09-22', uploadDate: '2026-09-22', uploadedBy: 'Dr. Meera Deshmukh',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2026-09-23', rejectionReason: '',
      fileName: 'nalini_mri_swallow.pdf', fileFormat: 'PDF', fileSize: '3.8 MB', accessLevel: 'Restricted (Doctor/Admin)',
      medicalNotes: 'Requires soft & pureed diet supervision.',
      versions: [{ version: 'v1.0', fileName: 'nalini_mri_swallow.pdf', date: '2026-09-22', uploadedBy: 'Dr. Meera Deshmukh' }],
      accessLogs: []
    },
    {
      id: 'DOC-405', contactId: 'CNT-1002', memberName: 'Sushila Gokhale',
      category: 'Medical Records', docType: 'Fitness Certificate', title: 'Yoga & Mild Exercise Fitness Certificate',
      doctor: 'Dr. Meera Deshmukh', documentDate: '2026-11-01', uploadDate: '2026-11-01', uploadedBy: 'Dr. Meera Deshmukh',
      expiryDate: shiftDays(90), verificationStatus: 'Verified', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2026-11-01', rejectionReason: '',
      contagiousDiseaseCleared: true, medicalNotes: 'Confirmed fit for senior day care; free from contagious diseases.',
      fileName: 'sushila_fitness_cert.pdf', fileFormat: 'PDF', fileSize: '310 KB', accessLevel: 'Care Team',
      versions: [{ version: 'v1.0', fileName: 'sushila_fitness_cert.pdf', date: '2026-11-01', uploadedBy: 'Dr. Meera Deshmukh' }],
      accessLogs: []
    },
    {
      id: 'DOC-406', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Identity & Age Proof', docType: 'Aadhaar Card', title: 'Aadhaar Card (Front & Back) — Raghavendra Rao',
      docNumber: 'XXXX-XXXX-4821', frontFileName: 'raghav_aadhaar_front.jpg', backFileName: 'raghav_aadhaar_back.jpg',
      issueDate: '2018-04-10', expiryDate: '', ageVerified: true, uploadDate: '2026-06-12', uploadedBy: 'Neha Patwardhan',
      verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-06-13', rejectionReason: '',
      fileName: 'raghav_aadhaar_front.jpg', fileFormat: 'JPG', fileSize: '840 KB', accessLevel: 'Restricted (Identity)',
      versions: [{ version: 'v1.0', fileName: 'raghav_aadhaar_front.jpg', date: '2026-06-12', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: [{ timestamp: '2026-06-13 10:00', actor: 'Demo Owner', role: 'Owner / Admin', action: 'Verified Aadhaar & DOB (1952-04-14)' }]
    },
    {
      id: 'DOC-407', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Emergency Contact & Guardian Documents', docType: 'Guardian Aadhaar Card', title: 'Siddharth Rao (Son / Guardian) Aadhaar & Auth',
      guardianContactId: 'CNT-1015', guardianName: 'Siddharth Rao', relationship: 'Son', mobile: '+91 98231 55001', email: 'siddharth.rao@example.in',
      address: '402 Gulmohar Residency, Kothrud, Pune', isPrimaryEmergency: true, isSecondaryEmergency: false,
      docNumber: 'XXXX-XXXX-9104', uploadDate: '2026-06-12', uploadedBy: 'Neha Patwardhan',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-06-13', rejectionReason: '',
      fileName: 'siddharth_rao_guardian_id.pdf', fileFormat: 'PDF', fileSize: '610 KB', accessLevel: 'Restricted (Identity)',
      versions: [{ version: 'v1.0', fileName: 'siddharth_rao_guardian_id.pdf', date: '2026-06-12', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    },
    {
      id: 'DOC-408', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Photographs', docType: 'Resident Recent Passport-Size Photograph', title: 'Resident Passport Photo — Raghavendra Rao',
      photoSlot: 'Resident', uploadDate: '2026-06-12', uploadedBy: 'Neha Patwardhan',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-06-12', rejectionReason: '',
      fileName: 'raghavendra_passport.png', fileFormat: 'PNG', fileSize: '280 KB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'raghavendra_passport.png', date: '2026-06-12', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    },
    {
      id: 'DOC-409', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Photographs', docType: 'Primary Emergency Contact Passport-Size Photograph', title: 'Primary Emergency Contact Photo — Siddharth Rao',
      guardianContactId: 'CNT-1015', guardianName: 'Siddharth Rao', photoSlot: 'Emergency Contact',
      uploadDate: '2026-06-12', uploadedBy: 'Neha Patwardhan',
      expiryDate: '', verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-06-12', rejectionReason: '',
      fileName: 'siddharth_rao_photo.jpg', fileFormat: 'JPG', fileSize: '240 KB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'siddharth_rao_photo.jpg', date: '2026-06-12', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    },
    {
      id: 'DOC-410', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Admission Agreement & Indemnity Bond', docType: 'Signed Admission Agreement', title: 'Day Care Admission & Fee Agreement (MEM-2001)',
      agreementName: 'Thinkonic Senior Care Admission & House Rules Agreement', agreementVersion: 'v2.4',
      guardianContactId: 'CNT-1015', guardianName: 'Siddharth Rao', agreementDate: '2026-11-15', effectiveDate: '2026-11-15',
      signatureStatus: 'Signed', witnessDetails: 'Anjali Kulkarni (EMP-002)', linkedMembershipId: 'MEM-2001',
      uploadDate: '2026-11-15', uploadedBy: 'Neha Patwardhan', expiryDate: '2027-11-14',
      verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-11-15', rejectionReason: '',
      fileName: 'raghav_admission_agreement_v24.pdf', fileFormat: 'PDF', fileSize: '1.6 MB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'raghav_admission_agreement_v24.pdf', date: '2026-11-15', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    },
    {
      id: 'DOC-411', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni',
      category: 'Admission Agreement & Indemnity Bond', docType: 'Indemnity Bond', title: 'Residential Indemnity Bond & Emergency Declaration',
      agreementName: 'Residential Indemnity Bond & Severe Medical Responsibility Declaration', agreementVersion: 'v2.4',
      guardianContactId: 'CNT-1019', guardianName: 'Milind Kulkarni', agreementDate: TODAY, effectiveDate: TODAY,
      signatureStatus: 'Pending Signature', witnessDetails: 'Pending witness signature', linkedMembershipId: 'MEM-2005',
      uploadDate: TODAY, uploadedBy: 'Neha Patwardhan', expiryDate: '',
      verificationStatus: 'Uploaded', reviewedBy: '', reviewedDate: '', rejectionReason: '',
      fileName: 'datta_indemnity_draft.pdf', fileFormat: 'PDF', fileSize: '980 KB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'datta_indemnity_draft.pdf', date: TODAY, uploadedBy: 'Neha Patwardhan' }],
      accessLogs: [{ timestamp: `${TODAY} 10:20`, actor: 'Neha Patwardhan', role: 'Owner / Admin', action: 'Uploaded (Pending Signature & Verification)' }]
    },
    {
      id: 'DOC-412', contactId: 'CNT-1013', memberName: 'Chandrakant Joshi',
      category: 'Identity & Age Proof', docType: 'Aadhaar Card', title: 'Aadhaar Scan — Chandrakant Joshi',
      docNumber: 'XXXX-XXXX-7730', frontFileName: 'chandrakant_aadhaar_blur.jpg', backFileName: '',
      issueDate: '2016-08-01', expiryDate: '', ageVerified: false, uploadDate: TODAY, uploadedBy: 'Neha Patwardhan',
      verificationStatus: 'Rejected', reviewedBy: 'Demo Owner', reviewedDate: TODAY, rejectionReason: 'Back side missing and DOB corner blurred; please re-upload clear copy.',
      fileName: 'chandrakant_aadhaar_blur.jpg', fileFormat: 'JPG', fileSize: '510 KB', accessLevel: 'Restricted (Identity)',
      versions: [{ version: 'v1.0', fileName: 'chandrakant_aadhaar_blur.jpg', date: TODAY, uploadedBy: 'Neha Patwardhan' }],
      accessLogs: [{ timestamp: `${TODAY} 11:05`, actor: 'Demo Owner', role: 'Owner / Admin', action: 'Rejected (Blurry DOB / Missing Back Side)' }]
    },
    {
      id: 'DOC-413', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta',
      category: 'Medical Records', docType: 'Fitness Certificate', title: 'Annual Senior Fitness Certificate (2025–2026)',
      doctor: 'Dr. Meera Deshmukh', documentDate: '2025-11-20', uploadDate: '2025-11-20', uploadedBy: 'Anjali Kulkarni',
      expiryDate: shiftDays(-5), verificationStatus: 'Expired', reviewedBy: 'Dr. Meera Deshmukh', reviewedDate: '2025-11-21', rejectionReason: '',
      contagiousDiseaseCleared: true, medicalNotes: 'Annual renewal due for contagious-disease clearance update.',
      fileName: 'harish_fitness_2025.pdf', fileFormat: 'PDF', fileSize: '390 KB', accessLevel: 'Care Team',
      versions: [{ version: 'v1.0', fileName: 'harish_fitness_2025.pdf', date: '2025-11-20', uploadedBy: 'Anjali Kulkarni' }],
      accessLogs: []
    },
    {
      id: 'DOC-414', contactId: 'CNT-1001', memberName: 'Raghavendra Rao',
      category: 'Admission Agreement & Indemnity Bond', docType: 'Medical Consent Form', title: 'Emergency Medical Consent & Authorization',
      agreementName: 'Medical Consent & Emergency Hospitalization Form', agreementVersion: 'v1.2',
      guardianContactId: 'CNT-1015', guardianName: 'Siddharth Rao', agreementDate: '2026-06-15', effectiveDate: '2026-06-15',
      signatureStatus: 'Signed', witnessDetails: 'Dr. Meera Deshmukh', linkedMembershipId: 'MEM-2001',
      uploadDate: '2026-06-15', uploadedBy: 'Neha Patwardhan', expiryDate: '',
      verificationStatus: 'Verified', reviewedBy: 'Demo Owner', reviewedDate: '2026-06-15', rejectionReason: '',
      fileName: 'raghav_medical_consent.pdf', fileFormat: 'PDF', fileSize: '490 KB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'raghav_medical_consent.pdf', date: '2026-06-15', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    },
    {
      id: 'DOC-415', contactId: 'CNT-1006', memberName: 'Vasudha Chitale',
      category: 'Other Documents', docType: 'Fee & Payment Agreement', title: 'Residential Deposit & Monthly Billing Mandate',
      linkedMembershipId: 'MEM-2006', uploadDate: '2026-10-28', uploadedBy: 'Neha Patwardhan',
      expiryDate: '', verificationStatus: 'Under Review', reviewedBy: '', reviewedDate: '', rejectionReason: '',
      fileName: 'vasudha_fee_mandate.pdf', fileFormat: 'PDF', fileSize: '330 KB', accessLevel: 'Standard',
      versions: [{ version: 'v1.0', fileName: 'vasudha_fee_mandate.pdf', date: '2026-10-28', uploadedBy: 'Neha Patwardhan' }],
      accessLogs: []
    }
  ];

  // Module 8: Family & Emergency Contacts
  const familyContacts = [
    { id: 'FAM-01', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', contactName: 'Siddharth Rao', relationship: 'Son', mobile: '+91 98231 55001', altMobile: '+91 98231 55002', email: 'siddharth.rao@example.in', address: '402 Gulmohar Residency, Kothrud, Pune', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-12-02 08:50 (WhatsApp Check-in)' },
    { id: 'FAM-02', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', contactName: 'Aditi Rao', relationship: 'Daughter-in-law', mobile: '+91 98231 55009', altMobile: '', email: 'aditi.rao@example.in', address: '402 Gulmohar Residency, Kothrud, Pune', isPrimary: false, isEmergency: true, isGuardian: false, lastContacted: '2026-11-28 (Diet update)' },
    { id: 'FAM-03', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', contactName: 'Pranav Gokhale', relationship: 'Son', mobile: '+91 98500 77112', altMobile: '', email: 'pranav.g@example.in', address: '18 Prabhat Road, Deccan, Pune', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-12-02 09:07 (WhatsApp Check-in)' },
    { id: 'FAM-04', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', contactName: 'Kiran Mehta', relationship: 'Daughter', mobile: '+91 98811 22334', altMobile: '+91 98811 22335', email: 'kiran.mehta@example.in', address: 'B-12 Sapphire Enclave, Baner, Pune', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-12-01 (Physio schedule)' },
    { id: 'FAM-05', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', contactName: 'Milind Kulkarni', relationship: 'Son', mobile: '+91 97654 88101', altMobile: '+91 97654 88102', email: 'milind.k@example.in', address: '501 Riverview, Karve Nagar, Pune', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-12-02 10:15 (Incident follow-up)' },
    { id: 'FAM-06', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', contactName: 'Shruti Paranjape', relationship: 'Daughter', mobile: '+91 98220 99881', altMobile: '', email: 'shruti.p@example.in', address: '32 Erandwane, Pune', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-11-30 (Weekend visit)' },
    { id: 'FAM-07', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', contactName: 'Subrata Banerjee', relationship: 'Nephew / Guardian', mobile: '+91 98190 33445', altMobile: '', email: 'subrata.b@example.in', address: 'Hiranandani Gardens, Mumbai', isPrimary: true, isEmergency: true, isGuardian: true, lastContacted: '2026-11-29 (Doctor update)' }
  ];

  // Module 9: Activities & Timetable
  const activities = [
    {
      id: 'ACT-01', name: 'Gentle Chair Yoga & Pranayama', category: 'Yoga', date: TODAY, startTime: '08:30', endTime: '09:30',
      location: 'Sunlit Courtyard', instructor: 'Vikram Nair', instructorContactId: 'CNT-1025', maxParticipants: 15,
      recurring: 'Daily (Mon-Sat)', status: 'Completed',
      assignedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1004', 'CNT-1006', 'CNT-1010'],
      attendedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1004', 'CNT-1006'],
      sessionAttendance: {
        '2026-12-01': ['CNT-1001', 'CNT-1002', 'CNT-1004', 'CNT-1010'],
        [TODAY]: ['CNT-1001', 'CNT-1002', 'CNT-1004', 'CNT-1006']
      },
      rescheduleHistory: [],
      notificationsSent: [{ date: TODAY, message: 'Session completed; participation synced with Care Management' }],
      description: 'Breathing exercises and gentle seated joint mobilization.'
    },
    {
      id: 'ACT-02', name: 'Guided Morning Walk', category: 'Walking', date: TODAY, startTime: '09:45', endTime: '10:30',
      location: 'Garden Reflexology Path', instructor: 'Vikram Nair', instructorContactId: 'CNT-1025', maxParticipants: 12,
      recurring: 'Mon, Wed, Fri', status: 'Completed',
      assignedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1003'],
      attendedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1003'],
      sessionAttendance: { [TODAY]: ['CNT-1001', 'CNT-1002', 'CNT-1003'] },
      rescheduleHistory: [],
      notificationsSent: [],
      description: 'Supervised outdoor stroll with hydration breaks.'
    },
    {
      id: 'ACT-03', name: 'Carrom & Memory Card Games', category: 'Indoor Games', date: TODAY, startTime: '11:00', endTime: '12:15',
      location: 'Recreation Lounge', instructor: 'Anjali Kulkarni', instructorContactId: 'CNT-1019', maxParticipants: 16,
      recurring: 'Tue, Thu, Sat', status: 'In Progress',
      assignedContactIds: ['CNT-1001', 'CNT-1003', 'CNT-1004', 'CNT-1005', 'CNT-1006'],
      attendedContactIds: ['CNT-1001', 'CNT-1003', 'CNT-1005'],
      sessionAttendance: { [TODAY]: ['CNT-1001', 'CNT-1003', 'CNT-1005'] },
      rescheduleHistory: [{ oldDate: '2026-12-01', oldStartTime: '11:00', oldEndTime: '12:15', newDate: TODAY, newStartTime: '11:00', newEndTime: '12:15', reason: 'Special Wednesday cognitive session added for guests', changedBy: 'Anjali Kulkarni', changedAt: '2026-12-01 16:00' }],
      notificationsSent: [{ date: '2026-12-01', message: 'Members notified of added Wednesday session' }],
      description: 'Cognitive stimulation through group board games.'
    },
    {
      id: 'ACT-04', name: 'Classical Bhajan & Old Melodies', category: 'Music and Singing', date: TODAY, startTime: '15:30', endTime: '16:30',
      location: 'Harmony Hall', instructor: 'Sunita Pawar', instructorContactId: 'CNT-1020', maxParticipants: 20,
      recurring: 'Daily (Mon-Fri)', status: 'Scheduled',
      assignedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1003', 'CNT-1006', 'CNT-1008', 'CNT-1010'],
      attendedContactIds: [],
      sessionAttendance: { [TODAY]: [] },
      rescheduleHistory: [],
      notificationsSent: [],
      description: 'Interactive group singing and musical reminiscence.'
    },
    {
      id: 'ACT-05', name: 'Evening Meditation & Gratitude', category: 'Meditation', date: TODAY, startTime: '16:45', endTime: '17:15',
      location: 'Quiet Room', instructor: 'Vikram Nair', instructorContactId: 'CNT-1025', maxParticipants: 15,
      recurring: 'Daily', status: 'Scheduled',
      assignedContactIds: ['CNT-1002', 'CNT-1005', 'CNT-1006', 'CNT-1010'],
      attendedContactIds: [],
      sessionAttendance: { [TODAY]: [] },
      rescheduleHistory: [],
      notificationsSent: [],
      description: 'Calm guided mindfulness before day-care departure.'
    },
    {
      id: 'ACT-06', name: 'Newspaper Club & Discussion', category: 'Group Discussions', date: shiftDays(1), startTime: '10:30', endTime: '11:30',
      location: 'Library Corner', instructor: 'Anjali Kulkarni', instructorContactId: 'CNT-1019', maxParticipants: 14,
      recurring: 'Thu, Sat', status: 'Scheduled',
      assignedContactIds: ['CNT-1001', 'CNT-1002', 'CNT-1003'],
      attendedContactIds: [],
      sessionAttendance: {},
      rescheduleHistory: [],
      notificationsSent: [],
      description: 'Current affairs, stories, and tea.'
    },
    {
      id: 'ACT-07', name: 'Watercolor & Paper Craft', category: 'Art and Craft', date: shiftDays(2), startTime: '11:00', endTime: '12:15',
      location: 'Activity Studio', instructor: 'Vikram Nair', instructorContactId: 'CNT-1025', maxParticipants: 12,
      recurring: 'Weekly (Fri)', status: 'Scheduled',
      assignedContactIds: ['CNT-1002', 'CNT-1004', 'CNT-1006', 'CNT-1008'],
      attendedContactIds: [],
      sessionAttendance: {},
      rescheduleHistory: [],
      notificationsSent: [],
      description: 'Fine motor skills & creative expression.'
    }
  ];

  // Module 10: Care Management
  const careTasks = [
    { id: 'CTK-01', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', taskName: 'Morning Assisted Bathing & Dressing', category: 'Bathing Assistance', caregiver: 'Sunita Pawar', scheduledDate: TODAY, scheduledTime: '07:30', priority: 'High', status: 'Completed', completedAt: '08:05', instructions: 'Use anti-slip mat; check skin hydration.', remarks: 'Completed comfortably; vitals normal.' },
    { id: 'CTK-02', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', taskName: 'Morning Medication & Swallow Check', category: 'Medication Assistance', caregiver: 'Anjali Kulkarni', scheduledDate: TODAY, scheduledTime: '08:45', priority: 'High', status: 'Completed', completedAt: '08:52', instructions: 'Administer Clopidogrel with thick warm water.', remarks: 'Taken without coughing.' },
    { id: 'CTK-03', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', taskName: 'Walker Mobility Support to Physio Wing', category: 'Walking Assistance', caregiver: 'Rohan Joshi', scheduledDate: TODAY, scheduledTime: '10:30', priority: 'Medium', status: 'In Progress', completedAt: '', instructions: 'Ensure non-skid footwear; pause if knee discomfort.', remarks: '' },
    { id: 'CTK-04', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', taskName: 'Lunch Meal & Diabetic Portion Supervision', category: 'Meal Assistance', caregiver: 'Sunita Pawar', scheduledDate: TODAY, scheduledTime: '12:45', priority: 'High', status: 'Pending', completedAt: '', instructions: 'Ensure full fluid intake; monitor sugar-free dessert.', remarks: '' },
    { id: 'CTK-05', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', taskName: 'Afternoon Personal Hygiene & Linen Refresh', category: 'Personal Hygiene', caregiver: 'Sunita Pawar', scheduledDate: TODAY, scheduledTime: '14:30', priority: 'Medium', status: 'Pending', completedAt: '', instructions: 'Check pressure points on heels.', remarks: '' },
    { id: 'CTK-06', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', taskName: 'Evening Sundowning Supervision & Walk', category: 'Special Supervision', caregiver: 'Prakash Sawant', scheduledDate: TODAY, scheduledTime: '18:00', priority: 'High', status: 'Pending', completedAt: '', instructions: 'Gentle engagement in courtyard to prevent evening agitation.', remarks: '' },
    { id: 'CTK-07', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', taskName: 'Mobility Assistance to Courtyard', category: 'Mobility Assistance', caregiver: 'Anjali Kulkarni', scheduledDate: '2026-12-01', scheduledTime: '16:00', priority: 'Low', status: 'Missed', completedAt: '', instructions: 'Member preferred resting in room.', remarks: 'Rescheduled for next morning.' }
  ];

  // Module 11: Diet & Nutrition
  const dietPlans = [
    { id: 'DPL-01', name: 'Diabetic Balanced Plan', dietType: 'Diabetic', description: 'Low-GI complex carbs, controlled portions, zero refined sugar.', preferences: 'Millet rotis, methi, clear soups', allergies: 'Peanuts (member-specific)', restrictions: 'No sugar, white rice, or fried snacks', specialInstructions: 'Serve mid-morning buttermilk at 11:00 AM', assignedMembers: 2 },
    { id: 'DPL-02', name: 'Low Sodium Heart Care', dietType: 'Low Sodium', description: 'DASH-inspired senior meals with <1500mg sodium/day.', preferences: 'Steamed vegetables, dal, curd', allergies: 'None', restrictions: 'No pickles, papad, or table salt', specialInstructions: 'Use lemon and herbs for flavour', assignedMembers: 2 },
    { id: 'DPL-03', name: 'Soft & Pureed Low Sodium', dietType: 'Soft Food', description: 'Easy-to-chew and swallow texture for post-stroke or dental recovery.', preferences: 'Khichdi, mashed dalia, stewed apple', allergies: 'None', restrictions: 'No hard nuts, raw fibrous salads', specialInstructions: 'Serve lukewarm; monitor swallow pace', assignedMembers: 2 },
    { id: 'DPL-04', name: 'Regular Senior Nutrition', dietType: 'Regular', description: 'Well-cooked home-style vegetarian meals balanced for senior digestion.', preferences: 'Phulka, dal, seasonal sabzi, fruit', allergies: 'None', restrictions: 'Low spice and minimal oil', specialInstructions: 'Warm water alongside meals', assignedMembers: 3 },
    { id: 'DPL-05', name: 'Post-Op Liquid Nutrition', dietType: 'Liquid Diet', description: 'High-protein clear and full liquids for acute recovery.', preferences: 'Moong dal water, vegetable broth', allergies: 'Lactose free', restrictions: 'No solids', specialInstructions: 'Small 150ml feeds every 2 hours', assignedMembers: 0 },
    { id: 'DPL-06', name: 'Dairy-Free Soft Food', dietType: 'Customized', description: 'Calcium-enriched lactose-free soft menu.', preferences: 'Ragi porridge, almond milk, soft rice', allergies: 'Dairy / Lactose', restrictions: 'No milk, paneer, ghee, or curd', specialInstructions: 'Substitute with soy/almond curd', assignedMembers: 1 }
  ];

  const weeklyMenu = [
    { day: 'Monday', breakfast: 'Oats Upma + Herbal Tea', lunch: 'Jowar Bhakri, Moong Dal, Lauki Sabzi, Curd', snacks: 'Roasted Makhana + Ginger Tea', dinner: 'Vegetable Khichdi + Clear Soup' },
    { day: 'Tuesday', breakfast: 'Ragi Malt + Steamed Idli', lunch: 'Phulka, Toor Dal, Bhindi, Cucumber Salad', snacks: 'Sprouts Chaat + Lemon Water', dinner: 'Dalia Porridge + Steamed Veggies' },
    { day: 'Wednesday', breakfast: 'Poha with Peas + Tulsi Tea', lunch: 'Phulka, Palak Dal, Pumpkin Sabzi, Buttermilk', snacks: 'Stewed Apple + Digestive Biscuit', dinner: 'Moong Dal Chilla + Mint Chutney' },
    { day: 'Thursday', breakfast: 'Suji Upma + Papaya Bowl', lunch: 'Bajra Roti, Masoor Dal, Tinda, Curd', snacks: 'Fruit Custard (Sugar-free) + Tea', dinner: 'Soft Rice, Rasam, Mashed Potato' },
    { day: 'Friday', breakfast: 'Besan Chilla + Herbal Tea', lunch: 'Phulka, Chana Dal, Spinach Sabzi, Salad', snacks: 'Boiled Sweet Corn + Tea', dinner: 'Oats & Lentil Soup + Soft Toast' },
    { day: 'Saturday', breakfast: 'Dalia Upma + Warm Milk/Soy', lunch: 'Phulka, Kadhi, Jeera Aloo, Khichdi', snacks: 'Bhel (Low Sodium) + Kokum Drink', dinner: 'Vegetable Pulao (Soft) + Raita' }
  ];

  const mealTracking = [
    { id: 'ML-01', date: TODAY, contactId: 'CNT-1001', memberName: 'Raghavendra Rao', dietPlan: 'Diabetic Balanced Plan', category: 'Breakfast', menuItem: 'Poha with Peas + Sugar-free Tea', status: 'Consumed (Full)', servedTime: '09:15', caregiverRemarks: 'Enjoyed breakfast' },
    { id: 'ML-02', date: TODAY, contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', dietPlan: 'Soft Diabetic Diet', category: 'Breakfast', menuItem: 'Soft Oats Porridge', status: 'Consumed (Partial)', servedTime: '08:30', caregiverRemarks: 'Ate 70%, hydrated well' },
    { id: 'ML-03', date: TODAY, contactId: 'CNT-1008', memberName: 'Nalini Banerjee', dietPlan: 'Soft & Pureed Low Sodium', category: 'Breakfast', menuItem: 'Smooth Ragi Malt', status: 'Consumed (Full)', servedTime: '08:40', caregiverRemarks: 'Swallowed smoothly under supervision' },
    { id: 'ML-04', date: TODAY, contactId: 'CNT-1001', memberName: 'Raghavendra Rao', dietPlan: 'Diabetic Balanced Plan', category: 'Lunch', menuItem: 'Phulka, Palak Dal, Pumpkin', status: 'Scheduled', servedTime: '', caregiverRemarks: '' },
    { id: 'ML-05', date: TODAY, contactId: 'CNT-1002', memberName: 'Sushila Gokhale', dietPlan: 'Low Sodium Heart Care', category: 'Lunch', menuItem: 'Phulka, Palak Dal (No salt top-up)', status: 'Scheduled', servedTime: '', caregiverRemarks: '' },
    { id: 'ML-06', date: TODAY, contactId: 'CNT-1006', memberName: 'Vasudha Chitale', dietPlan: 'Dairy-Free Soft Food', category: 'Lunch', menuItem: 'Soft Phulka, Palak Dal (No ghee)', status: 'Scheduled', servedTime: '', caregiverRemarks: '' }
  ];

  // Module 12: Room & Bed Management
  const rooms = [
    {
      roomNo: 'R-101', roomType: 'Shared', usageType: 'Day Care Resting Zone', floor: 'Ground Floor', capacity: 4,
      facilities: ['Recliner & Semi-Fowler Beds', 'Nurse Call Bell', 'AC'], description: 'Afternoon rest & recovery beds for Day Care members.', status: 'Active',
      beds: [
        { bedNo: 'R-101-A', status: 'Occupied', occupantContactId: 'CNT-1003', occupantName: 'Harishchandra Mehta', accommodationType: 'Temporary Day Resting', allocationDate: TODAY, expectedCheckOut: TODAY, remarks: 'Afternoon rest 13:30-15:00' },
        { bedNo: 'R-101-B', status: 'Available', occupantContactId: '', occupantName: '', accommodationType: '', allocationDate: '', expectedCheckOut: '', remarks: '' },
        { bedNo: 'R-101-C', status: 'Available', occupantContactId: '', occupantName: '', accommodationType: '', allocationDate: '', expectedCheckOut: '', remarks: '' },
        { bedNo: 'R-101-D', status: 'Under Maintenance', occupantContactId: '', occupantName: '', accommodationType: '', allocationDate: '', expectedCheckOut: '', remarks: 'Mattress sanitization' }
      ]
    },
    {
      roomNo: 'R-102', roomType: 'Double', usageType: 'Residential Wing', floor: '1st Floor', capacity: 2,
      facilities: ['Attached Accessible Bath', 'Grab Bars', 'Oxygen Point', 'Balcony'], description: 'Twin-sharing residential room overlooking courtyard.', status: 'Active',
      beds: [
        { bedNo: 'R-102-A', status: 'Occupied', occupantContactId: 'CNT-1006', occupantName: 'Vasudha Chitale', accommodationType: 'Permanent Residential', allocationDate: '2026-10-28', expectedCheckOut: '', remarks: 'Long-term resident' },
        { bedNo: 'R-102-B', status: 'Reserved', occupantContactId: 'CNT-1012', occupantName: 'Sarojini Kapoor (Provisional)', accommodationType: 'Overnight / Short Stay', allocationDate: '2027-01-05', expectedCheckOut: '2027-01-26', remarks: 'Reserved pending lead conversion' }
      ]
    },
    {
      roomNo: 'R-104', roomType: 'Double', usageType: 'Residential Wing', floor: '1st Floor', capacity: 2,
      facilities: ['Attached Bath', 'Anti-skid Flooring', 'Nurse Call'], description: 'Quiet east-facing twin residential room.', status: 'Active',
      beds: [
        { bedNo: 'R-104-A', status: 'Occupied', occupantContactId: 'CNT-1010', occupantName: 'Padmavati Nair', accommodationType: 'Permanent Residential', allocationDate: '2026-12-01', expectedCheckOut: '', remarks: 'Long-term resident' },
        { bedNo: 'R-104-B', status: 'Available', occupantContactId: '', occupantName: '', accommodationType: '', allocationDate: '', expectedCheckOut: '', remarks: '' }
      ]
    },
    {
      roomNo: 'R-201', roomType: 'Single', usageType: 'Residential Wing', floor: '2nd Floor', capacity: 1,
      facilities: ['Private Suite', 'Electric Care Bed', '24x7 Monitor', 'Family Sofa'], description: 'Single memory-care assisted residential suite.', status: 'Active',
      beds: [{ bedNo: 'R-201-A', status: 'Occupied', occupantContactId: 'CNT-1005', occupantName: 'Dattatraya Kulkarni', accommodationType: 'Permanent Residential', allocationDate: '2026-05-05', expectedCheckOut: '', remarks: 'Dementia care setup' }]
    },
    {
      roomNo: 'R-204', roomType: 'Single', usageType: 'Residential Wing', floor: '2nd Floor', capacity: 1,
      facilities: ['Private Suite', 'Rehab Rails', 'Attached Bath'], description: 'Single assisted residential suite near nurse station.', status: 'Active',
      beds: [{ bedNo: 'R-204-A', status: 'Occupied', occupantContactId: 'CNT-1008', occupantName: 'Nalini Banerjee', accommodationType: 'Permanent Residential', allocationDate: '2026-11-18', expectedCheckOut: '', remarks: 'Post-stroke care' }]
    },
    {
      roomNo: 'R-205', roomType: 'Single', usageType: 'Residential Wing', floor: '2nd Floor', capacity: 1,
      facilities: ['Private Suite', 'Garden View', 'Attached Bath'], description: 'Private single suite ready for admission.', status: 'Active',
      beds: [{ bedNo: 'R-205-A', status: 'Available', occupantContactId: '', occupantName: '', accommodationType: '', allocationDate: '', expectedCheckOut: '', remarks: 'Sanitized & ready' }]
    }
  ];

  // Module 13: Visitor Management
  const visitors = [
    { id: 'VIS-01', visitorName: 'Milind Kulkarni', mobile: '+91 97654 88101', relationship: 'Son', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', purpose: 'Morning Care Check-in & Medicines Drop-off', entryDate: TODAY, entryTime: '10:10', exitTime: '', status: 'Currently Visiting', remarks: 'Met Dr. Deshmukh as well' },
    { id: 'VIS-02', visitorName: 'Shruti Paranjape', mobile: '+91 98220 99881', relationship: 'Daughter', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', purpose: 'Family Visit & Lunch', entryDate: TODAY, entryTime: '11:45', exitTime: '', status: 'Currently Visiting', remarks: 'Approved home-made sweets checked with nutritionist' },
    { id: 'VIS-03', visitorName: 'Siddharth Rao', mobile: '+91 98231 55001', relationship: 'Son', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', purpose: 'Morning Drop-off & Fee Discussion', entryDate: TODAY, entryTime: '08:45', exitTime: '09:15', status: 'Checked Out', remarks: 'Spoke with Neha regarding annual upgrade' },
    { id: 'VIS-04', visitorName: 'Kiran Mehta', mobile: '+91 98811 22334', relationship: 'Daughter', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', purpose: 'Physiotherapy Progress Review', entryDate: '2026-12-01', entryTime: '16:30', exitTime: '17:20', status: 'Checked Out', remarks: 'Picked up member after evening tea' }
  ];

  // Module 14: Incident Management
  const incidents = [
    { id: 'INC-101', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', incidentType: 'Fall', severity: 'Medium', date: TODAY, time: '06:50', location: 'Room 201 Washroom Threshold', description: 'Member slipped slightly while stepping out of washroom before morning assistance arrived. No head impact.', immediateAction: 'Assisted back to bed, applied ice pack to left knee, vitals recorded immediately (BP 130/80, Pulse 78).', staffInvolved: 'Prakash Sawant, Dr. Meera Deshmukh', doctorInformed: true, familyInformed: true, followUpDetails: 'Son Milind Kulkarni visited at 10:10. Extra grab rail requested; X-ray not needed per Dr. Deshmukh.', status: 'Follow-up Required' },
    { id: 'INC-102', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', incidentType: 'Sudden Illness', severity: 'Low', date: '2026-11-30', time: '14:15', location: 'Recreation Lounge', description: 'Reported mild dizziness after standing up quickly from carrom table.', immediateAction: 'Seated immediately, offered ORS hydration, checked BP (110/70). Rested 45 mins in R-101.', staffInvolved: 'Anjali Kulkarni', doctorInformed: true, familyInformed: true, followUpDetails: 'Dr. Deshmukh advised slower posture transitions; daughter informed at pick-up.', status: 'Resolved' },
    { id: 'INC-103', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', incidentType: 'Injury', severity: 'Low', date: '2026-11-26', time: '11:20', location: 'Garden Path', description: 'Minor skin abrasion on right forearm brushing against planter edge.', immediateAction: 'Cleaned with antiseptic, sterile dressing applied.', staffInvolved: 'Sunita Pawar', doctorInformed: true, familyInformed: false, followUpDetails: 'Dressing changed on Nov 28; healing cleanly.', status: 'Under Investigation' }
  ];

  // Recent Activity Log (for Dashboard Recent Activities panel)
  const recentActivityLog = [
    { id: 'ACTLOG-01', category: 'Citizen Check-in', title: 'Chandrakant Joshi checked in for Day Care', subject: 'Chandrakant Joshi (CNT-1013)', date: TODAY, time: '10:30', icon: 'how_to_reg', tone: 'success', route: '#attendance' },
    { id: 'ACTLOG-02', category: 'Payment Received', title: 'Collected ₹12,500 via UPI (INV-2026-086)', subject: 'Chandrakant Joshi (CNT-1013)', date: TODAY, time: '10:25', icon: 'payments', tone: 'primary', route: '#billing-payments' },
    { id: 'ACTLOG-03', category: 'New Registration', title: 'Registered new Day Care Citizen SCM-111', subject: 'Chandrakant Joshi (CNT-1013)', date: TODAY, time: '10:15', icon: 'person_add', tone: 'info', route: '#member-directory' },
    { id: 'ACTLOG-04', category: 'Lead Conversion', title: 'Converted Lead LD-305 to Active Membership', subject: 'Chandrakant Joshi (LD-305)', date: TODAY, time: '10:12', icon: 'verified', tone: 'success', route: '#leads' },
    { id: 'ACTLOG-05', category: 'Room Allocation', title: 'Allocated Room 104 / Bed A (Residential)', subject: 'Padmavati Nair (CNT-1010)', date: shiftDays(-1), time: '14:20', icon: 'bed', tone: 'info', route: '#room-bed-management' },
    { id: 'ACTLOG-06', category: 'Payment Received', title: 'Collected ₹6,500 Physiotherapy Add-on', subject: 'Raghavendra Rao (CNT-1001)', date: shiftDays(-1), time: '11:40', icon: 'payments', tone: 'primary', route: '#billing-payments' },
    { id: 'ACTLOG-07', category: 'Membership Renewal', title: 'Renewed Weekly Recreation Pass (MEM-2004)', subject: 'Kamala Iyer (CNT-1004)', date: shiftDays(-4), time: '09:45', icon: 'autorenew', tone: 'success', route: '#memberships' }
  ];

  // Ping Platform Existing Modules
  const pingConsultations = [
    { id: 'CON-501', contactId: 'CNT-1001', patient: 'Raghavendra Rao', specialist: 'Rohan Joshi (Physiotherapist)', date: TODAY, time: '11:30', focus: 'Knee Osteoarthritis Mobility', status: 'Scheduled' },
    { id: 'CON-502', contactId: 'CNT-1003', patient: 'Harishchandra Mehta', specialist: 'Rohan Joshi (Physiotherapist)', date: TODAY, time: '10:30', focus: 'Post-Hip Replacement Gait Training', status: 'In Progress' },
    { id: 'CON-503', contactId: 'CNT-1008', patient: 'Nalini Banerjee', specialist: 'Dr. Meera Deshmukh', date: shiftDays(1), time: '10:00', focus: 'Post-Stroke Swallow & Neuro Review', status: 'Scheduled' }
  ];

  const whatsappTemplates = [
    { id: 'WA-01', name: 'daily_checkin_family_alert', category: 'Attendance', preview: 'Hello {{1}}, {{2}} has safely checked in at Thinkonic Senior Care at {{3}}. Morning vitals are stable.' },
    { id: 'WA-02', name: 'membership_renewal_reminder', category: 'Billing', preview: 'Dear {{1}}, the Senior Care membership ({{2}}) for {{3}} is due for renewal on {{4}}. Amount: ₹{{5}}.' },
    { id: 'WA-03', name: 'daily_care_summary', category: 'Care', preview: 'Daily Update for {{1}}: Meals consumed well, participated in {{2}}, and afternoon vitals recorded.' }
  ];

  // Paid Specialized Services — Specialists (linked strictly to Contacts & Users)
  const specialistProfiles = [
    { contactId: 'CNT-1026', name: 'Rohan Joshi', designation: 'Physiotherapist', specialization: 'Clinical Physiotherapy, Orthopedic & Gait Rehab', clinicalAuthorized: true, workingHours: '09:00 - 18:00', availability: 'Mon–Sat', location: 'Physiotherapy Wing' },
    { contactId: 'CNT-1029', name: 'Dr. Sneha Patankar', designation: 'Occupational & Rehabilitation Specialist', specialization: 'Post-Stroke Rehabilitation, Occupational & Swallow Therapy', clinicalAuthorized: true, workingHours: '09:30 - 17:30', availability: 'Mon–Sat', location: 'Rehab Therapy Suite' },
    { contactId: 'CNT-1017', name: 'Dr. Meera Deshmukh', designation: 'Senior Care Physician', specialization: 'Clinical Rehabilitation Oversight & Therapeutic Consults', clinicalAuthorized: true, workingHours: '08:00 - 16:00', availability: 'Mon–Sat', location: 'Clinical Room 1' },
    { contactId: 'CNT-1025', name: 'Vikram Nair', designation: 'Senior Fitness & Yoga Trainer', specialization: 'One-on-One Personal Training & Personalized Exercise', clinicalAuthorized: false, workingHours: '07:00 - 14:00', availability: 'Mon–Sat', location: 'Fitness & Courtyard Studio' }
  ];

  // Paid Specialized Services Catalogue
  const paidServicesCatalog = [
    {
      serviceId: 'SRV-01', serviceName: 'Clinical Physiotherapy Session', serviceCategory: 'Clinical Physiotherapy',
      description: 'Targeted joint mobilization, pain relief electrotherapy, and neuromuscular strengthening.',
      assignedSpecialistContactId: 'CNT-1026', assignedSpecialistName: 'Rohan Joshi', isClinical: true,
      sessionDuration: 45, pricingType: 'Per Session', basePrice: 1200, packageSessions: 5, packageDiscount: 1000, taxPercent: 0, finalPayableAmount: 1200,
      availability: 'Mon–Sat (09:00–18:00)', location: 'Physiotherapy Wing', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-02', serviceName: 'Individualized Physical Rehabilitation', serviceCategory: 'Individualized Physical Rehabilitation',
      description: '1-on-1 functional recovery program tailored for stroke, cardiac, or neurological mobility deficits.',
      assignedSpecialistContactId: 'CNT-1029', assignedSpecialistName: 'Dr. Sneha Patankar', isClinical: true,
      sessionDuration: 60, pricingType: 'Package', basePrice: 1500, packageSessions: 10, packageDiscount: 3750, taxPercent: 0, finalPayableAmount: 11250,
      availability: 'Mon–Sat (09:30–17:30)', location: 'Rehab Therapy Suite', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-03', serviceName: 'Mobility and Balance Training', serviceCategory: 'Mobility and Balance Training',
      description: 'Fall-prevention gait retraining, vestibular stability, and walker/cane confidence drills.',
      assignedSpecialistContactId: 'CNT-1026', assignedSpecialistName: 'Rohan Joshi', isClinical: true,
      sessionDuration: 45, pricingType: 'Per Session', basePrice: 1100, packageSessions: 1, packageDiscount: 0, taxPercent: 0, finalPayableAmount: 1100,
      availability: 'Mon–Sat (09:00–18:00)', location: 'Physiotherapy Wing', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-04', serviceName: 'Post-Injury Rehabilitation', serviceCategory: 'Post-Injury Rehabilitation',
      description: 'Post-fracture and post-surgical orthopedic recovery (hip, knee, shoulder ROM restoration).',
      assignedSpecialistContactId: 'CNT-1026', assignedSpecialistName: 'Rohan Joshi', isClinical: true,
      sessionDuration: 60, pricingType: 'Hourly', basePrice: 1400, packageSessions: 1, packageDiscount: 0, taxPercent: 0, finalPayableAmount: 1400,
      availability: 'Mon–Sat (09:00–18:00)', location: 'Physiotherapy Wing', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-05', serviceName: 'Specialized Therapeutic Sessions', serviceCategory: 'Specialized Therapeutic Sessions',
      description: 'Occupational therapy for ADL independence, fine motor dexterity, and swallow coordination.',
      assignedSpecialistContactId: 'CNT-1029', assignedSpecialistName: 'Dr. Sneha Patankar', isClinical: true,
      sessionDuration: 45, pricingType: 'Per Session', basePrice: 1350, packageSessions: 1, packageDiscount: 0, taxPercent: 0, finalPayableAmount: 1350,
      availability: 'Mon–Fri (10:00–17:00)', location: 'Rehab Therapy Suite', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-06', serviceName: 'One-on-One Personal Training', serviceCategory: 'One-on-One Personal Training',
      description: 'Supervised resistance, core posture, and breathing conditioning for active seniors.',
      assignedSpecialistContactId: 'CNT-1025', assignedSpecialistName: 'Vikram Nair', isClinical: false,
      sessionDuration: 45, pricingType: 'Package', basePrice: 750, packageSessions: 8, packageDiscount: 600, taxPercent: 0, finalPayableAmount: 5400,
      availability: 'Mon–Sat (07:00–14:00)', location: 'Fitness & Courtyard Studio', status: 'Active', includedInPlanIds: []
    },
    {
      serviceId: 'SRV-07', serviceName: 'Personalized Exercise Programs', serviceCategory: 'Personalized Exercise Programs',
      description: 'Customized low-impact chair and mat progression plan with weekly form checkups.',
      assignedSpecialistContactId: 'CNT-1025', assignedSpecialistName: 'Vikram Nair', isClinical: false,
      sessionDuration: 30, pricingType: 'Per Session', basePrice: 650, packageSessions: 1, packageDiscount: 0, taxPercent: 0, finalPayableAmount: 650,
      availability: 'Mon–Sat (07:00–14:00)', location: 'Fitness & Courtyard Studio', status: 'Active', includedInPlanIds: ['PLN-09']
    },
    {
      serviceId: 'SRV-08', serviceName: 'Geriatric Clinical Wellness Consult', serviceCategory: 'Other Custom Professional Services',
      description: 'Extended individualized geriatric care review and family rehabilitation roadmap.',
      assignedSpecialistContactId: 'CNT-1017', assignedSpecialistName: 'Dr. Meera Deshmukh', isClinical: true,
      sessionDuration: 45, pricingType: 'Custom', basePrice: 1800, packageSessions: 1, packageDiscount: 0, taxPercent: 0, finalPayableAmount: 1800,
      availability: 'Mon–Sat (08:00–16:00)', location: 'Clinical Room 1', status: 'Active', includedInPlanIds: []
    }
  ];

  // Purchased Citizen Service Packages (deducted ONLY upon session completion)
  const servicePackages = [
    {
      packageId: 'PKG-301', packageName: 'Physiotherapy – 5 Sessions', serviceId: 'SRV-01', serviceName: 'Clinical Physiotherapy Session',
      contactId: 'CNT-1001', memberName: 'Raghavendra Rao', membershipId: 'MEM-2001',
      totalSessions: 5, usedSessions: 2, remainingSessions: 3,
      purchaseDate: shiftDays(-10), expiryDate: shiftDays(50),
      price: 6000, discount: 1000, taxAmount: 0, netAmount: 5000, paidAmount: 5000, paymentStatus: 'Paid', invoiceNo: 'INV-2026-088', status: 'Active'
    },
    {
      packageId: 'PKG-302', packageName: 'Rehabilitation – 10 Sessions', serviceId: 'SRV-02', serviceName: 'Individualized Physical Rehabilitation',
      contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', membershipId: 'MEM-2003',
      totalSessions: 10, usedSessions: 3, remainingSessions: 7,
      purchaseDate: shiftDays(-14), expiryDate: shiftDays(75),
      price: 15000, discount: 3750, taxAmount: 0, netAmount: 11250, paidAmount: 11250, paymentStatus: 'Paid', invoiceNo: 'INV-2026-089', status: 'Active'
    },
    {
      packageId: 'PKG-303', packageName: 'Personal Training – 8 Sessions', serviceId: 'SRV-06', serviceName: 'One-on-One Personal Training',
      contactId: 'CNT-1002', memberName: 'Sushila Gokhale', membershipId: 'MEM-2002',
      totalSessions: 8, usedSessions: 1, remainingSessions: 7,
      purchaseDate: shiftDays(-4), expiryDate: shiftDays(56),
      price: 6000, discount: 600, taxAmount: 0, netAmount: 5400, paidAmount: 2700, paymentStatus: 'Partial', invoiceNo: 'INV-2026-090', status: 'Active'
    }
  ];

  // Individually Booked Paid Specialized Sessions
  const paidSessions = [
    {
      sessionId: 'SES-501', contactId: 'CNT-1008', memberName: 'Nalini Banerjee', memberType: 'Residential', membershipId: 'MEM-2008',
      serviceId: 'SRV-02', serviceName: 'Individualized Physical Rehabilitation', serviceCategory: 'Individualized Physical Rehabilitation',
      specialistContactId: 'CNT-1029', specialistName: 'Dr. Sneha Patankar', location: 'Rehab Therapy Suite',
      date: shiftDays(-1), startTime: '10:00', endTime: '11:00', duration: 60,
      pricingMode: 'Single Session', packageId: '', amount: 1500, paidAmount: 1500, refundedAmount: 0,
      paymentStatus: 'Paid', sessionStatus: 'Completed', invoiceNo: 'INV-2026-092',
      reason: 'Post-stroke right upper-limb grip recovery', instructions: 'Monitor fatigue & BP mid-session.', internalNotes: 'Responded well to pegboard exercises.',
      clinicalNotes: 'ROM shoulder flexion improved +10 deg; swallow clearance stable.', recommendations: 'Continue 3x/week hand-dexterity drills.', nextSessionDate: shiftDays(1),
      attendanceMarked: true,
      auditLog: [
        { timestamp: `${shiftDays(-1)} 11:05`, action: 'Session Completed', actor: 'Dr. Sneha Patankar', details: 'Marked completed with clinical progress note' },
        { timestamp: `${shiftDays(-2)} 15:00`, action: 'Session Booked', actor: 'Demo Owner', details: 'Single session booked (INV-2026-092)' }
      ]
    },
    {
      sessionId: 'SES-502', contactId: 'CNT-1001', memberName: 'Raghavendra Rao', memberType: 'Day Care', membershipId: 'MEM-2001',
      serviceId: 'SRV-01', serviceName: 'Clinical Physiotherapy Session', serviceCategory: 'Clinical Physiotherapy',
      specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi', location: 'Physiotherapy Wing',
      date: TODAY, startTime: '11:30', endTime: '12:15', duration: 45,
      pricingMode: 'Package Deduction', packageId: 'PKG-301', amount: 1000, paidAmount: 1000, refundedAmount: 0,
      paymentStatus: 'Paid', sessionStatus: 'In Progress', invoiceNo: 'INV-2026-088',
      reason: 'Knee osteoarthritis pain modulation', instructions: 'Use warm pack before quad sets.', internalNotes: 'Using PKG-301 (will deduct only when completed).',
      clinicalNotes: 'Mild crepitus on left knee; pain VAS 3/10.', recommendations: 'Avoid deep squats during chair yoga.', nextSessionDate: shiftDays(2),
      attendanceMarked: true,
      auditLog: [
        { timestamp: `${TODAY} 11:30`, action: 'Attendance & Start', actor: 'Rohan Joshi', details: 'Checked in for PKG-301 session' }
      ]
    },
    {
      sessionId: 'SES-503', contactId: 'CNT-1006', memberName: 'Vasudha Chitale', memberType: 'Residential', membershipId: 'MEM-2006',
      serviceId: 'SRV-03', serviceName: 'Mobility and Balance Training', serviceCategory: 'Mobility and Balance Training',
      specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi', location: 'Physiotherapy Wing',
      date: TODAY, startTime: '14:30', endTime: '15:15', duration: 45,
      pricingMode: 'Single Session', packageId: '', amount: 1100, paidAmount: 0, refundedAmount: 0,
      paymentStatus: 'Pending', sessionStatus: 'Confirmed', invoiceNo: 'INV-2026-091',
      reason: 'Gait confidence & washroom transfer balance', instructions: 'Keep gait belt ready.', internalNotes: 'Invoice INV-2026-091 pending collection.',
      clinicalNotes: '', recommendations: 'Tandem stance 20s progression.', nextSessionDate: '',
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${TODAY} 09:20`, action: 'Session Confirmed', actor: 'Anjali Kulkarni', details: 'Confirmed afternoon slot with specialist Rohan Joshi' }
      ]
    },
    {
      sessionId: 'SES-504', contactId: 'CNT-1003', memberName: 'Harishchandra Mehta', memberType: 'Day Care', membershipId: 'MEM-2003',
      serviceId: 'SRV-02', serviceName: 'Individualized Physical Rehabilitation', serviceCategory: 'Individualized Physical Rehabilitation',
      specialistContactId: 'CNT-1029', specialistName: 'Dr. Sneha Patankar', location: 'Rehab Therapy Suite',
      date: TODAY, startTime: '16:00', endTime: '17:00', duration: 60,
      pricingMode: 'Package Deduction', packageId: 'PKG-302', amount: 1125, paidAmount: 1125, refundedAmount: 0,
      paymentStatus: 'Paid', sessionStatus: 'Booked', invoiceNo: 'INV-2026-089',
      reason: 'Post-hip replacement stair-climbing progression', instructions: 'Walker check before corridor lap.', internalNotes: 'Linked to PKG-302 (7 sessions remaining until completed).',
      clinicalNotes: '', recommendations: '', nextSessionDate: shiftDays(2),
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${TODAY} 10:00`, action: 'Session Booked', actor: 'Demo Owner', details: 'Booked against package PKG-302' }
      ]
    },
    {
      sessionId: 'SES-505', contactId: 'CNT-1002', memberName: 'Sushila Gokhale', memberType: 'Day Care', membershipId: 'MEM-2002',
      serviceId: 'SRV-06', serviceName: 'One-on-One Personal Training', serviceCategory: 'One-on-One Personal Training',
      specialistContactId: 'CNT-1025', specialistName: 'Vikram Nair', location: 'Fitness & Courtyard Studio',
      date: shiftDays(1), startTime: '10:30', endTime: '11:15', duration: 45,
      pricingMode: 'Package Deduction', packageId: 'PKG-303', amount: 675, paidAmount: 338, refundedAmount: 0,
      paymentStatus: 'Partial', sessionStatus: 'Confirmed', invoiceNo: 'INV-2026-090',
      reason: 'Core posture & light resistance band training', instructions: 'Check resting BP before session.', internalNotes: 'PKG-303 installment balance pending.',
      clinicalNotes: '', recommendations: 'Light theraband rows 2x10.', nextSessionDate: '',
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${TODAY} 12:15`, action: 'Session Confirmed', actor: 'Vikram Nair', details: 'Scheduled for morning fitness slot' }
      ]
    },
    {
      sessionId: 'SES-506', contactId: 'CNT-1004', memberName: 'Kamala Iyer', memberType: 'Day Care', membershipId: 'MEM-2004',
      serviceId: 'SRV-01', serviceName: 'Clinical Physiotherapy Session', serviceCategory: 'Clinical Physiotherapy',
      specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi', location: 'Physiotherapy Wing',
      date: shiftDays(-1), startTime: '15:00', endTime: '15:45', duration: 45,
      pricingMode: 'Single Session', packageId: '', amount: 1200, paidAmount: 0, refundedAmount: 1200,
      paymentStatus: 'Refunded', sessionStatus: 'Cancelled', invoiceNo: 'INV-2026-093',
      reason: 'Cervical stiffness therapy', instructions: '', internalNotes: 'Member unwell prior to visit; full refund issued via UPI.',
      clinicalNotes: '', recommendations: 'Rebook once rested.', nextSessionDate: '',
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${shiftDays(-1)} 14:00`, action: 'Cancelled & Refunded', actor: 'Demo Owner', details: '100% refund (₹1,200) processed on INV-2026-093' }
      ]
    },
    {
      sessionId: 'SES-507', contactId: 'CNT-1005', memberName: 'Dattatraya Kulkarni', memberType: 'Residential', membershipId: 'MEM-2005',
      serviceId: 'SRV-07', serviceName: 'Personalized Exercise Programs', serviceCategory: 'Personalized Exercise Programs',
      specialistContactId: 'CNT-1025', specialistName: 'Vikram Nair', location: 'Fitness & Courtyard Studio',
      date: shiftDays(2), startTime: '11:30', endTime: '12:00', duration: 30,
      pricingMode: 'Membership Included', packageId: '', amount: 0, paidAmount: 0, refundedAmount: 0,
      paymentStatus: 'Included in Plan', sessionStatus: 'Rescheduled', invoiceNo: '',
      reason: 'Structured morning seated circulation routine', instructions: 'Needs dementia caregiver accompaniment.', internalNotes: 'Included per Residential Full Care configuration (PLN-09).',
      clinicalNotes: '', recommendations: '', nextSessionDate: '',
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${TODAY} 13:10`, action: 'Rescheduled', actor: 'Anjali Kulkarni', details: 'Moved to 11:30 slot after lunch timing review' }
      ]
    },
    {
      sessionId: 'SES-508', contactId: 'CNT-1007', memberName: 'Mohanlal Verma', memberType: 'Day Care', membershipId: 'MEM-2007',
      serviceId: 'SRV-04', serviceName: 'Post-Injury Rehabilitation', serviceCategory: 'Post-Injury Rehabilitation',
      specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi', location: 'Physiotherapy Wing',
      date: shiftDays(-2), startTime: '12:00', endTime: '13:00', duration: 60,
      pricingMode: 'Single Session', packageId: '', amount: 1400, paidAmount: 0, refundedAmount: 0,
      paymentStatus: 'Pending', sessionStatus: 'No Show', invoiceNo: '',
      reason: 'Shoulder ROM assessment', instructions: '', internalNotes: 'Citizen did not attend day care; family contacted.',
      clinicalNotes: '', recommendations: 'Follow up with family before rescheduling.', nextSessionDate: '',
      attendanceMarked: false,
      auditLog: [
        { timestamp: `${shiftDays(-2)} 12:30`, action: 'Marked No Show', actor: 'Rohan Joshi', details: 'Citizen absent from facility' }
      ]
    }
  ];

  // Parent Ping Module 08: Consultations (Clinical Assessments, Diagnosis, Visit Types & Billing)
  const consultations = [
    {
      consultationId: 'CNS-701', contactId: 'CNT-1001', patientName: 'Raghavendra Rao',
      date: shiftDays(-3), time: '10:30', visitType: 'New Assessment',
      doctorContactId: 'CNT-1017', doctorName: 'Dr. Meera Deshmukh',
      diagnosis: 'Mild Bilateral Knee Osteoarthritis & Glycemic Monitoring',
      assessmentNotes: 'Mild crepitus bilateral knees; VAS pain 3/10 during stairs; no effusion.',
      treatmentPlan: 'Prescribed 10-Session Physio Package; quad isometric strengthening & warm compress.',
      charge: 800, paidAmount: 800, balance: 0, paymentMode: 'UPI', invoiceNo: 'INV-2026-081',
      status: 'Completed', completedAt: `${shiftDays(-3)} 11:05`, reopenedBy: ''
    },
    {
      consultationId: 'CNS-702', contactId: 'CNT-1003', patientName: 'Harishchandra Mehta',
      date: TODAY, time: '11:00', visitType: 'Follow-up',
      doctorContactId: 'CNT-1018', doctorName: 'Dr. Arvind Kelkar',
      diagnosis: 'Post Right Hip Replacement — Phase 2 Gait Mobility Review',
      assessmentNotes: 'Hip flexion 95 deg; walker gait steady over 40m corridor.',
      treatmentPlan: 'Continue supervised gait & balance progression; transition to single-point cane next week.',
      charge: 1000, paidAmount: 500, balance: 500, paymentMode: 'UPI', invoiceNo: 'INV-2026-085',
      status: 'Open', completedAt: '', reopenedBy: ''
    },
    {
      consultationId: 'CNS-703', contactId: 'CNT-1008', patientName: 'Nalini Banerjee',
      date: shiftDays(1), time: '10:00', visitType: 'Follow-up',
      doctorContactId: 'CNT-1029', doctorName: 'Dr. Sneha Patankar',
      diagnosis: 'Post-Stroke Upper Limb Dexterity & Swallow Check',
      assessmentNotes: 'Scheduled neuro-rehab reassessment with family review.',
      treatmentPlan: 'Assess grip strength & speech/swallow fatigue score.',
      charge: 900, paidAmount: 0, balance: 900, paymentMode: 'Pending', invoiceNo: 'INV-2026-083',
      status: 'Open', completedAt: '', reopenedBy: ''
    },
    {
      consultationId: 'CNS-704', contactId: 'CNT-1004', patientName: 'Kamala Iyer',
      date: shiftDays(-7), time: '12:15', visitType: 'Discharge Visit',
      doctorContactId: 'CNT-1017', doctorName: 'Dr. Meera Deshmukh',
      diagnosis: 'Benign Positional Vertigo — Stabilized Discharge Review',
      assessmentNotes: 'Symptom-free on Epley maneuver follow-up; vitals stable.',
      treatmentPlan: 'Continue slow posture changes during morning yoga.',
      charge: 700, paidAmount: 700, balance: 0, paymentMode: 'Cash', invoiceNo: '',
      status: 'Completed', completedAt: `${shiftDays(-7)} 12:45`, reopenedBy: ''
    }
  ];

  // Parent Ping Module 6: Package Types (Exact reusable packages from Parent Website)
  const parentPackageTypes = [
    { typeId: 'PKT-01', name: '20-Session Sports Recovery', sessions: 20, price: 15000, validityDays: 120, description: 'Extended multi-month physiotherapy & recovery sessions.' },
    { typeId: 'PKT-02', name: '5-Session Rehab Pack', sessions: 5, price: 4500, validityDays: null, description: 'Focused 5-session rehabilitation bundle with no expiry.' },
    { typeId: 'PKT-03', name: '10-Session Physio Package', sessions: 10, price: 8000, validityDays: 90, description: 'Standard 10-session clinical physiotherapy package valid 90 days.' }
  ];

  // Parent Ping Module 6: Patient Packages Assigned to Contacts
  const patientPackages = [
    {
      patientPackageId: 'PPK-101', contactId: 'CNT-1001', contactName: 'Raghavendra Rao',
      packageTypeId: 'PKT-03', packageName: '10-Session Physio Package',
      totalSessions: 10, usedSessions: 3, remainingSessions: 7,
      purchaseDate: shiftDays(-15), expiryDate: shiftDays(75),
      price: 8000, paidAmount: 8000, outstandingAmount: 0, paymentMode: 'UPI', paymentStatus: 'Paid',
      invoiceNo: 'INV-2026-088', status: 'Active'
    },
    {
      patientPackageId: 'PPK-102', contactId: 'CNT-1003', contactName: 'Harishchandra Mehta',
      packageTypeId: 'PKT-02', packageName: '5-Session Rehab Pack',
      totalSessions: 5, usedSessions: 4, remainingSessions: 1,
      purchaseDate: shiftDays(-20), expiryDate: '', // No expiry
      price: 4500, paidAmount: 3000, outstandingAmount: 1500, paymentMode: 'UPI', paymentStatus: 'Partial',
      invoiceNo: 'INV-2026-089', status: 'Renewal Pending'
    },
    {
      patientPackageId: 'PPK-103', contactId: 'CNT-1002', contactName: 'Sushila Gokhale',
      packageTypeId: 'PKT-03', packageName: '10-Session Physio Package',
      totalSessions: 10, usedSessions: 1, remainingSessions: 9,
      purchaseDate: shiftDays(-4), expiryDate: shiftDays(86),
      price: 8000, paidAmount: 3000, outstandingAmount: 5000, paymentMode: 'Card', paymentStatus: 'Partial',
      invoiceNo: 'INV-2026-090', status: 'Active'
    }
  ];

  // Individual Therapy Visits against Patient Packages (Check-in deducts 1, Check-out completes, Cancel restores 1)
  const sessionVisits = [
    {
      visitId: 'VIS-S01', patientPackageId: 'PPK-101', contactId: 'CNT-1001', patientName: 'Raghavendra Rao',
      packageName: '10-Session Physio Package', specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi',
      date: shiftDays(-2), checkInTime: '11:00', checkOutTime: '11:45',
      status: 'Completed', progressNote: 'Completed IFT & quad sets; knee stiffness reduced.', unitDeducted: true
    },
    {
      visitId: 'VIS-S02', patientPackageId: 'PPK-101', contactId: 'CNT-1001', patientName: 'Raghavendra Rao',
      packageName: '10-Session Physio Package', specialistContactId: 'CNT-1026', specialistName: 'Rohan Joshi',
      date: TODAY, checkInTime: '10:30', checkOutTime: '',
      status: 'Checked In', progressNote: 'Checked in for gait & knee mobilization.', unitDeducted: true
    },
    {
      visitId: 'VIS-S03', patientPackageId: 'PPK-102', contactId: 'CNT-1003', patientName: 'Harishchandra Mehta',
      packageName: '5-Session Rehab Pack', specialistContactId: 'CNT-1029', specialistName: 'Dr. Sneha Patankar',
      date: shiftDays(-1), checkInTime: '15:00', checkOutTime: '15:50',
      status: 'Completed', progressNote: 'Stair-step drills completed cleanly; 1 session left on pack.', unitDeducted: true
    }
  ];

  // Parent Ping Module: Expenses Management (Separate from Member Invoices & Revenue)
  const expenseCategories = [
    { group: 'Facility Operations', items: ['Food & Groceries', 'Electricity', 'Water', 'Housekeeping', 'Cleaning Supplies', 'Building Maintenance', 'Repairs'] },
    { group: 'Medical & Healthcare', items: ['Medical Supplies', 'Medicines', 'Medical Equipment', 'Physiotherapy Equipment', 'Rehabilitation Equipment', 'Healthcare Services'] },
    { group: 'Staff & Administration', items: ['Staff Salaries', 'Employee Allowances', 'Transportation', 'Administrative Expenses', 'Training & Development'] },
    { group: 'Activities & Recreation', items: ['Activity Materials', 'Recreation Equipment', 'Event Expenses', 'Entertainment'] },
    { group: 'Other', items: ['Miscellaneous Expenses'] }
  ];

  const expenses = [
    {
      expenseId: 'EXP-1001', expenseName: 'Organic Produce, Millets & Dairy-Free Supplies',
      description: 'Weekly kitchen purchase for Diabetic, Low Sodium & Soft food senior meal menus.',
      date: shiftDays(-1), category: 'Food & Groceries', categoryGroup: 'Facility Operations', department: 'Diet & Kitchen',
      baseAmount: 17500, taxAmount: 900, amount: 18400, paymentMethod: 'Bank Transfer', paymentRef: 'NEFT-SN-88412',
      contactId: 'CNT-1023', vendorName: 'Sahyadri NutriFoods Pvt Ltd', vendorPhone: '+91 98221 77001', vendorEmail: 'orders@sahyadrinutri.in',
      invoiceNo: 'SNF-2026-441', invoiceDate: shiftDays(-1),
      invoiceFile: 'sahyadri_inv_441.pdf', receiptFile: 'neft_receipt_88412.pdf', otherFiles: [], remarks: 'Verified with nutritionist Kavita Sharma.',
      submittedBy: 'Kavita Sharma', submittedUserId: 'USR-06', submittedDate: shiftDays(-1),
      approvalStatus: 'Approved', approvedBy: 'Demo Owner', approvalDate: TODAY, rejectionReason: '',
      auditTrail: [
        { timestamp: `${TODAY} 09:30`, actor: 'Demo Owner', action: 'Approved', notes: 'Kitchen invoice & receipt verified' },
        { timestamp: `${shiftDays(-1)} 17:15`, actor: 'Kavita Sharma', action: 'Submitted for Approval', notes: 'Monthly kitchen stock' }
      ]
    },
    {
      expenseId: 'EXP-1002', expenseName: 'Physiotherapy TENS Unit, Walkers & Grab Rails',
      description: 'Rehab mobility equipment & Room 201 threshold safety grab bars.',
      date: TODAY, category: 'Physiotherapy Equipment', categoryGroup: 'Medical & Healthcare', department: 'Medical & Rehab',
      baseAmount: 21000, taxAmount: 3780, amount: 24780, paymentMethod: 'UPI', paymentRef: 'UPI-ME-55190',
      contactId: 'CNT-1024', vendorName: 'MedEquip Care Supplies', vendorPhone: '+91 98900 33119', vendorEmail: 'support@medequip.in',
      invoiceNo: 'MEQ-2026-198', invoiceDate: TODAY,
      invoiceFile: 'medequip_inv_198.pdf', receiptFile: 'medequip_upi_55190.jpg', otherFiles: ['warranty_card.pdf'], remarks: 'Urgent safety addition post Room 201 review.',
      submittedBy: 'Rohan Joshi', submittedUserId: 'USR-03', submittedDate: TODAY,
      approvalStatus: 'Pending Approval', approvedBy: '', approvalDate: '', rejectionReason: '',
      auditTrail: [
        { timestamp: `${TODAY} 11:20`, actor: 'Rohan Joshi', action: 'Submitted for Approval', notes: 'Physiotherapy & Room safety hardware' }
      ]
    },
    {
      expenseId: 'EXP-1003', expenseName: 'Monthly Facility Electricity Bill (MSEDCL)',
      description: 'Main wing, courtyard lighting, kitchen & medical wing power consumption.',
      date: shiftDays(-3), category: 'Electricity', categoryGroup: 'Facility Operations', department: 'Facility & Rooms',
      baseAmount: 28600, taxAmount: 0, amount: 28600, paymentMethod: 'NEFT', paymentRef: 'MSEB-12026-991',
      contactId: '', vendorName: 'Direct Utility / No Vendor Linked', vendorPhone: '—', vendorEmail: '—',
      invoiceNo: 'MSEB-DEC-2026', invoiceDate: shiftDays(-3),
      invoiceFile: 'mseb_bill_dec.pdf', receiptFile: 'mseb_paid_receipt.pdf', otherFiles: [], remarks: 'Standard monthly electricity bill.',
      submittedBy: 'Neha Patwardhan', submittedUserId: 'USR-08', submittedDate: shiftDays(-3),
      approvalStatus: 'Approved', approvedBy: 'Demo Owner', approvalDate: shiftDays(-2), rejectionReason: '',
      auditTrail: [
        { timestamp: `${shiftDays(-2)} 10:10`, actor: 'Demo Owner', action: 'Approved', notes: 'Matched meter reading' },
        { timestamp: `${shiftDays(-3)} 16:00`, actor: 'Neha Patwardhan', action: 'Submitted for Approval', notes: 'Utility auto-bill' }
      ]
    },
    {
      expenseId: 'EXP-1004', expenseName: 'Gloves, Adult Diapers & Wound Care Consumables',
      description: 'Monthly nursing care & personal hygiene supplies for residential suites.',
      date: shiftDays(-2), category: 'Medical Supplies', categoryGroup: 'Medical & Healthcare', department: 'Caregiving',
      baseAmount: 11200, taxAmount: 1344, amount: 12544, paymentMethod: 'Card', paymentRef: 'CRD-8812',
      contactId: 'CNT-1024', vendorName: 'MedEquip Care Supplies', vendorPhone: '+91 98900 33119', vendorEmail: 'support@medequip.in',
      invoiceNo: 'MEQ-2026-185', invoiceDate: shiftDays(-2),
      invoiceFile: 'med_consumables_185.pdf', receiptFile: '', otherFiles: [], remarks: 'Nursing consumables.',
      submittedBy: 'Anjali Kulkarni', submittedUserId: 'USR-02', submittedDate: shiftDays(-2),
      approvalStatus: 'Pending Approval', approvedBy: '', approvalDate: '', rejectionReason: '',
      auditTrail: [
        { timestamp: `${shiftDays(-2)} 14:40`, actor: 'Anjali Kulkarni', action: 'Submitted for Approval', notes: 'Monthly nursing stock' }
      ]
    },
    {
      expenseId: 'EXP-1005', expenseName: 'Caregiver & Staff Monthly Payroll Disbursement',
      description: 'Monthly salaries and night-shift caregiving allowances.',
      date: shiftDays(-5), category: 'Staff Salaries', categoryGroup: 'Staff & Administration', department: 'Administration',
      baseAmount: 145000, taxAmount: 0, amount: 145000, paymentMethod: 'Bank Transfer', paymentRef: 'PAY-NOV-2026',
      contactId: 'CNT-1019', vendorName: 'Anjali Kulkarni (Care Team Batch)', vendorPhone: '+91 98201 11202', vendorEmail: 'anjali.k@thinkonic.in',
      invoiceNo: 'SAL-2026-11', invoiceDate: shiftDays(-5),
      invoiceFile: 'payroll_nov_2026.pdf', receiptFile: 'bank_batch_nov.pdf', otherFiles: [], remarks: 'All 8 staff members settled.',
      submittedBy: 'Demo Owner', submittedUserId: 'USR-01', submittedDate: shiftDays(-5),
      approvalStatus: 'Approved', approvedBy: 'Demo Owner', approvalDate: shiftDays(-5), rejectionReason: '',
      auditTrail: [
        { timestamp: `${shiftDays(-5)} 18:00`, actor: 'Demo Owner', action: 'Approved', notes: 'Payroll verified & disbursed' }
      ]
    },
    {
      expenseId: 'EXP-1006', expenseName: 'Carrom Boards, Watercolor & Harmonium Service',
      description: 'Recreation Lounge indoor game & Bhajan session supplies.',
      date: shiftDays(-4), category: 'Activity Materials', categoryGroup: 'Activities & Recreation', department: 'Activities & Recreation',
      baseAmount: 4200, taxAmount: 0, amount: 4200, paymentMethod: 'Cash', paymentRef: 'PETTY-409',
      contactId: 'CNT-1025', vendorName: 'Vikram Nair', vendorPhone: '+91 98201 11205', vendorEmail: 'vikram.nair@thinkonic.in',
      invoiceNo: 'REC-2026-09', invoiceDate: shiftDays(-4),
      invoiceFile: '', receiptFile: 'recreation_cash_bill.jpg', otherFiles: [], remarks: 'Approved for Dec activity timetable.',
      submittedBy: 'Vikram Nair', submittedUserId: 'USR-05', submittedDate: shiftDays(-4),
      approvalStatus: 'Approved', approvedBy: 'Demo Owner', approvalDate: shiftDays(-3), rejectionReason: '',
      auditTrail: [
        { timestamp: `${shiftDays(-3)} 10:00`, actor: 'Demo Owner', action: 'Approved', notes: 'Petty cash settled' }
      ]
    },
    {
      expenseId: 'EXP-1007', expenseName: 'Unapproved Decorative Lobby Sound System',
      description: 'Duplicate speaker quote submitted without quotation comparison.',
      date: shiftDays(-6), category: 'Entertainment', categoryGroup: 'Activities & Recreation', department: 'Activities & Recreation',
      baseAmount: 9500, taxAmount: 1710, amount: 11210, paymentMethod: 'Cash', paymentRef: '—',
      contactId: '', vendorName: 'Direct Utility / No Vendor Linked', vendorPhone: '—', vendorEmail: '—',
      invoiceNo: 'QUO-772', invoiceDate: shiftDays(-6),
      invoiceFile: 'speaker_quote.pdf', receiptFile: '', otherFiles: [], remarks: 'Non-essential equipment.',
      submittedBy: 'Vikram Nair', submittedUserId: 'USR-05', submittedDate: shiftDays(-6),
      approvalStatus: 'Rejected', approvedBy: 'Demo Owner', approvalDate: shiftDays(-5), rejectionReason: 'Existing Harmony Hall audio system is sufficient; expense deferred.',
      auditTrail: [
        { timestamp: `${shiftDays(-5)} 11:15`, actor: 'Demo Owner', action: 'Rejected', notes: 'Existing Harmony Hall audio system is sufficient; expense deferred.' },
        { timestamp: `${shiftDays(-6)} 15:00`, actor: 'Vikram Nair', action: 'Submitted for Approval', notes: 'Quote attached' }
      ]
    },
    {
      expenseId: 'EXP-1008', expenseName: 'Housekeeping Disinfectants & Anti-Skid Mats',
      description: 'Washroom safety mats & eco-friendly floor sanitizers.',
      date: shiftDays(-22), category: 'Cleaning Supplies', categoryGroup: 'Facility Operations', department: 'Facility & Rooms',
      baseAmount: 6800, taxAmount: 1224, amount: 8024, paymentMethod: 'UPI', paymentRef: 'UPI-HK-2201',
      contactId: '', vendorName: 'Direct Utility / No Vendor Linked', vendorPhone: '—', vendorEmail: '—',
      invoiceNo: 'CLN-2026-304', invoiceDate: shiftDays(-22),
      invoiceFile: 'cleaning_inv_304.pdf', receiptFile: 'cleaning_upi_2201.png', otherFiles: [], remarks: 'Prior month housekeeping restock.',
      submittedBy: 'Anjali Kulkarni', submittedUserId: 'USR-02', submittedDate: shiftDays(-22),
      approvalStatus: 'Approved', approvedBy: 'Demo Owner', approvalDate: shiftDays(-21), rejectionReason: '',
      auditTrail: [
        { timestamp: `${shiftDays(-21)} 09:45`, actor: 'Demo Owner', action: 'Approved', notes: 'Verified stock delivery' }
      ]
    }
  ];

  // Holidays (Connected to Leaves duration & Attendance 'H' markers)
  const holidays = [
    { id: 'HOL-01', date: `${TODAY.slice(0, 4)}-12-25`, name: 'Christmas Day', type: 'Public Holiday' },
    { id: 'HOL-02', date: `${Number(TODAY.slice(0, 4)) + 1}-01-01`, name: 'New Year Day', type: 'Facility Holiday' },
    { id: 'HOL-03', date: `${Number(TODAY.slice(0, 4)) + 1}-01-26`, name: 'Republic Day', type: 'National Holiday' }
  ];

  // Module 14: Leaves (7 total: 1 Pending, 6 Approved)
  const leaves = [
    {
      id: 'LV-07', contactId: 'CNT-1020', userId: '', employeeName: 'Sunita Pawar', department: 'Caregiving',
      leaveType: 'Casual Leave', startDate: shiftDays(3), endDate: shiftDays(4), days: 2,
      reason: 'Attending sister marriage ceremony in Satara', status: 'Pending',
      submittedAt: TODAY, reviewedBy: '', reviewedAt: '', reviewNote: '',
      history: [{ timestamp: `${TODAY} 09:40`, actor: 'Sunita Pawar', action: 'Submitted', note: 'Applied for 2 days Casual Leave' }]
    },
    {
      id: 'LV-06', contactId: 'CNT-1025', userId: '', employeeName: 'Vikram Nair', department: 'Recreation',
      leaveType: 'Half Day', startDate: shiftDays(1), endDate: shiftDays(1), days: 0.5,
      reason: 'Personal dental check-up in afternoon (Morning yoga covered)', status: 'Approved',
      submittedAt: shiftDays(-1), reviewedBy: 'Demo Owner', reviewedAt: TODAY, reviewNote: 'Morning yoga & walk completed before half-day leave',
      history: [
        { timestamp: `${TODAY} 08:30`, actor: 'Demo Owner', action: 'Approved', note: 'Approved Half Day post morning walk' },
        { timestamp: `${shiftDays(-1)} 16:15`, actor: 'Vikram Nair', action: 'Submitted', note: 'Half day request' }
      ]
    },
    {
      id: 'LV-05', contactId: 'CNT-1019', userId: 'USR-02', employeeName: 'Anjali Kulkarni', department: 'Caregiving',
      leaveType: 'Earned Leave', startDate: shiftDays(6), endDate: shiftDays(8), days: 3,
      reason: 'Annual family visit to Kolhapur', status: 'Approved',
      submittedAt: shiftDays(-4), reviewedBy: 'Demo Owner', reviewedAt: shiftDays(-2), reviewNote: 'Shift handoff assigned to Sunita Pawar',
      history: [
        { timestamp: `${shiftDays(-2)} 11:00`, actor: 'Demo Owner', action: 'Approved', note: 'Approved Earned Leave with shift coverage' },
        { timestamp: `${shiftDays(-4)} 10:20`, actor: 'Anjali Kulkarni', action: 'Submitted', note: 'Annual planned leave' }
      ]
    },
    {
      id: 'LV-04', contactId: 'CNT-1026', userId: '', employeeName: 'Rohan Joshi', department: 'Physiotherapy',
      leaveType: 'Sick Leave', startDate: shiftDays(-5), endDate: shiftDays(-5), days: 1,
      reason: 'Mild viral fever and rest advised by physician', status: 'Approved',
      submittedAt: shiftDays(-5), reviewedBy: 'Dr. Meera Deshmukh', reviewedAt: shiftDays(-5), reviewNote: 'Cleared to resume clinical duties next day',
      history: [
        { timestamp: `${shiftDays(-5)} 09:00`, actor: 'Dr. Meera Deshmukh', action: 'Approved', note: 'Approved 1 day Sick Leave' }
      ]
    },
    {
      id: 'LV-03', contactId: 'CNT-1028', userId: '', employeeName: 'Prakash Sawant', department: 'Caregiving',
      leaveType: 'Casual Leave', startDate: shiftDays(-10), endDate: shiftDays(-9), days: 2,
      reason: 'Home electricity meter upgrade & parent check-up', status: 'Approved',
      submittedAt: shiftDays(-12), reviewedBy: 'Demo Owner', reviewedAt: shiftDays(-11), reviewNote: 'Approved',
      history: [
        { timestamp: `${shiftDays(-11)} 14:15`, actor: 'Demo Owner', action: 'Approved', note: 'Night shift backup arranged' }
      ]
    },
    {
      id: 'LV-02', contactId: 'CNT-1027', userId: '', employeeName: 'Kavita Sharma', department: 'Diet & Kitchen',
      leaveType: 'Unpaid Leave', startDate: shiftDays(-16), endDate: shiftDays(-15), days: 2,
      reason: 'Outstation family function (additional unpaid days)', status: 'Approved',
      submittedAt: shiftDays(-18), reviewedBy: 'Demo Owner', reviewedAt: shiftDays(-17), reviewNote: 'Approved Unpaid Leave; noted for payroll cycle',
      history: [
        { timestamp: `${shiftDays(-17)} 10:00`, actor: 'Demo Owner', action: 'Approved', note: 'Unpaid Leave recorded for payroll adjustment' }
      ]
    },
    {
      id: 'LV-01', contactId: 'CNT-1021', userId: 'USR-08', employeeName: 'Neha Patwardhan', department: 'Sales',
      leaveType: 'Earned Leave', startDate: shiftDays(-24), endDate: shiftDays(-23), days: 2,
      reason: 'Personal outstation travel', status: 'Approved',
      submittedAt: shiftDays(-27), reviewedBy: 'Demo Owner', reviewedAt: shiftDays(-26), reviewNote: 'Approved',
      history: [
        { timestamp: `${shiftDays(-26)} 15:30`, actor: 'Demo Owner', action: 'Approved', note: 'Approved 2 days Earned Leave' }
      ]
    }
  ];

  // Deletions Audit Report (Every record removed, who removed it, and mandatory reason)
  const deletions = [
    { id: 'DEL-1003', recordName: 'Aryan Motghare', entityType: 'Meeting', subInfo: `${shiftDays(-1)} · 11:00`, reason: 'guest is busy', deletedBy: 'Demo Owner', when: '1 Dec 2026, 10:20 am', date: shiftDays(-1) },
    { id: 'DEL-1002', recordName: 'Amit Kapoor', entityType: 'Payroll profile', subInfo: 'EMP-019', reason: 'Dummy test profile removed after setup', deletedBy: 'Demo Owner', when: '26 Nov 2026, 02:54 pm', date: shiftDays(-6) },
    { id: 'DEL-1001', recordName: 'Aarav Kumar', entityType: 'Contact', subInfo: 'CNT-0998', reason: 'Duplicate walk-in enquiry contact', deletedBy: 'Demo Owner', when: '26 Nov 2026, 02:40 pm', date: shiftDays(-6) }
  ];

  // Helper to anchor historical event years to current relative month/day for demo clarity
  function shiftedPastDate(origYear, dayOffset) {
    const [, mm, dd] = shiftDays(dayOffset).split('-');
    return `${origYear}-${mm}-${dd}`;
  }

  // Engagement — Greetings (Birthdays & Anniversaries linked strictly to SCData.contacts)
  const greetings = [
    {
      id: 'GRT-101', contactId: 'CNT-1002', eventType: 'Birthday', eventDate: shiftedPastDate(1955, 0),
      anniversaryType: '', notes: 'Prefers sugar-free laddoo celebration with morning tea group.',
      celebratedYears: [], createdBy: 'Anjali Kulkarni', createdAt: '2026-08-05',
      history: [{ timestamp: '2026-08-05 11:15', actor: 'Anjali Kulkarni', action: 'Created', note: 'Birthday synced at Day Care onboarding' }]
    },
    {
      id: 'GRT-102', contactId: 'CNT-1015', eventType: 'Anniversary', eventDate: shiftedPastDate(2009, 0),
      anniversaryType: 'Wedding Anniversary', notes: 'Send warm wishes from Thinkonic Senior Care team.',
      celebratedYears: [], createdBy: 'Demo Owner', createdAt: '2026-06-15',
      history: [{ timestamp: '2026-06-15 10:00', actor: 'Demo Owner', action: 'Created', note: 'Family milestone added from guardian profile' }]
    },
    {
      id: 'GRT-103', contactId: 'CNT-1003', eventType: 'Birthday', eventDate: shiftedPastDate(1947, 3),
      anniversaryType: '', notes: 'Daughter Kiran Mehta plans to bring evening snacks for wing residents.',
      celebratedYears: [], createdBy: 'Neha Patwardhan', createdAt: '2026-09-19',
      history: [{ timestamp: '2026-09-19 10:30', actor: 'Neha Patwardhan', action: 'Created', note: 'Registered during Day Care enrolment' }]
    },
    {
      id: 'GRT-104', contactId: 'CNT-1013', eventType: 'Anniversary', eventDate: shiftedPastDate(1981, 10),
      anniversaryType: 'Wedding Anniversary', notes: '45th anniversary with spouse Rajeshwari Joshi (CNT-1022).',
      celebratedYears: [], createdBy: 'Neha Patwardhan', createdAt: '2026-12-02',
      history: [{ timestamp: '2026-12-02 10:30', actor: 'Neha Patwardhan', action: 'Created', note: 'Added during member orientation' }]
    },
    {
      id: 'GRT-105', contactId: 'CNT-1008', eventType: 'Birthday', eventDate: '1949-12-15',
      anniversaryType: '', notes: 'Arrange classical music session after lunch in Residential Wing.',
      celebratedYears: [], createdBy: 'Anjali Kulkarni', createdAt: '2026-11-18',
      history: [{ timestamp: '2026-11-18 09:40', actor: 'Anjali Kulkarni', action: 'Created', note: 'DOB verified from admission KYC' }]
    },
    {
      id: 'GRT-106', contactId: 'CNT-1019', eventType: 'Anniversary', eventDate: shiftedPastDate(2019, 18),
      anniversaryType: 'Work Anniversary', notes: 'Recognizing Lead Care Coordinator service anniversary.',
      celebratedYears: [], createdBy: 'Demo Owner', createdAt: '2026-01-05',
      history: [{ timestamp: '2026-01-05 09:15', actor: 'Demo Owner', action: 'Created', note: 'Staff milestone recorded' }]
    },
    {
      id: 'GRT-107', contactId: 'CNT-1022', eventType: 'Anniversary', eventDate: shiftedPastDate(2024, 27),
      anniversaryType: 'Facility Association Anniversary', notes: 'Family engagement milestone (crosses year boundary).',
      celebratedYears: [], createdBy: 'Neha Patwardhan', createdAt: '2026-12-02',
      history: [{ timestamp: '2026-12-02 10:40', actor: 'Neha Patwardhan', action: 'Created', note: 'Added from family contact directory' }]
    },
    {
      id: 'GRT-108', contactId: 'CNT-1004', eventType: 'Birthday', eventDate: '1964-02-29',
      anniversaryType: '', notes: 'Leap-day birthday; observed on Feb 28 in non-leap years.',
      celebratedYears: [2026], createdBy: 'Demo Owner', createdAt: '2026-02-20',
      history: [
        { timestamp: '2026-02-20 11:00', actor: 'Demo Owner', action: 'Created', note: 'Leap-year DOB verified (1964-02-29)' },
        { timestamp: '2026-02-28 16:00', actor: 'Anjali Kulkarni', action: 'Celebrated', note: 'Birthday celebrated with Day Care cohort' }
      ]
    },
    {
      id: 'GRT-109', contactId: 'CNT-1001', eventType: 'Birthday', eventDate: '1952-04-14',
      anniversaryType: '', notes: 'Morning yoga felicitation.',
      celebratedYears: [2026], createdBy: 'Neha Patwardhan', createdAt: '2026-06-12',
      history: [{ timestamp: '2026-06-12 09:45', actor: 'Neha Patwardhan', action: 'Created', note: 'Synced from Contact profile' }]
    },
    {
      id: 'GRT-110', contactId: 'CNT-1005', eventType: 'Birthday', eventDate: '1944-06-18',
      anniversaryType: '', notes: 'Family visit with son Milind Kulkarni.',
      celebratedYears: [2026], createdBy: 'Anjali Kulkarni', createdAt: '2026-05-02',
      history: [{ timestamp: '2026-05-02 12:00', actor: 'Anjali Kulkarni', action: 'Created', note: 'Synced from residential admission' }]
    },
    {
      id: 'GRT-111', contactId: 'CNT-1021', eventType: 'Birthday', eventDate: '1995-12-04',
      anniversaryType: '', notes: 'Staff birthday greeting.',
      celebratedYears: [], createdBy: 'Demo Owner', createdAt: '2026-01-05',
      history: [{ timestamp: '2026-01-05 11:10', actor: 'Demo Owner', action: 'Created', note: 'Added from employee profile' }]
    }
  ];

  // Engagement — Campaigns (Announcements, Events, Notices & Service Updates)
  const campaigns = [
    {
      id: 'CMP-201',
      title: 'Annual Winter Cultural Evening & Family Meet',
      category: 'Event',
      shortDescription: 'Musical evening, resident talent showcase, and warm millet snacks with families.',
      content: 'Dear Residents and Family Members,\n\nWe warmly invite all Day Care and Residential Senior Citizens along with their families to our Annual Winter Cultural Evening on Saturday at 4:30 PM in the Central Courtyard. Light musical performances by residents will be followed by warm dinner.',
      audienceGroups: ['All Senior Care Members', 'Family Members', 'Employees'],
      selectedContactIds: [],
      publishMode: 'immediate',
      scheduledDate: shiftDays(-2),
      scheduledTime: '10:00',
      publishDate: `${shiftDays(-2)} 10:00`,
      status: 'Published',
      attachments: [
        { id: 'ATT-1', name: 'Winter_Cultural_Invitation_2026.pdf', type: 'application/pdf', sizeLabel: '420 KB', uploadedAt: shiftDays(-3) },
        { id: 'ATT-2', name: 'Courtyard_Seating_Plan.png', type: 'image/png', sizeLabel: '1.1 MB', uploadedAt: shiftDays(-3) }
      ],
      createdByUserId: 'USR-00',
      createdBy: 'Demo Owner',
      createdAt: shiftDays(-3),
      publishedBy: 'Demo Owner',
      history: [
        { timestamp: `${shiftDays(-3)} 16:20`, actor: 'Demo Owner', action: 'Created Draft', note: 'Initial event circular drafted' },
        { timestamp: `${shiftDays(-2)} 10:00`, actor: 'Demo Owner', action: 'Published', note: 'Marked Published for facility announcement board' }
      ]
    },
    {
      id: 'CMP-202',
      title: 'Physiotherapy Wing Extended Morning Timings',
      category: 'Service Update',
      shortDescription: 'Additional 7:30 AM – 9:00 AM mobility slots added for Day Care & Residential seniors.',
      content: 'Effective this Monday, the Physiotherapy Wing is opening early morning sessions from 7:30 AM onwards with Rohan Joshi and Dr. Sneha Patankar. Members wishing to reschedule existing gait or joint sessions may coordinate at the Operations desk.',
      audienceGroups: ['Day Care Members', 'Residential Members', 'Employees'],
      selectedContactIds: [],
      publishMode: 'immediate',
      scheduledDate: shiftDays(-6),
      scheduledTime: '09:30',
      publishDate: `${shiftDays(-6)} 09:30`,
      status: 'Published',
      attachments: [
        { id: 'ATT-3', name: 'Physio_Morning_Timetable.pdf', type: 'application/pdf', sizeLabel: '285 KB', uploadedAt: shiftDays(-7) }
      ],
      createdByUserId: 'USR-01',
      createdBy: 'Dr. Meera Deshmukh',
      createdAt: shiftDays(-7),
      publishedBy: 'Demo Owner',
      history: [
        { timestamp: `${shiftDays(-7)} 14:10`, actor: 'Dr. Meera Deshmukh', action: 'Created Draft', note: 'Proposed extended morning physio slots' },
        { timestamp: `${shiftDays(-6)} 09:30`, actor: 'Demo Owner', action: 'Published', note: 'Confirmed & published service update' }
      ]
    },
    {
      id: 'CMP-203',
      title: 'Geriatric Eye & Dental Health Awareness Camp',
      category: 'News',
      shortDescription: 'Complimentary vision & dental check-up camp conducted by visiting specialists.',
      content: 'Thinkonic Senior Care is hosting a preventive Geriatric Eye & Dental Screening Camp next week in Clinical Room 1 & 2. Family members accompanying Day Care residents are welcome to review screening notes with Dr. Meera Deshmukh.',
      audienceGroups: ['All Senior Care Members', 'Family Members'],
      selectedContactIds: [],
      publishMode: 'scheduled',
      scheduledDate: shiftDays(2),
      scheduledTime: '09:00',
      publishDate: `${shiftDays(2)} 09:00`,
      status: 'Scheduled',
      attachments: [
        { id: 'ATT-4', name: 'Health_Camp_Checklist.pdf', type: 'application/pdf', sizeLabel: '190 KB', uploadedAt: TODAY }
      ],
      createdByUserId: 'USR-01',
      createdBy: 'Dr. Meera Deshmukh',
      createdAt: TODAY,
      publishedBy: '',
      history: [
        { timestamp: `${TODAY} 09:20`, actor: 'Dr. Meera Deshmukh', action: 'Scheduled', note: `Scheduled for publication on ${shiftDays(2)} at 09:00` }
      ]
    },
    {
      id: 'CMP-204',
      title: 'Evening Music & Storytelling Club Launch',
      category: 'General',
      shortDescription: 'New weekly old-classics singalong and reminiscence circle every Thursday at 5 PM.',
      content: 'Draft announcement for our new Thursday Evening Music & Storytelling Club facilitated by Vikram Nair and Anjali Kulkarni. Feedback on preferred regional song lists is welcome prior to publishing.',
      audienceGroups: ['Residential Members', 'Day Care Members', 'Selected Contacts'],
      selectedContactIds: ['CNT-1015', 'CNT-1016'],
      publishMode: 'draft',
      scheduledDate: '',
      scheduledTime: '',
      publishDate: '',
      status: 'Draft',
      attachments: [],
      createdByUserId: 'USR-08',
      createdBy: 'Neha Patwardhan',
      createdAt: shiftDays(-1),
      publishedBy: '',
      history: [
        { timestamp: `${shiftDays(-1)} 15:45`, actor: 'Neha Patwardhan', action: 'Saved Draft', note: 'Pending final slot confirmation from Vikram Nair' }
      ]
    },
    {
      id: 'CMP-205',
      title: 'North Garden Pathway Maintenance Notice',
      category: 'Notice',
      shortDescription: 'Temporary maintenance notice (cancelled — work completed after hours).',
      content: 'This notice was prepared for temporary daytime closure of the North Garden walking path for tile leveling. Maintenance was completed overnight, so no daytime closure is required.',
      audienceGroups: ['All Senior Care Members'],
      selectedContactIds: [],
      publishMode: 'scheduled',
      scheduledDate: shiftDays(1),
      scheduledTime: '08:00',
      publishDate: `${shiftDays(1)} 08:00`,
      status: 'Cancelled',
      attachments: [],
      createdByUserId: 'USR-00',
      createdBy: 'Demo Owner',
      createdAt: shiftDays(-4),
      publishedBy: '',
      history: [
        { timestamp: `${shiftDays(-4)} 11:00`, actor: 'Demo Owner', action: 'Scheduled', note: 'Prepared daytime maintenance notice' },
        { timestamp: `${shiftDays(-3)} 18:10`, actor: 'Demo Owner', action: 'Cancelled', note: 'Maintenance finished overnight; notice no longer needed' }
      ]
    }
  ];

  return {
    get TODAY() {
      return getToday();
    },
    formatYMD,
    shiftDays,
    formatDisplayTimestamp,
    currentUser,
    PERMISSION_GROUPS,
    SENSITIVE_PERMISSIONS,
    buildDefaultPerms,
    buildDefaultSensitive,
    getActiveUser,
    setActiveUser,
    getModulePerm,
    getSensitivePerm,
    staff,
    systemUsers,
    contacts,
    members,
    leads,
    plans,
    memberships,
    invoices,
    paymentTransactions,
    attendance,
    healthObservations,
    documents,
    documentChecklistPolicy,
    admissionApprovals,
    get medicalDocuments() {
      return documents.filter((d) => d.category === 'Medical Records');
    },
    familyContacts,
    activities,
    careTasks,
    dietPlans,
    weeklyMenu,
    mealTracking,
    rooms,
    visitors,
    incidents,
    recentActivityLog,
    pingConsultations,
    consultations,
    parentPackageTypes,
    patientPackages,
    sessionVisits,
    expenseCategories,
    expenses,
    holidays,
    leaves,
    deletions,
    greetings,
    campaigns,
    getEngagementSummary() {
      return {
        totalGreetings: greetings.length,
        totalBirthdays: greetings.filter((g) => g.eventType === 'Birthday').length,
        totalAnniversaries: greetings.filter((g) => g.eventType === 'Anniversary').length,
        totalCampaigns: campaigns.length,
        draftCampaigns: campaigns.filter((c) => c.status === 'Draft').length,
        scheduledCampaigns: campaigns.filter((c) => c.status === 'Scheduled').length,
        publishedCampaigns: campaigns.filter((c) => c.status === 'Published').length,
        cancelledCampaigns: campaigns.filter((c) => c.status === 'Cancelled').length
      };
    },
    whatsappTemplates,
    specialistProfiles,
    paidServicesCatalog,
    servicePackages,
    paidSessions,
    getMemberByContactId(contactId) {
      return members.find((m) => m.contactId === contactId) || null;
    },
    formatCurrency(val) {
      const n = Number(val || 0);
      return '₹' + n.toLocaleString('en-IN');
    }
  };
})();
