/**
 * GLOBAL OWNER & STAFF CHAT ASSISTANT + MY SKILLS DIRECTORY
 * Covers every module across Ping Senior Care (70+ interactive skills), respecting RBAC
 * permissions (SCApp.hasModuleAccess / canWrite) and executing live queries & actions
 * against centralized SCData.
 */
window.SCAssistant = (function () {
  const state = {
    isOpen: false,
    activeTab: 'chat', // 'chat' | 'skills'
    skillSearch: '',
    moduleFilter: '',
    expandedSkillId: 'ATT-CLOCK-IN',
    pendingSkillId: '',
    draftInput: '',
    slashIndex: 0,
    slashMatches: [],
    messages: [
      {
        id: 'MSG-WELCOME',
        sender: 'assistant',
        text: 'Hello! I am your Ping Senior Care Assistant. Ask me anything across Contacts, Members, Attendance, Care, Consultations, Expenses, Leaves, Greetings, Campaigns, or Reports — or browse all module skills in "My Skills".',
        timestamp: ''
      }
    ]
  };

  function getActionBadgeStyle(verb) {
    const v = String(verb || 'READ').toUpperCase();
    if (v === 'CREATE') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (v === 'UPDATE') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    if (v === 'DELETE') return 'bg-red-500/20 text-red-300 border-red-500/40';
    if (v === 'EXPORT') return 'bg-violet-500/20 text-violet-300 border-violet-500/40';
    if (v === 'NAVIGATE') return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
  }

  function formatListHtml(items, emptyText) {
    const UI = window.SCUI;
    if (!items || !items.length) {
      return `<p class="text-body-sm text-light-on-surface-variant">${UI.esc(emptyText || 'No matching records found.')}</p>`;
    }
    return `
      <div class="mt-2 rounded border border-light-outline-variant bg-light-surface-container-lowest divide-y divide-light-outline-variant max-h-60 overflow-y-auto">
        ${items.slice(0, 12).map((it) => `
          <div class="px-3 py-2 flex items-center justify-between gap-2 text-body-sm">
            <div class="min-w-0">
              <div class="font-medium text-light-on-surface truncate">${UI.esc(it.title)}</div>
              ${it.sub ? `<div class="text-label-sm text-light-on-surface-variant truncate">${UI.esc(it.sub)}</div>` : ''}
            </div>
            ${it.badge ? `<span class="shrink-0">${UI.statusBadge(it.badge)}</span>` : (it.right ? `<span class="shrink-0 font-medium text-label-sm tabular-nums">${UI.esc(it.right)}</span>` : '')}
          </div>
        `).join('')}
        ${items.length > 12 ? `<div class="px-3 py-1.5 text-label-sm text-light-on-surface-variant bg-light-surface-container-low">Showing 12 of ${items.length} records</div>` : ''}
      </div>
    `;
  }

  function navActionBtn(route, label) {
    const UI = window.SCUI;
    return `<button type="button" onclick="window.SCAssistant.navigateTo('${UI.esc(route)}')" class="mt-2 inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 text-label-sm font-medium text-light-primary hover:bg-light-primary-container">${UI.esc(label)} →</button>`;
  }

  function openModalActionBtn(expr, label) {
    const UI = window.SCUI;
    return `<button type="button" onclick="window.SCAssistant.close(); ${expr}" class="mt-2 inline-flex items-center gap-1 rounded bg-light-primary text-white px-2.5 py-1 text-label-sm font-medium hover:opacity-95">${UI.esc(label)}</button>`;
  }

  // Complete Senior Care Skills Catalog across ALL modules (70+ skills)
  const SKILLS = [
    // 1. Dashboard
    {
      id: 'DASH-SNAPSHOT', module: 'Dashboard', route: 'dashboard', icon: 'grid_view',
      title: 'Facility Snapshot Today',
      description: 'Live summary of active members, today attendance, bed occupancy, pending tasks and dues.',
      phrases: ['facility summary', "today's facility summary", 'dashboard overview', 'daily snapshot', 'how is the facility doing today'],
      question: '', actionVerb: 'READ', actionName: 'getDashboardSnapshot', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const activeMembers = D.members.filter((m) => m.membershipStatus === 'Active').length;
        const presentToday = D.attendance.filter((a) => a.date === D.TODAY && ['Present', 'Late', 'Checked Out'].includes(a.status)).length;
        const allBeds = D.rooms.flatMap((r) => r.beds);
        const occBeds = allBeds.filter((b) => b.status === 'Occupied').length;
        const pendingCare = D.careTasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length;
        const overdueTotal = D.invoices.filter((i) => i.outstandingAmount > 0).reduce((s, i) => s + Number(i.outstandingAmount || 0), 0);
        return {
          text: `Facility Snapshot (${D.TODAY}):`,
          html: formatListHtml([
            { title: 'Active Members', sub: `${D.members.filter((m) => m.memberType === 'Day Care' && m.membershipStatus === 'Active').length} Day Care · ${D.members.filter((m) => m.memberType === 'Residential' && m.membershipStatus === 'Active').length} Residential`, right: `${activeMembers} members` },
            { title: "Today's Check-ins / Present", sub: `Attendance on ${D.TODAY}`, right: `${presentToday} checked in` },
            { title: 'Bed Occupancy', sub: `${allBeds.filter((b) => b.status === 'Available').length} beds available`, right: `${occBeds} / ${allBeds.length}` },
            { title: 'Pending / In-Progress Care Tasks', sub: 'Daily caregiver tasks', right: `${pendingCare} tasks` },
            { title: 'Total Outstanding Dues', sub: 'Across unpaid/partial/overdue invoices', right: D.formatCurrency(overdueTotal) }
          ]) + navActionBtn('dashboard', 'Open Dashboard')
        };
      }
    },
    {
      id: 'DASH-ALERTS', module: 'Dashboard', route: 'dashboard', icon: 'notifications_active',
      title: "Today's Urgent Alerts",
      description: 'Surfaces overdue invoices, expiring memberships, open incidents, and pending leave/expense approvals.',
      phrases: ['urgent alerts', 'pending approvals', 'what needs attention', 'alerts today', 'action items'],
      question: '', actionVerb: 'READ', actionName: 'getUrgentAlerts', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const items = [
          { title: 'Overdue & Unpaid Invoices', sub: `${D.invoices.filter((i) => i.outstandingAmount > 0).length} invoices with balance due`, badge: 'Overdue' },
          { title: 'Pending Expense Approvals', sub: `${(D.expenses || []).filter((e) => e.approvalStatus === 'Pending Approval').length} expenses awaiting review`, badge: 'Pending Approval' },
          { title: 'Pending Leave Requests', sub: `${(D.leaves || []).filter((l) => l.status === 'Pending').length} employee leave requests`, badge: 'Pending' },
          { title: 'Open Safety Incidents', sub: `${D.incidents.filter((i) => i.status !== 'Resolved').length} incidents needing follow-up`, badge: 'Follow-up Required' },
          { title: 'Expiring Memberships', sub: `${D.memberships.filter((m) => m.membershipStatus === 'Expiring Soon').length} memberships expiring soon`, badge: 'Expiring Soon' }
        ];
        return { text: 'Items requiring owner/admin attention:', html: formatListHtml(items) };
      }
    },

    // 2. Contacts
    {
      id: 'CNT-SEARCH', module: 'Contacts', route: 'contacts', icon: 'contacts',
      title: 'Search Contacts',
      description: 'Find any senior citizen, family guardian, employee, doctor, visitor, or vendor by name or phone.',
      phrases: ['search contact', 'find contact', 'lookup person', 'phone number for'],
      question: 'Enter name, phone number, or Contact ID (e.g., Rao, Mehta, CNT-1001):',
      suggestions: () => window.SCData.contacts.slice(0, 5).map((c) => c.name),
      actionVerb: 'READ', actionName: 'searchContacts', writeRequired: false,
      run: (query) => {
        const q = String(query || '').trim().toLowerCase();
        const matches = window.SCData.contacts.filter((c) => !q || `${c.name} ${c.mobile} ${c.email} ${c.contactId} ${(c.categories || []).join(' ')}`.toLowerCase().includes(q));
        return {
          text: matches.length ? `Found ${matches.length} contact(s) matching "${query || 'all'}":` : `No contacts found for "${query}".`,
          html: formatListHtml(matches.map((c) => ({
            title: `${c.name} (${c.contactId})`,
            sub: `${(c.categories || []).join(', ')} · ${c.mobile}`,
            badge: c.status
          }))) + navActionBtn('contacts', 'Open Contacts')
        };
      }
    },
    {
      id: 'CNT-CREATE', module: 'Contacts', route: 'contacts', icon: 'person_add',
      title: 'Add New Contact',
      description: 'Opens the centralized Create Contact form without creating duplicate records.',
      phrases: ['add contact', 'create contact', 'new contact', 'register person'],
      question: '', actionVerb: 'CREATE', actionName: 'openContactModal', writeRequired: true,
      run: () => ({
        text: 'Ready to create a new centralized Contact record.',
        html: openModalActionBtn("window.SCAssistant.navigateTo('contacts'); setTimeout(()=>window.SCContacts?.openContactModal?.(), 60);", 'Open Create Contact Form')
      })
    },
    {
      id: 'CNT-SUMMARY', module: 'Contacts', route: 'contacts', icon: 'groups',
      title: 'Contacts Summary by Category',
      description: 'Breakdown of total contacts across Senior Citizens, Family Members, Staff, Doctors, and Vendors.',
      phrases: ['contacts summary', 'how many contacts', 'contact breakdown'],
      question: '', actionVerb: 'READ', actionName: 'summarizeContacts', writeRequired: false,
      run: () => {
        const c = window.SCData.contacts;
        const cats = ['Senior Citizen', 'Family Member', 'Employee', 'Doctor / Medical Professional', 'Visitor', 'Vendor', 'Lead / Prospective Customer'];
        return {
          text: `Total Centralized Contacts: ${c.length}`,
          html: formatListHtml(cats.map((cat) => ({
            title: cat,
            right: `${c.filter((x) => (x.categories || []).includes(cat)).length} contacts`
          })))
        };
      }
    },
    {
      id: 'CNT-NAV', module: 'Contacts', route: 'contacts', icon: 'open_in_new',
      title: 'Open Contacts Directory',
      description: 'Navigate directly to the centralized Ping Contacts directory.',
      phrases: ['open contacts', 'go to contacts', 'show contacts'],
      question: '', actionVerb: 'NAVIGATE', actionName: 'navigateContacts', writeRequired: false,
      run: () => { navigateTo('contacts'); return { text: 'Navigated to Contacts directory.' }; }
    },

    // 3. Leads
    {
      id: 'LD-OPEN', module: 'Leads', route: 'leads', icon: 'monitoring',
      title: 'Open Leads & Enquiries',
      description: 'List active New, Contacted, Qualified, and Follow-up admission enquiries.',
      phrases: ['open leads', 'active leads', 'show leads', 'new enquiries', 'admission enquiries'],
      question: '', actionVerb: 'READ', actionName: 'listOpenLeads', writeRequired: false,
      run: () => {
        const list = window.SCData.leads.filter((l) => !['Converted', 'Lost'].includes(l.leadStatus));
        return {
          text: `${list.length} open leads in pipeline:`,
          html: formatListHtml(list.map((l) => ({
            title: `${l.name} (${l.leadId})`,
            sub: `${l.interestedPlan} · Follow-up: ${l.followUpDate} · Staff: ${l.assignedStaff}`,
            badge: l.leadStatus
          }))) + navActionBtn('leads', 'Open Leads Pipeline')
        };
      }
    },
    {
      id: 'LD-FOLLOWUP', module: 'Leads', route: 'leads', icon: 'event_repeat',
      title: 'Lead Follow-ups Due',
      description: 'Lists prospective senior care leads marked Qualified or Follow-up.',
      phrases: ['lead follow-ups', 'follow up leads', 'qualified leads'],
      question: '', actionVerb: 'READ', actionName: 'listLeadFollowups', writeRequired: false,
      run: () => {
        const list = window.SCData.leads.filter((l) => ['Qualified', 'Follow-up'].includes(l.leadStatus));
        return {
          text: `${list.length} leads needing follow-up:`,
          html: formatListHtml(list.map((l) => ({
            title: `${l.name} · ${l.mobile}`,
            sub: `${l.enquiryType} · ${l.interestedPlan}`,
            badge: l.leadStatus
          })))
        };
      }
    },
    {
      id: 'LD-CREATE', module: 'Leads', route: 'leads', icon: 'person_add',
      title: 'Create New Lead',
      description: 'Opens the Lead creation dialog under Sales.',
      phrases: ['add lead', 'create lead', 'new enquiry'],
      question: '', actionVerb: 'CREATE', actionName: 'createLead', writeRequired: true,
      run: () => ({
        text: 'Open the New Lead form to record a prospective admission enquiry.',
        html: openModalActionBtn("window.SCAssistant.navigateTo('leads'); setTimeout(()=>window.SCSales?.openLeadModal?.(), 60);", 'Open Create Lead Form')
      })
    },

    // 4. Membership Plans
    {
      id: 'PLN-LIST', module: 'Membership Plans', route: 'membership-plans', icon: 'inventory_2',
      title: 'View Membership Plans',
      description: 'Displays active Day Care & Residential plans with durations and fees.',
      phrases: ['membership plans', 'list plans', 'show pricing plans', 'day care plans', 'residential plans'],
      question: '', actionVerb: 'READ', actionName: 'listPlans', writeRequired: false,
      run: () => {
        const D = window.SCData;
        return {
          text: `${D.plans.filter((p) => p.status === 'Active').length} active Membership Plans:`,
          html: formatListHtml(D.plans.map((p) => ({
            title: `${p.planName} (${p.planCode})`,
            sub: `${p.membershipType} · ${p.duration}`,
            right: D.formatCurrency(p.price)
          }))) + navActionBtn('membership-plans', 'Manage Plans')
        };
      }
    },
    {
      id: 'PLN-NAV', module: 'Membership Plans', route: 'membership-plans', icon: 'add_box',
      title: 'Create Membership Plan',
      description: 'Navigate to Membership Plans to configure or edit a plan.',
      phrases: ['create plan', 'new membership plan', 'add plan'],
      question: '', actionVerb: 'CREATE', actionName: 'openPlanCreate', writeRequired: true,
      run: () => { navigateTo('membership-plans'); return { text: 'Opened Membership Plans module.' }; }
    },

    // 5. Memberships
    {
      id: 'MEM-EXPIRING', module: 'Memberships', route: 'memberships', icon: 'warning',
      title: 'Expiring & Renewal Pending Memberships',
      description: 'Lists memberships marked Expiring Soon or Expired requiring renewal follow-up.',
      phrases: ['expiring memberships', 'renewals due', 'expired memberships', 'membership renewal'],
      question: '', actionVerb: 'READ', actionName: 'listExpiringMemberships', writeRequired: false,
      run: () => {
        const list = window.SCData.memberships.filter((m) => ['Expiring Soon', 'Expired'].includes(m.membershipStatus));
        return {
          text: `${list.length} memberships expiring soon or expired:`,
          html: formatListHtml(list.map((m) => ({
            title: `${m.memberName} (${m.membershipId})`,
            sub: `${m.planName} · Ends ${m.endDate}`,
            badge: m.membershipStatus
          }))) + navActionBtn('memberships', 'Open Memberships')
        };
      }
    },
    {
      id: 'MEM-ACTIVE', module: 'Memberships', route: 'memberships', icon: 'card_membership',
      title: 'Active Memberships Summary',
      description: 'Lists all active Day Care and Residential member subscriptions.',
      phrases: ['active memberships', 'current subscriptions', 'enrolled memberships'],
      question: '', actionVerb: 'READ', actionName: 'listActiveMemberships', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = D.memberships.filter((m) => m.membershipStatus === 'Active');
        return {
          text: `${list.length} active memberships:`,
          html: formatListHtml(list.map((m) => ({
            title: `${m.memberName} (${m.membershipType})`,
            sub: `${m.planName} · Valid till ${m.endDate}`,
            right: D.formatCurrency(m.netAmount)
          })))
        };
      }
    },
    {
      id: 'MEM-ENROLL', module: 'Memberships', route: 'memberships', icon: 'how_to_reg',
      title: 'Assign / Enroll Membership',
      description: 'Open Memberships to enroll an existing contact into a plan.',
      phrases: ['assign membership', 'enroll member', 'new membership'],
      question: '', actionVerb: 'CREATE', actionName: 'openMembershipModal', writeRequired: true,
      run: () => { navigateTo('memberships'); return { text: 'Opened Memberships module to assign or renew subscriptions.' }; }
    },

    // 6. Billing & Payments
    {
      id: 'BIL-OVERDUE', module: 'Billing & Payments', route: 'billing-payments', icon: 'receipt_long',
      title: 'Overdue & Unpaid Invoices',
      description: 'Shows all Pending, Partial, and Overdue invoices with exact outstanding balances.',
      phrases: ['overdue invoices', 'unpaid invoices', 'pending payments', 'dues', 'outstanding balance'],
      question: '', actionVerb: 'READ', actionName: 'listUnpaidInvoices', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = D.invoices.filter((i) => Number(i.outstandingAmount || 0) > 0);
        const totalDue = list.reduce((s, i) => s + Number(i.outstandingAmount || 0), 0);
        return {
          text: `${list.length} invoices with balance due (Total Outstanding: ${D.formatCurrency(totalDue)}):`,
          html: formatListHtml(list.map((i) => ({
            title: `${i.memberName} — ${i.invoiceNo}`,
            sub: `${i.category} · Due ${i.dueDate} · Bal: ${D.formatCurrency(i.outstandingAmount)}`,
            badge: i.paymentStatus
          }))) + navActionBtn('billing-payments', 'Open Billing & Payments')
        };
      }
    },
    {
      id: 'BIL-REVENUE', module: 'Billing & Payments', route: 'billing-payments', icon: 'payments',
      title: 'Revenue Collection Summary',
      description: 'Summarizes total billed, collected payments, and remaining receivables.',
      phrases: ['revenue summary', 'total collection', 'how much revenue', 'billing summary'],
      question: '', actionVerb: 'READ', actionName: 'getRevenueSummary', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const billed = D.invoices.reduce((s, i) => s + Number(i.amount || 0), 0);
        const paid = D.invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
        const due = D.invoices.reduce((s, i) => s + Number(i.outstandingAmount || 0), 0);
        return {
          text: 'Senior Care Billing & Collection Totals:',
          html: formatListHtml([
            { title: 'Total Invoiced Amount', right: D.formatCurrency(billed) },
            { title: 'Total Collected', right: D.formatCurrency(paid) },
            { title: 'Total Outstanding Balance', right: D.formatCurrency(due) }
          ])
        };
      }
    },
    {
      id: 'BIL-NAV', module: 'Billing & Payments', route: 'billing-payments', icon: 'add_card',
      title: 'Create Invoice / Record Payment',
      description: 'Navigate to Billing & Payments to create an invoice or log a payment.',
      phrases: ['create invoice', 'record payment', 'collect payment', 'billing page'],
      question: '', actionVerb: 'CREATE', actionName: 'openBilling', writeRequired: true,
      run: () => { navigateTo('billing-payments'); return { text: 'Opened Billing & Payments.' }; }
    },

    // 7. Member Directory
    {
      id: 'DIR-LIST', module: 'Member Directory', route: 'member-directory', icon: 'elderly',
      title: 'Active Senior Citizens List',
      description: 'Lists enrolled Day Care and Residential senior citizens.',
      phrases: ['list members', 'senior citizens', 'all residents', 'member directory'],
      question: '', actionVerb: 'READ', actionName: 'listMembers', writeRequired: false,
      run: () => {
        const list = window.SCData.members.filter((m) => m.membershipStatus === 'Active');
        return {
          text: `${list.length} active Senior Care members:`,
          html: formatListHtml(list.map((m) => ({
            title: `${m.name} (${m.memberId})`,
            sub: `${m.memberType} · ${m.planName} · Age ${m.age}`,
            badge: m.membershipStatus
          }))) + navActionBtn('member-directory', 'Open Member Directory')
        };
      }
    },
    {
      id: 'DIR-FIND', module: 'Member Directory', route: 'member-directory', icon: 'person_search',
      title: 'Find Member Profile',
      description: 'Searches member directory by name or ID and provides one-click profile inspection.',
      phrases: ['find member', 'member profile', 'details for member', 'resident info'],
      question: 'Enter member name or Member/Contact ID (e.g., Dattatraya, Raghavendra, SCM-101):',
      suggestions: () => window.SCData.members.slice(0, 5).map((m) => m.name),
      actionVerb: 'READ', actionName: 'findMemberProfile', writeRequired: false,
      run: (query) => {
        const q = String(query || '').trim().toLowerCase();
        const matches = window.SCData.members.filter((m) => !q || `${m.name} ${m.memberId} ${m.contactId} ${m.memberType}`.toLowerCase().includes(q));
        const first = matches[0];
        return {
          text: matches.length ? `Matched ${matches.length} member profile(s):` : `No member found for "${query}".`,
          html: formatListHtml(matches.map((m) => ({
            title: `${m.name} (${m.memberId} / ${m.contactId})`,
            sub: `${m.memberType} · Conditions: ${(m.conditions || []).join(', ')}`,
            badge: m.membershipStatus
          }))) + (first ? openModalActionBtn(`window.SCMembers?.openMemberProfile?.('${window.SCUI.esc(first.contactId)}')`, `Open ${first.name}'s Profile`) : '')
        };
      }
    },
    {
      id: 'DIR-COUNTS', module: 'Member Directory', route: 'member-directory', icon: 'pie_chart',
      title: 'Residential vs Day Care Count',
      description: 'Shows current split of Residential and Day Care members by status.',
      phrases: ['residential count', 'day care count', 'member breakdown'],
      question: '', actionVerb: 'READ', actionName: 'countMembersByType', writeRequired: false,
      run: () => {
        const m = window.SCData.members;
        return {
          text: `Total Enrolled Profiles: ${m.length}`,
          html: formatListHtml([
            { title: 'Day Care Members', right: `${m.filter((x) => x.memberType === 'Day Care').length}` },
            { title: 'Residential Members', right: `${m.filter((x) => x.memberType === 'Residential').length}` },
            { title: 'Special Attention Flagged', right: `${m.filter((x) => x.specialAttention).length}` }
          ])
        };
      }
    },

    // 8. Attendance
    {
      id: 'ATT-CLOCK-IN', module: 'Attendance', route: 'attendance', icon: 'login',
      title: 'Clock In / Check-In Member',
      description: "Records today's check-in attendance for an active member.",
      phrases: ['clock in', 'clock-in', 'punch in', 'sign in', 'mark attendance', 'check in member', 'start my day'],
      question: 'Which member should be checked in for today?',
      suggestions: () => window.SCData.members.filter((m) => m.membershipStatus === 'Active').slice(0, 5).map((m) => m.name),
      actionVerb: 'CREATE', actionName: 'checkIn', writeRequired: true,
      run: (query) => {
        const D = window.SCData;
        const q = String(query || '').trim().toLowerCase();
        const member = D.members.find((m) => m.name.toLowerCase().includes(q) || m.contactId.toLowerCase() === q);
        if (!member) {
          return { text: `Could not find a member matching "${query}". Try "Raghavendra Rao" or "Mohanlal Verma".` };
        }
        const dt = new Date();
        const timeNow = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        let row = D.attendance.find((a) => a.date === D.TODAY && a.contactId === member.contactId);
        if (row) {
          row.status = 'Present';
          row.checkIn = row.checkIn || timeNow;
        } else {
          row = { id: 'ATT-' + (D.attendance.length + 1), date: D.TODAY, contactId: member.contactId, memberName: member.name, planName: member.planName, checkIn: timeNow, checkOut: '', duration: 'In Facility', status: 'Present', whatsappSent: false };
          D.attendance.unshift(row);
        }
        window.SCApp.refresh();
        return { text: `Checked in ${member.name} (${member.contactId}) as Present at ${row.checkIn}.`, html: navActionBtn('attendance', 'View Attendance') };
      }
    },
    {
      id: 'ATT-CLOCK-OUT', module: 'Attendance', route: 'attendance', icon: 'logout',
      title: 'Clock Out / Check-Out',
      description: "Records today's check-out time for a checked-in member.",
      phrases: ['clock out', 'clock-out', 'punch out', 'sign out attendance', 'check out member'],
      question: 'Which member is checking out today?',
      suggestions: () => window.SCData.attendance.filter((a) => a.date === window.SCData.TODAY && ['Present', 'Late'].includes(a.status)).slice(0, 5).map((a) => a.memberName),
      actionVerb: 'UPDATE', actionName: 'checkOut', writeRequired: true,
      run: (query) => {
        const D = window.SCData;
        const q = String(query || '').trim().toLowerCase();
        const row = D.attendance.find((a) => a.date === D.TODAY && a.memberName.toLowerCase().includes(q));
        if (!row) return { text: `No attendance record today matching "${query}".` };
        const dt = new Date();
        const timeNow = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        row.checkOut = timeNow;
        row.status = 'Checked Out';
        window.SCApp.refresh();
        return { text: `Checked out ${row.memberName} at ${timeNow}.`, html: navActionBtn('attendance', 'View Attendance') };
      }
    },
    {
      id: 'ATT-STATUS', module: 'Attendance', route: 'attendance', icon: 'schedule',
      title: "Today's Attendance Status",
      description: 'Shows Present, Late, Checked Out, and Absent summary for today.',
      phrases: ['attendance today', "today's attendance", 'attendance status', 'who is present today'],
      question: '', actionVerb: 'READ', actionName: 'getTodayAttendance', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const todayRows = D.attendance.filter((a) => a.date === D.TODAY);
        return {
          text: `Attendance Summary for ${D.TODAY} (${todayRows.length} members tracked):`,
          html: formatListHtml(todayRows.map((a) => ({
            title: a.memberName,
            sub: `${a.planName} · In: ${a.checkIn || '—'}${a.checkOut ? ` · Out: ${a.checkOut}` : ''}`,
            badge: a.status
          }))) + navActionBtn('attendance', 'Open Attendance')
        };
      }
    },
    {
      id: 'ATT-ABSENT', module: 'Attendance', route: 'attendance', icon: 'person_off',
      title: 'Absent / Late Members Today',
      description: 'Highlights members who are Absent or arrived Late today.',
      phrases: ['absent today', 'who is absent', 'late arrivals'],
      question: '', actionVerb: 'READ', actionName: 'listAbsentOrLate', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = D.attendance.filter((a) => a.date === D.TODAY && ['Absent', 'Late'].includes(a.status));
        return {
          text: `${list.length} Absent/Late member(s) today:`,
          html: formatListHtml(list.map((a) => ({ title: a.memberName, sub: a.planName, badge: a.status })))
        };
      }
    },

    // 9. Health Records
    {
      id: 'HLT-RECENT', module: 'Health Records', route: 'health-records', icon: 'monitor_heart',
      title: 'Recent Health Observations',
      description: 'Lists latest Blood Pressure, Blood Sugar, Pulse, Temperature, and Weight readings.',
      phrases: ['health observations', 'recent vitals', 'blood pressure readings', 'blood sugar readings'],
      question: '', actionVerb: 'READ', actionName: 'listHealthObservations', writeRequired: false,
      run: () => {
        const list = window.SCData.healthObservations;
        return {
          text: `Latest ${list.length} recorded vitals & health observations:`,
          html: formatListHtml(list.map((o) => ({
            title: `${o.memberName} — ${o.type}: ${o.value} ${o.unit}`,
            sub: `${o.recordedDate} · By ${o.recordedBy}`,
            right: o.value + ' ' + o.unit
          }))) + navActionBtn('health-records', 'Open Health Records')
        };
      }
    },
    {
      id: 'HLT-MEMBER', module: 'Health Records', route: 'health-records', icon: 'medical_information',
      title: 'Member Health Lookup',
      description: 'Retrieves conditions, medications, and latest vitals for a specific senior citizen.',
      phrases: ['member health', 'vitals for', 'medical summary for'],
      question: 'Enter member name (e.g., Raghavendra, Nalini):',
      suggestions: () => window.SCData.members.slice(0, 4).map((m) => m.name),
      actionVerb: 'READ', actionName: 'lookupMemberHealth', writeRequired: false,
      run: (query) => {
        const q = String(query || '').trim().toLowerCase();
        const obs = window.SCData.healthObservations.filter((o) => o.memberName.toLowerCase().includes(q));
        const mem = window.SCData.members.find((m) => m.name.toLowerCase().includes(q));
        if (!mem && !obs.length) return { text: `No health records matched "${query}".` };
        return {
          text: `Health Overview for ${mem ? mem.name : query}:`,
          html: (mem ? `<div class="mt-1 text-body-sm"><strong>Conditions:</strong> ${window.SCUI.esc((mem.conditions || []).join(', '))}<br/><strong>Allergies:</strong> ${window.SCUI.esc((mem.allergies || []).join(', '))}</div>` : '') +
            formatListHtml(obs.map((o) => ({ title: `${o.type}: ${o.value} ${o.unit}`, sub: `${o.recordedDate} · ${o.remarks || ''}` })), 'No vitals logged yet.')
        };
      }
    },
    {
      id: 'HLT-NAV', module: 'Health Records', route: 'health-records', icon: 'add_circle',
      title: 'Record Vitals Observation',
      description: 'Open Health Records to log BP, Sugar, Pulse, or clinical observations.',
      phrases: ['record vitals', 'log health', 'add vitals'],
      question: '', actionVerb: 'CREATE', actionName: 'openHealthRecords', writeRequired: true,
      run: () => { navigateTo('health-records'); return { text: 'Opened Health Records module.' }; }
    },

    // 10. Family Contacts
    {
      id: 'FAM-LOOKUP', module: 'Family Contacts', route: 'family-contacts', icon: 'family_restroom',
      title: 'Lookup Emergency Contact',
      description: 'Finds primary guardian & emergency family contact numbers for a resident.',
      phrases: ['emergency contact', 'family contact for', 'guardian phone', 'next of kin'],
      question: 'Enter senior citizen or guardian name:',
      suggestions: () => window.SCData.members.slice(0, 4).map((m) => m.name),
      actionVerb: 'READ', actionName: 'lookupEmergencyContact', writeRequired: false,
      run: (query) => {
        const q = String(query || '').trim().toLowerCase();
        const matches = window.SCData.familyContacts.filter((f) => !q || `${f.memberName} ${f.contactName} ${f.relationship}`.toLowerCase().includes(q));
        return {
          text: matches.length ? `Found ${matches.length} family/emergency contact(s):` : `No family contacts matched "${query}".`,
          html: formatListHtml(matches.map((f) => ({
            title: `${f.contactName} (${f.relationship} of ${f.memberName})`,
            sub: `${f.mobile}${f.isEmergency ? ' · Emergency Contact' : ''}${f.isPrimary ? ' · Primary' : ''}`
          }))) + navActionBtn('family-contacts', 'Open Family Contacts')
        };
      }
    },
    {
      id: 'FAM-ALL', module: 'Family Contacts', route: 'family-contacts', icon: 'contact_phone',
      title: 'All Guardians Summary',
      description: 'Lists all primary guardians registered for residents.',
      phrases: ['all guardians', 'family directory', 'guardian list'],
      question: '', actionVerb: 'READ', actionName: 'listGuardians', writeRequired: false,
      run: () => ({
        text: `${window.SCData.familyContacts.length} family & emergency contact links:`,
        html: formatListHtml(window.SCData.familyContacts.map((f) => ({
          title: `${f.contactName} → ${f.memberName}`,
          sub: `${f.relationship} · ${f.mobile}`
        })))
      })
    },

    // 11. Activities & Timetable
    {
      id: 'ACT-TODAY', module: 'Activities & Timetable', route: 'activities-timetable', icon: 'event_note',
      title: "Today's Activities Schedule",
      description: 'Shows Yoga, Walking, Indoor Games, Music, and Meditation sessions scheduled today.',
      phrases: ['activities today', "today's activities", 'timetable today', 'yoga schedule'],
      question: '', actionVerb: 'READ', actionName: 'listTodayActivities', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = D.activities.filter((a) => a.date === D.TODAY);
        return {
          text: `${list.length} Regular Activities scheduled today (${D.TODAY}):`,
          html: formatListHtml(list.map((a) => ({
            title: `${a.name} (${a.startTime} – ${a.endTime})`,
            sub: `${a.location} · Instructor: ${a.instructor}`,
            badge: a.status
          }))) + navActionBtn('activities-timetable', 'Open Activities & Timetable')
        };
      }
    },
    {
      id: 'ACT-PAID', module: 'Activities & Timetable', route: 'activities-timetable', icon: 'spa',
      title: 'Paid Specialized Services Summary',
      description: 'Lists available specialized physiotherapy, rehab & personal training services.',
      phrases: ['paid services', 'specialized services', 'physiotherapy catalog'],
      question: '', actionVerb: 'READ', actionName: 'listPaidServices', writeRequired: false,
      run: () => {
        const D = window.SCData;
        return {
          text: `${D.paidServicesCatalog.length} Paid Specialized Services offered:`,
          html: formatListHtml(D.paidServicesCatalog.map((s) => ({
            title: s.serviceName,
            sub: `${s.assignedSpecialistName} · ${s.sessionDuration} min`,
            right: D.formatCurrency(s.finalPayableAmount)
          })))
        };
      }
    },
    {
      id: 'ACT-NAV', module: 'Activities & Timetable', route: 'activities-timetable', icon: 'add_task',
      title: 'Schedule Activity or Paid Service',
      description: 'Opens Activities & Timetable to schedule an activity or book a paid session.',
      phrases: ['schedule activity', 'book specialized service', 'new activity'],
      question: '', actionVerb: 'CREATE', actionName: 'openActivities', writeRequired: true,
      run: () => { navigateTo('activities-timetable'); return { text: 'Opened Activities & Timetable.' }; }
    },

    // 12. Care Management
    {
      id: 'CARE-PENDING', module: 'Care Management', route: 'care-management', icon: 'volunteer_activism',
      title: 'Pending Care Tasks Today',
      description: 'Lists caregiving tasks awaiting completion or currently in progress.',
      phrases: ['pending care tasks', 'care tasks today', 'unfinished care tasks', 'caregiver tasks'],
      question: '', actionVerb: 'READ', actionName: 'listPendingCareTasks', writeRequired: false,
      run: () => {
        const list = window.SCData.careTasks.filter((t) => ['Pending', 'In Progress'].includes(t.status));
        return {
          text: `${list.length} active care tasks pending or in progress:`,
          html: formatListHtml(list.map((t) => ({
            title: `${t.taskName} (${t.id})`,
            sub: `${t.memberName} · Caregiver: ${t.caregiver} · ${t.scheduledTime}`,
            badge: t.status
          }))) + navActionBtn('care-management', 'Open Care Management')
        };
      }
    },
    {
      id: 'CARE-COMPLETE', module: 'Care Management', route: 'care-management', icon: 'task_alt',
      title: 'Complete Care Task',
      description: 'Marks a pending caregiver task as Completed with current timestamp.',
      phrases: ['complete care task', 'finish care task', 'mark care task done'],
      question: 'Enter Task ID (e.g., CTK-04, CTK-05) or member name:',
      suggestions: () => window.SCData.careTasks.filter((t) => t.status !== 'Completed').map((t) => t.id),
      actionVerb: 'UPDATE', actionName: 'completeCareTask', writeRequired: true,
      run: (query) => {
        const q = String(query || '').trim().toLowerCase();
        const task = window.SCData.careTasks.find((t) => t.status !== 'Completed' && (t.id.toLowerCase() === q || t.memberName.toLowerCase().includes(q) || t.taskName.toLowerCase().includes(q)));
        if (!task) return { text: `No pending care task matched "${query}".` };
        const dt = new Date();
        task.status = 'Completed';
        task.completedAt = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        task.remarks = task.remarks || `Completed via Assistant by ${window.SCData.getActiveUser().fullName}`;
        window.SCApp.refresh();
        return { text: `Marked care task ${task.id} ("${task.taskName}" for ${task.memberName}) as Completed.`, html: navActionBtn('care-management', 'View Care Management') };
      }
    },
    {
      id: 'CARE-NAV', module: 'Care Management', route: 'care-management', icon: 'assignment_add',
      title: 'Assign Care Task',
      description: 'Navigate to Care Management to assign a new daily task to a caregiver.',
      phrases: ['assign care task', 'new care task'],
      question: '', actionVerb: 'CREATE', actionName: 'openCareManagement', writeRequired: true,
      run: () => { navigateTo('care-management'); return { text: 'Opened Care Management.' }; }
    },

    // 13. Diet & Nutrition
    {
      id: 'DIET-MEALS', module: 'Diet & Nutrition', route: 'diet-nutrition', icon: 'restaurant',
      title: "Today's Meal Compliance",
      description: 'Displays breakfast/lunch meal tracking status across residents.',
      phrases: ['meal compliance', "today's meals", 'diet tracking', 'breakfast status', 'lunch schedule'],
      question: '', actionVerb: 'READ', actionName: 'getMealCompliance', writeRequired: false,
      run: () => {
        const list = window.SCData.mealTracking;
        return {
          text: `${list.length} meal records tracked today:`,
          html: formatListHtml(list.map((m) => ({
            title: `${m.memberName} — ${m.category}`,
            sub: `${m.menuItem} (${m.dietPlan})`,
            badge: m.status
          }))) + navActionBtn('diet-nutrition', 'Open Diet & Nutrition')
        };
      }
    },
    {
      id: 'DIET-PLANS', module: 'Diet & Nutrition', route: 'diet-nutrition', icon: 'menu_book',
      title: 'Resident Diet Plans',
      description: 'Lists specialized senior care diet plans (Diabetic, Low Sodium, Soft, Dairy-Free).',
      phrases: ['diet plans', 'special diets', 'kitchen menu'],
      question: '', actionVerb: 'READ', actionName: 'listDietPlans', writeRequired: false,
      run: () => ({
        text: `${window.SCData.dietPlans.length} active therapeutic diet plans:`,
        html: formatListHtml(window.SCData.dietPlans.map((d) => ({
          title: `${d.name} (${d.dietType})`,
          sub: d.restrictions,
          right: `${d.assignedMembers} members`
        })))
      })
    },
    {
      id: 'DIET-NAV', module: 'Diet & Nutrition', route: 'diet-nutrition', icon: 'open_in_new',
      title: 'Open Diet & Kitchen Schedule',
      description: 'Navigates to Diet & Nutrition module.',
      phrases: ['open diet', 'go to diet'],
      question: '', actionVerb: 'NAVIGATE', actionName: 'navigateDiet', writeRequired: false,
      run: () => { navigateTo('diet-nutrition'); return { text: 'Navigated to Diet & Nutrition.' }; }
    },

    // 14. Room & Bed Management
    {
      id: 'RM-AVAIL', module: 'Room & Bed Management', route: 'room-bed-management', icon: 'bed',
      title: 'Available Beds & Rooms',
      description: 'Shows all currently vacant beds across Day Care Resting Zone and Residential Wing.',
      phrases: ['available beds', 'vacant beds', 'free rooms', 'which beds are free', 'room availability'],
      question: '', actionVerb: 'READ', actionName: 'listAvailableBeds', writeRequired: false,
      run: () => {
        const avail = window.SCData.rooms.flatMap((r) => r.beds.filter((b) => b.status === 'Available').map((b) => ({ roomNo: r.roomNo, usageType: r.usageType, ...b })));
        return {
          text: `${avail.length} available bed(s):`,
          html: formatListHtml(avail.map((b) => ({
            title: `${b.bedNo} (Room ${b.roomNo})`,
            sub: b.usageType,
            badge: 'Available'
          }))) + navActionBtn('room-bed-management', 'Open Room & Bed Management')
        };
      }
    },
    {
      id: 'RM-SUMMARY', module: 'Room & Bed Management', route: 'room-bed-management', icon: 'king_bed',
      title: 'Room & Bed Occupancy Summary',
      description: 'Lists occupied, available, reserved, and maintenance bed counts.',
      phrases: ['room occupancy', 'bed summary', 'occupied beds'],
      question: '', actionVerb: 'READ', actionName: 'getOccupancySummary', writeRequired: false,
      run: () => {
        const beds = window.SCData.rooms.flatMap((r) => r.beds);
        return {
          text: `Total Capacity: ${beds.length} beds`,
          html: formatListHtml([
            { title: 'Occupied', badge: 'Occupied', right: `${beds.filter((b) => b.status === 'Occupied').length} beds` },
            { title: 'Available', badge: 'Available', right: `${beds.filter((b) => b.status === 'Available').length} beds` },
            { title: 'Reserved', badge: 'Reserved', right: `${beds.filter((b) => b.status === 'Reserved').length} beds` },
            { title: 'Under Maintenance', badge: 'Under Maintenance', right: `${beds.filter((b) => b.status === 'Under Maintenance').length} beds` }
          ])
        };
      }
    },
    {
      id: 'RM-NAV', module: 'Room & Bed Management', route: 'room-bed-management', icon: 'open_in_new',
      title: 'Open Room Allocation',
      description: 'Navigates to Room & Bed Management.',
      phrases: ['allocate bed', 'open rooms'],
      question: '', actionVerb: 'NAVIGATE', actionName: 'navigateRooms', writeRequired: false,
      run: () => { navigateTo('room-bed-management'); return { text: 'Opened Room & Bed Management.' }; }
    },

    // 15. Visitor Management
    {
      id: 'VIS-CURRENT', module: 'Visitor Management', route: 'visitor-management', icon: 'badge',
      title: 'Visitors Currently Checked In',
      description: 'Shows family visitors and guests currently inside the facility.',
      phrases: ['current visitors', 'who is visiting', 'visitors checked in', 'visitor log'],
      question: '', actionVerb: 'READ', actionName: 'listCurrentVisitors', writeRequired: false,
      run: () => {
        const list = window.SCData.visitors;
        const activeCount = list.filter((v) => v.status === 'Currently Visiting').length;
        return {
          text: `${activeCount} visitor(s) currently inside (${list.length} recent logs):`,
          html: formatListHtml(list.map((v) => ({
            title: `${v.visitorName} → visiting ${v.memberName}`,
            sub: `${v.relationship} · Entry ${v.entryDate} ${v.entryTime}`,
            badge: v.status
          }))) + navActionBtn('visitor-management', 'Open Visitor Management')
        };
      }
    },
    {
      id: 'VIS-NEW', module: 'Visitor Management', route: 'visitor-management', icon: 'person_pin',
      title: 'Log Visitor Entry',
      description: 'Open Visitor Management to check in a family visitor or guest.',
      phrases: ['check in visitor', 'log visitor', 'new visitor'],
      question: '', actionVerb: 'CREATE', actionName: 'openVisitors', writeRequired: true,
      run: () => { navigateTo('visitor-management'); return { text: 'Opened Visitor Management.' }; }
    },

    // 16. Incident Management
    {
      id: 'INC-OPEN', module: 'Incident Management', route: 'incident-management', icon: 'report_problem',
      title: 'Open & Follow-up Incidents',
      description: 'Lists safety incidents under investigation or awaiting follow-up.',
      phrases: ['open incidents', 'incidents', 'safety incidents', 'falls reported'],
      question: '', actionVerb: 'READ', actionName: 'listOpenIncidents', writeRequired: false,
      run: () => {
        const list = window.SCData.incidents;
        return {
          text: `${list.filter((i) => i.status !== 'Resolved').length} active / ${list.length} total incident records:`,
          html: formatListHtml(list.map((i) => ({
            title: `${i.id}: ${i.memberName} (${i.incidentType} · ${i.severity})`,
            sub: `${i.date} ${i.time} · ${i.location}`,
            badge: i.status
          }))) + navActionBtn('incident-management', 'Open Incident Management')
        };
      }
    },
    {
      id: 'INC-CREATE', module: 'Incident Management', route: 'incident-management', icon: 'add_alert',
      title: 'Report Safety Incident',
      description: 'Opens Incident Management to document a fall, injury, or medical incident.',
      phrases: ['report incident', 'log incident', 'new incident'],
      question: '', actionVerb: 'CREATE', actionName: 'openIncidentModal', writeRequired: true,
      run: () => { navigateTo('incident-management'); return { text: 'Opened Incident Management.' }; }
    },

    // 17. Consultations
    {
      id: 'CNS-TODAY', module: 'Consultations', route: 'consultations', icon: 'stethoscope',
      title: 'Open & Today Consultations',
      description: 'Lists clinical assessments, diagnoses, and follow-up visits.',
      phrases: ['consultations today', 'open consultations', 'doctor visits', 'clinical assessments'],
      question: '', actionVerb: 'READ', actionName: 'listConsultations', writeRequired: false,
      run: () => {
        const D = window.SCData;
        return {
          text: `${D.consultations.length} clinical consultation records:`,
          html: formatListHtml(D.consultations.map((c) => ({
            title: `${c.patientName} (${c.visitType})`,
            sub: `${c.doctorName} · ${c.date} ${c.time} · ${c.diagnosis}`,
            badge: c.status
          }))) + navActionBtn('consultations', 'Open Consultations')
        };
      }
    },
    {
      id: 'CNS-BAL', module: 'Consultations', route: 'consultations', icon: 'account_balance_wallet',
      title: 'Pending Consultation Balances',
      description: 'Shows consultations with unpaid consultation balance.',
      phrases: ['consultation balance', 'unpaid consultations'],
      question: '', actionVerb: 'READ', actionName: 'listConsultationBalances', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = D.consultations.filter((c) => Number(c.balance || 0) > 0);
        return {
          text: `${list.length} consultation(s) with pending balance:`,
          html: formatListHtml(list.map((c) => ({
            title: `${c.patientName} (${c.consultationId})`,
            sub: `${c.doctorName} · ${c.date}`,
            right: D.formatCurrency(c.balance)
          })))
        };
      }
    },
    {
      id: 'CNS-NEW', module: 'Consultations', route: 'consultations', icon: 'medical_services',
      title: 'New Consultation',
      description: 'Navigates to Consultations to create a new clinical assessment.',
      phrases: ['new consultation', 'create consultation', 'book doctor'],
      question: '', actionVerb: 'CREATE', actionName: 'openConsultations', writeRequired: true,
      run: () => { navigateTo('consultations'); return { text: 'Opened Consultations module.' }; }
    },

    // 18. Sessions
    {
      id: 'SES-PKG', module: 'Sessions', route: 'sessions', icon: 'confirmation_number',
      title: 'Active Patient Session Packages',
      description: 'Shows physiotherapy & rehab session packs with remaining session balance.',
      phrases: ['session packages', 'patient packages', 'remaining sessions', 'physio packages'],
      question: '', actionVerb: 'READ', actionName: 'listPatientPackages', writeRequired: false,
      run: () => {
        const list = window.SCData.patientPackages;
        return {
          text: `${list.length} active Patient Packages:`,
          html: formatListHtml(list.map((p) => ({
            title: `${p.contactName} — ${p.packageName}`,
            sub: `${p.remainingSessions} of ${p.totalSessions} sessions left${p.expiryDate ? ` · Exp ${p.expiryDate}` : ' · No expiry'}`,
            badge: p.status
          }))) + navActionBtn('sessions', 'Open Sessions')
        };
      }
    },
    {
      id: 'SES-VISITS', module: 'Sessions', route: 'sessions', icon: 'event_available',
      title: 'Recent & Checked-In Therapy Visits',
      description: 'Lists recent and active therapy session visits.',
      phrases: ['therapy visits', 'session visits', 'checked in sessions'],
      question: '', actionVerb: 'READ', actionName: 'listSessionVisits', writeRequired: false,
      run: () => ({
        text: `${window.SCData.sessionVisits.length} therapy session visits:`,
        html: formatListHtml(window.SCData.sessionVisits.map((v) => ({
          title: `${v.patientName} — ${v.packageName}`,
          sub: `${v.specialistName} · ${v.date} ${v.checkInTime}`,
          badge: v.status
        })))
      })
    },

    // 19. Documents
    {
      id: 'DOC-PENDING', module: 'Documents', route: 'documents', icon: 'folder_managed',
      title: 'Pending, Rejected & Expiring Documents',
      description: 'Shows admission agreements, ID proofs, and fitness certificates needing verification or renewal.',
      phrases: ['pending documents', 'missing documents', 'expiring documents', 'rejected documents', 'kyc status'],
      question: '', actionVerb: 'READ', actionName: 'listActionableDocuments', writeRequired: false,
      run: () => {
        const list = window.SCData.documents.filter((d) => ['Uploaded', 'Under Review', 'Rejected', 'Expired'].includes(d.verificationStatus));
        return {
          text: `${list.length} document(s) requiring attention:`,
          html: formatListHtml(list.map((d) => ({
            title: `${d.memberName} — ${d.title}`,
            sub: `${d.category} · ${d.docType}`,
            badge: d.verificationStatus
          }))) + navActionBtn('documents', 'Open Documents')
        };
      }
    },
    {
      id: 'DOC-UPLOAD', module: 'Documents', route: 'documents', icon: 'upload_file',
      title: 'Upload Member Document',
      description: 'Opens Documents module to upload KYC, Medical, or Agreement files.',
      phrases: ['upload document', 'add document', 'new document'],
      question: '', actionVerb: 'CREATE', actionName: 'openDocuments', writeRequired: true,
      run: () => { navigateTo('documents'); return { text: 'Opened Documents module.' }; }
    },

    // 20. Expenses
    {
      id: 'EXP-PENDING', module: 'Expenses', route: 'expenses', icon: 'receipt_long',
      title: 'Pending Expense Approvals',
      description: 'Lists operational facility expenses awaiting Owner/Admin approval.',
      phrases: ['pending expenses', 'expenses to approve', 'unapproved expenses', 'expense approvals'],
      question: '', actionVerb: 'READ', actionName: 'listPendingExpenses', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const list = (D.expenses || []).filter((e) => e.approvalStatus === 'Pending Approval');
        return {
          text: `${list.length} expense(s) awaiting approval:`,
          html: formatListHtml(list.map((e) => ({
            title: `${e.expenseId}: ${e.expenseName}`,
            sub: `${e.category} · ${e.vendorName} · ${D.formatCurrency(e.amount)}`,
            badge: e.approvalStatus
          }))) + navActionBtn('expenses', 'Open Expenses')
        };
      }
    },
    {
      id: 'EXP-SUMMARY', module: 'Expenses', route: 'expenses', icon: 'analytics',
      title: 'Operational Spend Summary',
      description: 'Summarizes total Approved vs Pending vs Rejected operational expenditure.',
      phrases: ['expense summary', 'total expenses', 'facility spending', 'monthly spend'],
      question: '', actionVerb: 'READ', actionName: 'getExpenseSummary', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const exps = D.expenses || [];
        const approved = exps.filter((e) => e.approvalStatus === 'Approved').reduce((s, e) => s + Number(e.amount || 0), 0);
        const pending = exps.filter((e) => e.approvalStatus === 'Pending Approval').reduce((s, e) => s + Number(e.amount || 0), 0);
        return {
          text: `Facility Expenses Summary (${exps.length} records):`,
          html: formatListHtml([
            { title: 'Approved Expenses Total', right: D.formatCurrency(approved) },
            { title: 'Pending Approval Total', right: D.formatCurrency(pending) }
          ])
        };
      }
    },
    {
      id: 'EXP-APPROVE', module: 'Expenses', route: 'expenses', icon: 'check_circle',
      title: 'Approve Pending Expense',
      description: 'Approves a pending operational expense by Expense ID with audit trail.',
      phrases: ['approve expense', 'approve pending expense'],
      question: 'Enter Expense ID to approve (e.g., EXP-1002, EXP-1004):',
      suggestions: () => (window.SCData.expenses || []).filter((e) => e.approvalStatus === 'Pending Approval').map((e) => e.expenseId),
      actionVerb: 'UPDATE', actionName: 'approveExpense', writeRequired: true,
      run: (query) => {
        const D = window.SCData;
        const q = String(query || '').trim().toLowerCase();
        const exp = (D.expenses || []).find((e) => e.approvalStatus === 'Pending Approval' && (e.expenseId.toLowerCase() === q || e.expenseName.toLowerCase().includes(q)));
        if (!exp) return { text: `No pending expense matched "${query}".` };
        const actor = D.getActiveUser().fullName;
        exp.approvalStatus = 'Approved';
        exp.approvedBy = actor;
        exp.approvalDate = D.TODAY;
        exp.auditTrail = exp.auditTrail || [];
        exp.auditTrail.unshift({ timestamp: D.formatDisplayTimestamp(new Date()), actor, action: 'Approved', notes: 'Approved via Owner Assistant' });
        window.SCApp.refresh();
        return { text: `Approved ${exp.expenseId} ("${exp.expenseName}", ${D.formatCurrency(exp.amount)}).`, html: navActionBtn('expenses', 'View Expenses') };
      }
    },

    // 21. Leaves
    {
      id: 'LVE-PENDING', module: 'Leaves', route: 'leaves', icon: 'eco',
      title: 'Pending Leave Requests',
      description: 'Shows employee leave applications waiting for Owner/Admin review.',
      phrases: ['pending leaves', 'leave requests', 'who applied for leave', 'leaves to approve'],
      question: '', actionVerb: 'READ', actionName: 'listPendingLeaves', writeRequired: false,
      run: () => {
        const list = (window.SCData.leaves || []).filter((l) => l.status === 'Pending');
        return {
          text: `${list.length} pending leave request(s):`,
          html: formatListHtml(list.map((l) => ({
            title: `${l.id}: ${l.employeeName} (${l.leaveType})`,
            sub: `${l.startDate} to ${l.endDate} (${l.days}d) · ${l.reason}`,
            badge: l.status
          }))) + navActionBtn('leaves', 'Open Leaves')
        };
      }
    },
    {
      id: 'LVE-APPROVE', module: 'Leaves', route: 'leaves', icon: 'verified',
      title: 'Approve Leave Request',
      description: 'Approves a pending employee leave application and logs reviewer audit info.',
      phrases: ['approve leave', 'approve pending leave'],
      question: 'Enter Leave ID or employee name (e.g., LV-07, Sunita):',
      suggestions: () => (window.SCData.leaves || []).filter((l) => l.status === 'Pending').map((l) => l.id),
      actionVerb: 'UPDATE', actionName: 'approveLeave', writeRequired: true,
      run: (query) => {
        const D = window.SCData;
        const q = String(query || '').trim().toLowerCase();
        const lv = (D.leaves || []).find((l) => l.status === 'Pending' && (l.id.toLowerCase() === q || l.employeeName.toLowerCase().includes(q)));
        if (!lv) return { text: `No pending leave request matched "${query}".` };
        const actor = D.getActiveUser().fullName;
        lv.status = 'Approved';
        lv.reviewedBy = actor;
        lv.reviewedAt = D.TODAY;
        lv.reviewNote = 'Approved via Assistant';
        lv.history = lv.history || [];
        lv.history.unshift({ timestamp: D.formatDisplayTimestamp(new Date()), actor, action: 'Approved', note: 'Approved via Owner Assistant' });
        window.SCApp.refresh();
        return { text: `Approved leave ${lv.id} for ${lv.employeeName} (${lv.startDate} to ${lv.endDate}).`, html: navActionBtn('leaves', 'View Leaves') };
      }
    },
    {
      id: 'LVE-APPLY', module: 'Leaves', route: 'leaves', icon: 'post_add',
      title: 'Apply for Leave',
      description: 'Opens Leaves module to submit a new employee leave application.',
      phrases: ['apply leave', 'apply for leave', 'request leave'],
      question: '', actionVerb: 'CREATE', actionName: 'openLeaves', writeRequired: true,
      run: () => { navigateTo('leaves'); return { text: 'Opened Leaves module.' }; }
    },

    // 22. Greetings
    {
      id: 'GRT-TODAY', module: 'Greetings', route: 'greetings', icon: 'cake',
      title: 'Birthdays & Anniversaries Today',
      description: 'Lists contacts celebrating a Birthday or Anniversary today.',
      phrases: ['birthdays today', 'anniversaries today', 'greetings today', 'who has a birthday today'],
      question: '', actionVerb: 'READ', actionName: 'listGreetingsToday', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const [, mm, dd] = D.TODAY.split('-');
        const matches = (D.greetings || []).filter((g) => g.eventDate.slice(5) === `${mm}-${dd}`);
        return {
          text: matches.length ? `${matches.length} celebration(s) today (${D.TODAY}):` : `No birthdays or anniversaries recorded for ${D.TODAY}.`,
          html: formatListHtml(matches.map((g) => {
            const c = D.contacts.find((x) => x.contactId === g.contactId);
            return { title: `${c?.name || g.contactId} — ${g.eventType}`, sub: `${g.anniversaryType || 'Original: ' + g.eventDate} · ${c?.mobile || ''}`, badge: 'Today' };
          })) + navActionBtn('greetings', 'Open Greetings')
        };
      }
    },
    {
      id: 'GRT-UPCOMING', module: 'Greetings', route: 'greetings', icon: 'celebration',
      title: 'Upcoming Greetings (Next 15 Days)',
      description: 'Shows upcoming birthdays and anniversaries across contacts.',
      phrases: ['upcoming birthdays', 'upcoming greetings', 'upcoming anniversaries'],
      question: '', actionVerb: 'READ', actionName: 'listUpcomingGreetings', writeRequired: false,
      run: () => {
        const D = window.SCData;
        const items = (D.greetings || []).map((g) => {
          const c = D.contacts.find((x) => x.contactId === g.contactId);
          return { title: `${c?.name || g.contactId} (${g.eventType})`, sub: `Date: ${g.eventDate}${g.anniversaryType ? ' · ' + g.anniversaryType : ''}` };
        });
        return { text: `Upcoming & Saved Greetings (${items.length} total):`, html: formatListHtml(items) + navActionBtn('greetings', 'Open Greetings') };
      }
    },
    {
      id: 'GRT-ADD', module: 'Greetings', route: 'greetings', icon: 'add_circle',
      title: 'Add Greeting Record',
      description: 'Opens Add Greeting modal to record a Birthday or Anniversary for an existing Contact.',
      phrases: ['add birthday', 'add greeting', 'add anniversary'],
      question: '', actionVerb: 'CREATE', actionName: 'openGreetingModal', writeRequired: true,
      run: () => ({
        text: 'Open the Add Greeting dialog to link an occasion to an existing Contact.',
        html: openModalActionBtn("window.SCAssistant.navigateTo('greetings'); setTimeout(()=>window.SCGreetings?.openGreetingModal?.(), 60);", 'Open Add Greeting Form')
      })
    },

    // 23. Campaigns
    {
      id: 'CMP-STATUS', module: 'Campaigns', route: 'campaigns', icon: 'campaign',
      title: 'Campaigns Status Overview',
      description: 'Shows Draft, Scheduled, Published, and Cancelled facility announcements.',
      phrases: ['campaigns summary', 'show campaigns', 'announcements', 'draft campaigns', 'scheduled campaigns'],
      question: '', actionVerb: 'READ', actionName: 'listCampaigns', writeRequired: false,
      run: () => {
        const list = window.SCData.campaigns || [];
        return {
          text: `${list.length} Engagement Campaigns:`,
          html: formatListHtml(list.map((c) => ({
            title: `${c.title} (${c.category})`,
            sub: `${(c.audienceGroups || []).join(', ')} · By ${c.createdBy}`,
            badge: c.status
          }))) + navActionBtn('campaigns', 'Open Campaigns')
        };
      }
    },
    {
      id: 'CMP-CREATE', module: 'Campaigns', route: 'campaigns', icon: 'post_add',
      title: 'Create Announcement Campaign',
      description: 'Opens the Create Campaign dialog for news, events, notices, or service updates.',
      phrases: ['create campaign', 'new announcement', 'create notice', 'send announcement'],
      question: '', actionVerb: 'CREATE', actionName: 'openCampaignModal', writeRequired: true,
      run: () => ({
        text: 'Open the Create Campaign form to prepare an announcement.',
        html: openModalActionBtn("window.SCAssistant.navigateTo('campaigns'); setTimeout(()=>window.SCCampaigns?.openCampaignModal?.(), 60);", 'Open Create Campaign Form')
      })
    },

    // 24. Users
    {
      id: 'USR-LIST', module: 'Users', route: 'users', icon: 'manage_accounts',
      title: 'Active Team & Roles Summary',
      description: 'Lists Owner, Admin, and User accounts with current status.',
      phrases: ['list users', 'team access', 'user roles', 'who has access'],
      question: '', actionVerb: 'READ', actionName: 'listUsers', writeRequired: false,
      run: () => {
        const list = window.SCData.systemUsers || [];
        return {
          text: `${list.length} team user accounts:`,
          html: formatListHtml(list.map((u) => ({
            title: `${u.fullName} (${u.role})`,
            sub: `${u.designation} · ${u.email}`,
            badge: u.status
          }))) + navActionBtn('users', 'Open Users & Access')
        };
      }
    },
    {
      id: 'USR-ADD', module: 'Users', route: 'users', icon: 'person_add',
      title: 'Add Team User',
      description: 'Opens Add User modal to invite staff and configure module permissions.',
      phrases: ['add user', 'invite staff', 'create user'],
      question: '', actionVerb: 'CREATE', actionName: 'openUserModal', writeRequired: true,
      run: () => ({
        text: 'Open the Add User dialog to invite a team member and assign role permissions.',
        html: openModalActionBtn("window.SCAssistant.navigateTo('users'); setTimeout(()=>window.SCUsers?.openUserModal?.(), 60);", 'Open Add User Form')
      })
    },

    // 25. Deletions
    {
      id: 'DEL-LOG', module: 'Deletions', route: 'deletions', icon: 'delete_history',
      title: 'Recent Deletions Audit Log',
      description: 'Shows deleted records, reasons given, actor, and timestamp.',
      phrases: ['deletions log', 'what was deleted', 'deletion history', 'audit deletions'],
      question: '', actionVerb: 'READ', actionName: 'listDeletions', writeRequired: false,
      run: () => {
        const list = window.SCData.deletions || [];
        return {
          text: `${list.length} recorded deletion audit entries:`,
          html: formatListHtml(list.map((d) => ({
            title: `${d.recordName} (${d.entityType})`,
            sub: `Reason: "${d.reason}" · By ${d.deletedBy} · ${d.when}`
          }))) + navActionBtn('deletions', 'Open Deletions Report')
        };
      }
    },

    // 26. Reports (PDF & CSV)
    {
      id: 'REP-PDF', module: 'Reports', route: 'reports', icon: 'picture_as_pdf',
      title: 'Download Report PDF',
      description: 'Generates and downloads a formatted A4 PDF report for any Senior Care report category.',
      phrases: ['download pdf', 'generate pdf', 'export pdf', 'download revenue pdf', 'pdf report'],
      question: 'Which report PDF would you like to download? (e.g. Membership, Attendance, Expense, Revenue, Incident)',
      suggestions: () => ['Membership Reports', 'Revenue Reports', 'Expense Reports', 'Attendance Reports', 'Incident Reports'],
      actionVerb: 'EXPORT', actionName: 'exportPdf', writeRequired: false,
      run: (query) => {
        const categories = [
          'Membership Reports', 'Attendance Reports', 'Activity Participation Reports',
          'Care Task Reports', 'Health Observation Reports', 'Diet Reports',
          'Room Occupancy Reports', 'Visitor Reports', 'Incident Reports',
          'Revenue Reports', 'Expense Reports'
        ];
        const q = String(query || '').trim().toLowerCase();
        const matched = categories.find((c) => c.toLowerCase().includes(q)) || 'Revenue Reports';
        if (window.SCReports) {
          window.SCReports.setCategory(matched);
          setTimeout(() => window.SCReports.exportPdf(), 50);
          return { text: `Generating and downloading PDF for "${matched}"...`, html: navActionBtn('reports', 'Open Reports Center') };
        }
        return { text: 'Reports module is unavailable right now.' };
      }
    },
    {
      id: 'REP-CSV', module: 'Reports', route: 'reports', icon: 'download',
      title: 'Export Report CSV',
      description: 'Exports the active or selected report dataset as CSV.',
      phrases: ['export csv', 'download csv', 'spreadsheet export'],
      question: '', actionVerb: 'EXPORT', actionName: 'exportCsv', writeRequired: false,
      run: () => {
        if (window.SCReports) {
          window.SCReports.exportCsv();
          return { text: 'Exported current Senior Care report CSV.', html: navActionBtn('reports', 'Open Reports Center') };
        }
        return { text: 'Reports module unavailable.' };
      }
    },
    {
      id: 'REP-NAV', module: 'Reports', route: 'reports', icon: 'analytics',
      title: 'Open Reports Center',
      description: 'Navigate to Senior Care Reports for analytics, CSV, and PDF exports.',
      phrases: ['open reports', 'go to reports', 'show analytics'],
      question: '', actionVerb: 'NAVIGATE', actionName: 'navigateReports', writeRequired: false,
      run: () => { navigateTo('reports'); return { text: 'Opened Senior Care Reports.' }; }
    }
  ];

  // Add quick navigation skills for remaining modules without duplicate clutter so every module hits comprehensive coverage
  const EXTRA_NAV_SKILLS = [
    { id: 'MEM-NAV-DIR', module: 'Member Directory', route: 'member-directory', icon: 'open_in_new', title: 'Open Member Directory', phrases: ['open member directory'], description: 'Open the full Senior Care Member Directory.' },
    { id: 'ATT-NAV', module: 'Attendance', route: 'attendance', icon: 'open_in_new', title: 'Open Attendance Register', phrases: ['open attendance'], description: 'Open daily Day Care & Residential attendance register.' },
    { id: 'FAM-NAV', module: 'Family Contacts', route: 'family-contacts', icon: 'open_in_new', title: 'Open Family Contacts', phrases: ['open family contacts'], description: 'Open guardian & emergency contact records.' },
    { id: 'SES-NEW', module: 'Sessions', route: 'sessions', icon: 'add_circle', title: 'Assign Session Package', phrases: ['assign package', 'book session'], description: 'Navigate to Sessions to assign packages or book visits.', actionVerb: 'CREATE', writeRequired: true },
    { id: 'USR-NAV', module: 'Users', route: 'users', icon: 'settings', title: 'Manage Module Permissions', phrases: ['manage permissions', 'user permissions'], description: 'Open Users & Access Management to configure role permissions.' },
    { id: 'DEL-NAV', module: 'Deletions', route: 'deletions', icon: 'delete', title: 'Open Deletions Report', phrases: ['open deletions', 'go to deletions'], description: 'View the immutable audit log of deleted records and reasons.' },
    { id: 'CMP-SCHED', module: 'Campaigns', route: 'campaigns', icon: 'schedule_send', title: 'View Scheduled Campaigns', phrases: ['scheduled announcements', 'upcoming campaigns'], description: 'List campaigns scheduled for future publication.' },
    { id: 'EXP-NEW', module: 'Expenses', route: 'expenses', icon: 'add_card', title: 'Record Facility Expense', phrases: ['add expense', 'record expense', 'new expense'], description: 'Navigate to Expenses to log a new operational expenditure.', actionVerb: 'CREATE', writeRequired: true },
    { id: 'GRT-ANNIV', module: 'Greetings', route: 'greetings', icon: 'favorite', title: 'View Upcoming Anniversaries', phrases: ['anniversaries this month', 'wedding anniversaries'], description: 'Filter and review upcoming contact anniversaries.' },
    { id: 'VIS-OUT', module: 'Visitor Management', route: 'visitor-management', icon: 'how_to_reg', title: 'Today Visitor Check-Outs', phrases: ['visitor check out', 'visitors today'], description: 'Review visitors who have checked in or checked out recently.' },
    { id: 'INC-SEV', module: 'Incident Management', route: 'incident-management', icon: 'health_and_safety', title: 'Incident Severity Breakdown', phrases: ['incident severity', 'high severity incidents'], description: 'Check incident counts grouped by severity and resolution status.' },
    { id: 'DIET-MENU', module: 'Diet & Nutrition', route: 'diet-nutrition', icon: 'calendar_today', title: 'Weekly Kitchen Menu', phrases: ['weekly menu', 'today kitchen menu'], description: 'Open weekly breakfast, lunch, snack & dinner meal plan.' },
    { id: 'HLT-ALERT', module: 'Health Records', route: 'health-records', icon: 'favorite_border', title: 'Recent Blood Sugar & BP Trends', phrases: ['bp trends', 'sugar trends'], description: 'Review recent glycemic and blood pressure readings.' },
    { id: 'BIL-TXNS', module: 'Billing & Payments', route: 'billing-payments', icon: 'receipt', title: 'Recent Payment Transactions', phrases: ['recent payments', 'payment transactions'], description: 'Check latest received fee & package transactions.' }
  ];

  EXTRA_NAV_SKILLS.forEach((s) => {
    SKILLS.push({
      question: '',
      actionVerb: s.actionVerb || 'NAVIGATE',
      actionName: s.id.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      writeRequired: Boolean(s.writeRequired),
      run: () => {
        if (s.id === 'CMP-SCHED') {
          const list = (window.SCData.campaigns || []).filter((c) => c.status === 'Scheduled');
          return { text: `${list.length} scheduled campaign(s):`, html: formatListHtml(list.map((c) => ({ title: c.title, sub: `${c.scheduledDate} ${c.scheduledTime || ''}`, badge: c.status }))) };
        }
        if (s.id === 'GRT-ANNIV') {
          const list = (window.SCData.greetings || []).filter((g) => g.eventType === 'Anniversary');
          return { text: `${list.length} anniversary greeting(s):`, html: formatListHtml(list.map((g) => {
            const c = window.SCData.contacts.find((x) => x.contactId === g.contactId);
            return { title: `${c?.name || g.contactId} (${g.anniversaryType || 'Anniversary'})`, sub: g.eventDate };
          })) };
        }
        if (s.id === 'INC-SEV') {
          const inc = window.SCData.incidents;
          return { text: `Incident Breakdown (${inc.length} total):`, html: formatListHtml(['High', 'Medium', 'Low'].map((sv) => ({ title: `${sv} Severity`, badge: sv, right: `${inc.filter((i) => i.severity === sv).length}` }))) };
        }
        if (s.id === 'BIL-TXNS') {
          const D = window.SCData;
          return { text: 'Latest Payment Transactions:', html: formatListHtml(D.paymentTransactions.slice(0, 8).map((t) => ({ title: `${t.memberName} (${t.txId})`, sub: `${t.date} · ${t.method} · ${t.invoiceNo}`, right: D.formatCurrency(t.amount) }))) };
        }
        navigateTo(s.route);
        return { text: `Opened ${s.module}.` };
      },
      ...s
    });
  });

  function getAuthorizedSkills() {
    return SKILLS.filter((sk) => {
      if (!window.SCApp.hasModuleAccess(sk.route)) return false;
      if (sk.writeRequired && !window.SCApp.canWrite(sk.route)) return false;
      return true;
    });
  }

  function navigateTo(route) {
    state.isOpen = false;
    renderHost();
    window.location.hash = `#${route}`;
  }

  function getSlashCmd(sk) {
    const slug = String(sk.title || sk.id)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `/${slug}`;
  }

  function getSlashSuggestions(inputVal) {
    const raw = String(inputVal || '');
    if (!raw.startsWith('/')) return [];
    const token = raw.slice(1).split(/\s+/)[0].toLowerCase();
    const rest = raw.slice(1).trim().toLowerCase();
    const available = getAuthorizedSkills();
    if (!rest) return available.slice(0, 12);

    return available
      .map((sk) => {
        const cmd = getSlashCmd(sk).slice(1);
        const mod = sk.module.toLowerCase();
        const route = sk.route.toLowerCase();
        const title = sk.title.toLowerCase();
        const desc = sk.description.toLowerCase();
        const phrases = (sk.phrases || []).join(' ').toLowerCase();
        let score = 0;
        if (cmd.startsWith(token)) score += 90;
        if (mod.startsWith(token) || route.startsWith(token)) score += 80;
        if (title.startsWith(token)) score += 70;
        if (cmd.includes(token)) score += 50;
        if (mod.includes(rest) || route.includes(rest)) score += 45;
        if (title.includes(rest)) score += 40;
        if (phrases.includes(rest)) score += 30;
        if (desc.includes(rest)) score += 15;
        return { sk, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.sk.title.localeCompare(b.sk.title))
      .map((x) => x.sk)
      .slice(0, 12);
  }

  function matchSkill(inputText) {
    const rawQ = String(inputText || '').trim();
    const q = rawQ.toLowerCase();
    if (!q) return { skill: null, extractedArg: '' };

    const available = getAuthorizedSkills();

    if (q.startsWith('/')) {
      const spaceIdx = rawQ.indexOf(' ');
      const cmdToken = (spaceIdx === -1 ? rawQ : rawQ.slice(0, spaceIdx)).toLowerCase();
      const trailingArg = spaceIdx === -1 ? '' : rawQ.slice(spaceIdx + 1).trim();
      const exactCmd = available.find((sk) => getSlashCmd(sk) === cmdToken);
      if (exactCmd) return { skill: exactCmd, extractedArg: trailingArg };
      const prefixHits = getSlashSuggestions(rawQ);
      if (prefixHits.length) return { skill: prefixHits[0], extractedArg: trailingArg };
    }

    let best = null;
    let bestScore = 0;

    available.forEach((sk) => {
      let score = 0;
      const titleL = sk.title.toLowerCase();
      if (q === titleL) score += 100;
      else if (q.includes(titleL) || titleL.includes(q)) score += 45;

      (sk.phrases || []).forEach((p) => {
        const pl = p.toLowerCase();
        if (q === pl) score += 120;
        else if (q.includes(pl)) score += 60 + pl.length;
        else if (pl.includes(q) && q.length >= 3) score += 35;
      });

      const words = q.split(/\s+/).filter((w) => w.length >= 3);
      words.forEach((w) => {
        if (titleL.includes(w)) score += 10;
        if (sk.module.toLowerCase().includes(w)) score += 8;
        if (sk.description.toLowerCase().includes(w)) score += 4;
      });

      if (score > bestScore) {
        bestScore = score;
        best = sk;
      }
    });

    if (!best || bestScore < 14) return { skill: null, extractedArg: '' };

    let extractedArg = '';
    if (best.question) {
      let remainder = q;
      (best.phrases || []).forEach((p) => {
        const pl = p.toLowerCase();
        if (remainder.includes(pl)) remainder = remainder.replace(pl, '').trim();
      });
      remainder = remainder.replace(/^(for|of|about|on|id)\s+/i, '').trim();
      extractedArg = remainder;
    }

    return { skill: best, extractedArg };
  }

  function appendMessage(msg) {
    state.messages.push({
      id: 'MSG-' + Date.now() + Math.floor(Math.random() * 1000),
      timestamp: window.SCData?.formatDisplayTimestamp ? window.SCData.formatDisplayTimestamp(new Date()) : '',
      ...msg
    });
  }

  function sendPrompt(rawText) {
    const inp = document.getElementById('sc-ast-input');
    const text = String(rawText ?? inp?.value ?? '').trim();
    if (!text) return;

    state.activeTab = 'chat';
    state.draftInput = '';
    state.slashMatches = [];
    state.slashIndex = 0;
    appendMessage({ sender: 'user', text });

    if (state.pendingSkillId) {
      const pending = SKILLS.find((s) => s.id === state.pendingSkillId);
      state.pendingSkillId = '';
      if (pending) {
        executeSkillObj(pending, text);
        renderHost();
        scrollChatToBottom();
        return;
      }
    }

    const { skill, extractedArg } = matchSkill(text);
    if (!skill) {
      const suggestions = getAuthorizedSkills().slice(0, 6);
      appendMessage({
        sender: 'assistant',
        text: `I could not match "${text}" to a specific action. Try one of these quick skills or open "My Skills" to browse all ${getAuthorizedSkills().length} commands:`,
        chips: suggestions.map((s) => ({ label: s.phrases[0] || s.title, skillTitle: s.title }))
      });
      renderHost();
      scrollChatToBottom();
      return;
    }

    executeSkillObj(skill, extractedArg);
    renderHost();
    scrollChatToBottom();
  }

  function executeSkillObj(skill, arg) {
    if (!window.SCApp.hasModuleAccess(skill.route)) {
      appendMessage({ sender: 'assistant', text: `Access restricted: your role does not have permission for ${skill.module}.` });
      return;
    }
    if (skill.writeRequired && !window.SCApp.canWrite(skill.route)) {
      appendMessage({ sender: 'assistant', text: `Read-only access: your role cannot execute write actions in ${skill.module}.` });
      return;
    }
    if (skill.question && !arg) {
      state.pendingSkillId = skill.id;
      const quickOptions = typeof skill.suggestions === 'function' ? skill.suggestions() : [];
      appendMessage({
        sender: 'assistant',
        text: `${skill.title}: ${skill.question}`,
        chips: quickOptions.map((opt) => ({ label: opt, rawReply: opt }))
      });
      return;
    }

    const res = skill.run(arg || '');
    appendMessage({
      sender: 'assistant',
      skillBadge: `${skill.module} · ${skill.title}`,
      text: res?.text || 'Done.',
      html: res?.html || ''
    });
  }

  function runSkillDirect(skillId, phrase) {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk) return;
    state.activeTab = 'chat';
    state.pendingSkillId = '';
    if (phrase) {
      sendPrompt(phrase);
    } else {
      appendMessage({ sender: 'user', text: sk.title });
      executeSkillObj(sk, '');
      renderHost();
      scrollChatToBottom();
    }
  }

  function scrollChatToBottom() {
    setTimeout(() => {
      const el = document.getElementById('sc-ast-chat-feed');
      if (el) el.scrollTop = el.scrollHeight;
    }, 30);
  }

  function renderChatView() {
    const UI = window.SCUI;
    const D = window.SCData;
    const u = D.getActiveUser();
    const quickPrompts = [
      "today's facility summary",
      'birthdays today',
      'overdue invoices',
      'available beds',
      'pending leaves',
      'pending expenses',
      'open leads',
      'download revenue pdf'
    ];

    return `
      <div class="flex flex-col h-[70vh] min-h-[440px]">
        <!-- Active User Context + Quick Prompts -->
        <div class="px-4 py-2.5 border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-2">
          <span class="text-label-sm text-light-on-surface-variant">
            Assistant active for <strong class="text-light-on-surface">${UI.esc(u.fullName)}</strong> (${UI.esc(u.role)} · ${getAuthorizedSkills().length} authorized skills)
          </span>
          <button type="button" onclick="window.SCAssistant.setTab('skills')" class="text-label-sm font-medium text-light-primary hover:underline">
            Browse All ${getAuthorizedSkills().length} Skills →
          </button>
        </div>

        <!-- Chat Feed -->
        <div id="sc-ast-chat-feed" class="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-light-surface">
          ${state.messages.map((m) => {
            if (m.sender === 'user') {
              return `
                <div class="self-end max-w-[82%] rounded-md bg-light-primary text-light-on-primary px-3.5 py-2 text-body-sm shadow-xs">
                  ${UI.esc(m.text)}
                </div>
              `;
            }
            return `
              <div class="self-start max-w-[92%] w-full sm:w-auto sm:min-w-[320px] rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-4 py-3 text-body-sm shadow-xs">
                ${m.skillBadge ? `<div class="text-[11px] font-label uppercase tracking-wide text-light-primary font-semibold mb-1">${UI.esc(m.skillBadge)}</div>` : ''}
                <div class="text-light-on-surface whitespace-pre-line">${UI.esc(m.text)}</div>
                ${m.html || ''}
                ${m.chips && m.chips.length ? `
                  <div class="mt-2.5 flex flex-wrap gap-1.5">
                    ${m.chips.map((c) => `
                      <button type="button" onclick="window.SCAssistant.sendPrompt('${UI.esc(c.rawReply || c.label)}')"
                        class="rounded-full border border-light-primary/40 bg-light-primary-container px-2.5 py-1 text-label-sm text-light-primary hover:opacity-90">
                        ${UI.esc(c.label)}
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <!-- Quick Chips + Composer -->
        <div class="p-3 border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            ${quickPrompts.map((qp) => `
              <button type="button" onclick="window.SCAssistant.sendPrompt('${UI.esc(qp)}')"
                class="shrink-0 rounded-full border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-[11px] font-label text-light-on-surface-variant hover:text-light-primary hover:border-light-primary/40">
                ${UI.esc(qp)}
              </button>
            `).join('')}
          </div>
          <div class="relative flex flex-col">
            <!-- Live Slash-Command Suggestions Popover -->
            <div id="sc-ast-slash-menu" class="hidden absolute bottom-full left-0 right-0 mb-2 rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-xl overflow-hidden z-20 max-h-64 overflow-y-auto"></div>

            <form onsubmit="event.preventDefault(); window.SCAssistant.sendPrompt();" class="flex items-center gap-2">
              <input id="sc-ast-input" type="text" autocomplete="off"
                value="${UI.esc(state.draftInput)}"
                oninput="window.SCAssistant._onComposerInput(this.value)"
                onkeydown="window.SCAssistant._onComposerKeydown(event)"
                placeholder="${state.pendingSkillId ? 'Type your answer...' : 'Ask anything or type / for module commands (e.g. /mem, /att, /exp)...'}"
                class="flex-1 rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm text-light-on-surface" />
              ${UI.btnPrimary({ label: 'Send', icon: 'send', type: 'submit' })}
            </form>
          </div>
        </div>
      </div>
    `;
  }

  function renderSkillsView() {
    const UI = window.SCUI;
    const authorized = getAuthorizedSkills();
    const modules = Array.from(new Set(authorized.map((s) => s.module)));
    const q = state.skillSearch.trim().toLowerCase();

    const filtered = authorized.filter((s) => {
      const matchMod = !state.moduleFilter || s.module === state.moduleFilter;
      const matchQ = !q || `${s.title} ${s.module} ${s.description} ${s.actionName} ${(s.phrases || []).join(' ')}`.toLowerCase().includes(q);
      return matchMod && matchQ;
    });

    return `
      <!-- Exact Thinkonic Ping Dark My Skills Layout -->
      <div class="bg-[#111218] text-gray-100 p-4 sm:p-5 h-[70vh] min-h-[440px] flex flex-col gap-4 overflow-hidden">
        <!-- Top Bar: My Skills + Count Badge + Search -->
        <div class="flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div class="flex items-center gap-2.5">
            <h3 class="font-headline text-headline-sm text-white font-bold">My Skills</h3>
            <span class="inline-flex items-center justify-center rounded-full bg-[#5B21B6]/50 border border-[#7C3AED]/50 px-2.5 py-0.5 text-label-sm text-violet-200 tabular-nums">
              ${filtered.length}
            </span>
          </div>
          <div class="relative w-full sm:w-64">
            <span class="material-symbols-outlined text-[16px] text-gray-400 absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input id="sc-skills-search" type="search" value="${UI.esc(state.skillSearch)}"
              oninput="window.SCAssistant.setSkillSearch(this.value)"
              placeholder="Search skills..."
              class="w-full rounded-md bg-[#1B1D25] border border-white/10 pl-9 pr-3 py-1.5 text-body-sm text-gray-100 placeholder:text-gray-500 focus:border-violet-500 focus:ring-0" />
          </div>
        </div>

        <!-- Module Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5 max-h-24 overflow-y-auto shrink-0 pb-1">
          <button type="button" onclick="window.SCAssistant.setModuleFilter('')"
            class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-label-sm border transition-colors ${!state.moduleFilter ? 'bg-[#1D202B] border-white text-white font-semibold' : 'bg-[#181A22] border-white/10 text-gray-300 hover:border-white/30'}">
            All Modules
          </button>
          ${modules.map((mod) => {
            const active = state.moduleFilter === mod;
            const icon = authorized.find((s) => s.module === mod)?.icon || 'widgets';
            return `
              <button type="button" onclick="window.SCAssistant.setModuleFilter('${UI.esc(mod)}')"
                class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm border transition-colors ${active ? 'bg-[#1D202B] border-white text-white font-semibold' : 'bg-[#181A22] border-white/10 text-gray-300 hover:border-white/30'}">
                <span class="material-symbols-outlined text-[14px]">${UI.esc(icon)}</span>
                <span>${UI.esc(mod)}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Accordion Skill Cards -->
        <div class="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1">
          ${filtered.length === 0 ? `
            <div class="py-12 text-center text-body-sm text-gray-400">No skills matched your search.</div>
          ` : filtered.map((sk) => {
            const isExpanded = state.expandedSkillId === sk.id;
            return `
              <div class="rounded-lg bg-[#171921] border transition-colors ${isExpanded ? 'border-white/80 shadow-md' : 'border-white/10 hover:border-white/25'}">
                <button type="button" onclick="window.SCAssistant.toggleSkill('${UI.esc(sk.id)}')"
                  class="w-full px-4 py-3 flex items-center justify-between gap-3 text-left">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-md bg-[#222530] border border-white/10 flex items-center justify-center text-gray-300 shrink-0">
                      <span class="material-symbols-outlined text-[18px]">${UI.esc(sk.icon)}</span>
                    </div>
                    <div class="min-w-0">
                      <div class="font-title text-title-md text-white font-semibold truncate">${UI.esc(sk.title)}</div>
                      <div class="flex items-center gap-2 mt-0.5 min-w-0">
                        <span class="rounded bg-[#262936] px-2 py-0.5 text-[11px] font-medium text-gray-300 shrink-0">${UI.esc(sk.module)}</span>
                        <span class="text-body-sm text-gray-400 truncate">${UI.esc(sk.description)}</span>
                      </div>
                    </div>
                  </div>
                  <span class="material-symbols-outlined text-[20px] text-gray-400 shrink-0 transition-transform ${isExpanded ? 'rotate-180 text-white' : ''}">expand_more</span>
                </button>

                ${isExpanded ? `
                  <div class="px-4 pb-4 pt-2 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4 text-body-sm">
                    <!-- Column 1: SAY SOMETHING LIKE -->
                    <div>
                      <div class="text-[11px] font-label uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                        <span class="material-symbols-outlined text-[14px]">chat</span>
                        <span>SAY SOMETHING LIKE</span>
                      </div>
                      <div class="flex flex-col gap-1.5">
                        ${(sk.phrases || []).map((p) => `
                          <button type="button" onclick="window.SCAssistant.runSkillDirect('${UI.esc(sk.id)}', '${UI.esc(p)}')"
                            class="text-left rounded bg-[#222530] hover:bg-[#2E3242] border border-white/10 px-3 py-1.5 text-body-sm text-gray-200 transition-colors">
                            &ldquo;${UI.esc(p)}&rdquo;
                          </button>
                        `).join('')}
                      </div>
                    </div>

                    <!-- Column 2: QUESTIONS / NO QUESTIONS -->
                    <div>
                      <div class="text-[11px] font-label uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                        <span class="material-symbols-outlined text-[14px]">checklist</span>
                        <span>${sk.question ? 'QUESTIONS' : 'NO QUESTIONS'}</span>
                      </div>
                      <p class="text-body-sm text-gray-300">
                        ${sk.question ? UI.esc(sk.question) : 'Runs immediately, no input needed.'}
                      </p>
                    </div>

                    <!-- Column 3: ACTIONS -->
                    <div class="flex flex-col justify-between gap-3">
                      <div>
                        <div class="text-[11px] font-label uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                          <span class="material-symbols-outlined text-[14px]">bolt</span>
                          <span>ACTIONS</span>
                        </div>
                        <div class="flex items-center gap-2">
                          <span class="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${getActionBadgeStyle(sk.actionVerb)}">
                            ${UI.esc(sk.actionVerb)}
                          </span>
                          <span class="font-mono text-body-sm text-gray-200">${UI.esc(sk.actionName)}</span>
                        </div>
                      </div>
                      <div>
                        <button type="button" onclick="window.SCAssistant.runSkillDirect('${UI.esc(sk.id)}')"
                          class="inline-flex items-center gap-1.5 rounded bg-light-primary text-white px-3 py-1.5 text-label-sm font-medium hover:opacity-95">
                          <span class="material-symbols-outlined text-[15px]">play_arrow</span>
                          <span>Run in Chat</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderHost(focusInputId = '') {
    const root = document.getElementById('sc-assistant-root');
    if (!root) return;
    const UI = window.SCUI;
    const count = getAuthorizedSkills().length;

    root.innerHTML = `
      <!-- Global Floating Launcher Button -->
      <button type="button" onclick="window.SCAssistant.toggleOpen()" aria-label="Open Ping Assistant and Skills"
        class="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-4 py-2.5 shadow-lg hover:opacity-95 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
        <span class="material-symbols-outlined text-[20px]">smart_toy</span>
        <span class="font-label text-label-lg font-semibold">Ping Assistant</span>
        <span class="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-mono tabular-nums">${count}</span>
      </button>

      ${state.isOpen ? `
        <div class="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-gray-900/50 backdrop-blur-[1px]">
          <div class="w-full max-w-5xl rounded-lg overflow-hidden shadow-2xl border border-light-outline-variant bg-light-surface-container-lowest flex flex-col animate-modal-in">
            <!-- Assistant Top Bar -->
            <header class="px-4 py-3 bg-[#151722] text-white flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-full bg-light-primary text-white flex items-center justify-center">
                  <span class="material-symbols-outlined text-[18px]">smart_toy</span>
                </div>
                <div>
                  <div class="font-headline text-title-md font-bold leading-tight">Thinkonic Ping Assistant</div>
                  <div class="text-[11px] text-gray-400">Owner &amp; Staff Module Assistant · ${count} Skills Available</div>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <div class="inline-flex rounded-md bg-[#1F2230] p-0.5 border border-white/10">
                  <button type="button" onclick="window.SCAssistant.setTab('chat')"
                    class="px-3 py-1 rounded text-label-sm font-medium transition-colors ${state.activeTab === 'chat' ? 'bg-light-primary text-white' : 'text-gray-300 hover:text-white'}">
                    Chat
                  </button>
                  <button type="button" onclick="window.SCAssistant.setTab('skills')"
                    class="px-3 py-1 rounded text-label-sm font-medium transition-colors ${state.activeTab === 'skills' ? 'bg-light-primary text-white' : 'text-gray-300 hover:text-white'}">
                    My Skills (${count})
                  </button>
                </div>
                <button type="button" onclick="window.SCAssistant.close()" aria-label="Close Assistant"
                  class="w-8 h-8 rounded-md text-gray-300 hover:bg-white/10 flex items-center justify-center">
                  <span class="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </header>

            ${state.activeTab === 'chat' ? renderChatView() : renderSkillsView()}
          </div>
        </div>
      ` : ''}
    `;

    if (focusInputId) {
      const el = document.getElementById(focusInputId);
      if (el) {
        el.focus();
        const len = el.value.length;
        if (typeof el.setSelectionRange === 'function') el.setSelectionRange(len, len);
      }
    }
  }

  function renderSlashMenu() {
    const menu = document.getElementById('sc-ast-slash-menu');
    if (!menu) return;
    const UI = window.SCUI;
    const items = state.slashMatches || [];
    if (!items.length || !state.draftInput.startsWith('/')) {
      menu.classList.add('hidden');
      menu.innerHTML = '';
      return;
    }

    if (state.slashIndex >= items.length) state.slashIndex = 0;
    menu.classList.remove('hidden');
    menu.innerHTML = `
      <div class="px-3 py-1.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between text-[11px] font-label uppercase text-light-on-surface-variant">
        <span>Matching Operations (${items.length})</span>
        <span>↑↓ Navigate · Tab Autocomplete · Enter Run</span>
      </div>
      <div class="divide-y divide-light-outline-variant">
        ${items.map((sk, idx) => {
          const active = idx === state.slashIndex;
          const cmd = getSlashCmd(sk);
          return `
            <button type="button" data-slash-idx="${idx}"
              onmouseenter="window.SCAssistant._setSlashIndex(${idx})"
              onclick="window.SCAssistant._pickSlashSkill('${UI.esc(sk.id)}')"
              class="w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors ${active ? 'bg-light-primary-container/70' : 'hover:bg-light-surface-container-low'}">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-7 h-7 rounded bg-light-surface-container flex items-center justify-center text-light-primary shrink-0">
                  <span class="material-symbols-outlined text-[16px]">${UI.esc(sk.icon)}</span>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-label-sm font-semibold text-light-primary">${UI.esc(cmd)}</span>
                    <span class="font-body text-body-sm font-medium text-light-on-surface truncate">${UI.esc(sk.title)}</span>
                  </div>
                  <div class="text-[11px] text-light-on-surface-variant truncate">${UI.esc(sk.description)}</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="rounded bg-light-surface-container px-2 py-0.5 text-[11px] font-label text-light-on-secondary-container">${UI.esc(sk.module)}</span>
                <span class="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold bg-light-primary-container text-light-primary">${UI.esc(sk.actionVerb)}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function _onComposerInput(val) {
    state.draftInput = val;
    if (val.startsWith('/')) {
      state.slashMatches = getSlashSuggestions(val);
      state.slashIndex = 0;
    } else {
      state.slashMatches = [];
      state.slashIndex = 0;
    }
    renderSlashMenu();
  }

  function _setSlashIndex(idx) {
    state.slashIndex = idx;
    document.querySelectorAll('#sc-ast-slash-menu [data-slash-idx]').forEach((btn) => {
      const i = Number(btn.getAttribute('data-slash-idx'));
      btn.classList.toggle('bg-light-primary-container/70', i === idx);
    });
  }

  function _pickSlashSkill(skillId) {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk) return;
    state.slashMatches = [];
    state.draftInput = '';
    renderSlashMenu();
    runSkillDirect(sk.id);
  }

  function _onComposerKeydown(e) {
    const items = state.slashMatches || [];
    if (!items.length || !state.draftInput.startsWith('/')) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.slashIndex = (state.slashIndex + 1) % items.length;
      renderSlashMenu();
      document.querySelector(`[data-slash-idx="${state.slashIndex}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.slashIndex = (state.slashIndex - 1 + items.length) % items.length;
      renderSlashMenu();
      document.querySelector(`[data-slash-idx="${state.slashIndex}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const chosen = items[state.slashIndex] || items[0];
      if (chosen) {
        const cmd = `${getSlashCmd(chosen)} `;
        state.draftInput = cmd;
        state.slashMatches = [];
        const inp = document.getElementById('sc-ast-input');
        if (inp) {
          inp.value = cmd;
          inp.focus();
        }
        renderSlashMenu();
      }
    } else if (e.key === 'Enter') {
      const hasInlineArg = state.draftInput.trim().includes(' ');
      if (!hasInlineArg) {
        e.preventDefault();
        const chosen = items[state.slashIndex] || items[0];
        if (chosen) _pickSlashSkill(chosen.id);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      state.slashMatches = [];
      renderSlashMenu();
    }
  }

  return {
    mount: () => renderHost(),
    toggleOpen: () => { state.isOpen = !state.isOpen; renderHost(state.isOpen && state.activeTab === 'chat' ? 'sc-ast-input' : ''); },
    open: (tab = 'chat') => { state.isOpen = true; state.activeTab = tab; renderHost(tab === 'chat' ? 'sc-ast-input' : ''); },
    close: () => { state.isOpen = false; state.slashMatches = []; renderHost(); },
    setTab: (tab) => { state.activeTab = tab; renderHost(tab === 'chat' ? 'sc-ast-input' : 'sc-skills-search'); },
    setSkillSearch: (val) => { state.skillSearch = val; renderHost('sc-skills-search'); },
    setModuleFilter: (mod) => { state.moduleFilter = mod; renderHost(); },
    toggleSkill: (id) => { state.expandedSkillId = state.expandedSkillId === id ? '' : id; renderHost(); },
    sendPrompt,
    runSkillDirect,
    navigateTo,
    _onComposerInput,
    _onComposerKeydown,
    _setSlashIndex,
    _pickSlashSkill
  };
})();
