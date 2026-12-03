/**
 * REPORTS LANDING PAGE
 * Covers all 10 Report Categories with Date Range, Member Filter, Status Filter,
 * Generate Report, CSV Export, and Chart + Table visualizations.
 */
window.SCReports = (function () {
  const CATEGORIES = [
    { id: 'Membership Reports', icon: 'card_membership', desc: 'Active, expiring, suspended & cancelled subscriptions' },
    { id: 'Attendance Reports', icon: 'schedule', desc: 'Daily check-ins, late arrivals & monthly presence' },
    { id: 'Activity Participation Reports', icon: 'event_note', desc: 'Session turnout across yoga, music & recreation' },
    { id: 'Care Task Reports', icon: 'volunteer_activism', desc: 'Completed vs pending & missed caregiver tasks' },
    { id: 'Health Observation Reports', icon: 'monitor_heart', desc: 'BP, blood sugar, pulse, temperature & weight logs' },
    { id: 'Diet Reports', icon: 'restaurant', desc: 'Meal consumption & dietary compliance summary' },
    { id: 'Room Occupancy Reports', icon: 'bed', desc: 'Day-care resting beds & residential occupancy' },
    { id: 'Visitor Reports', icon: 'badge', desc: 'Visitor check-ins, duration & member-wise history' },
    { id: 'Incident Reports', icon: 'report_problem', desc: 'Safety incidents, severity & resolution turnaround' },
    { id: 'Revenue Reports', icon: 'payments', desc: 'Membership fees, service charges, collections & dues' },
    { id: 'Expense Reports', icon: 'receipt_long', desc: 'Operational expenditure, approvals & vendor spend' }
  ];

  const state = {
    category: 'Membership Reports',
    startDate: '2026-11-01',
    endDate: window.SCData?.TODAY || '2026-12-03',
    member: '',
    status: '',
    generatedAt: window.SCData?.formatDisplayTimestamp ? window.SCData.formatDisplayTimestamp(new Date()) : '2026-12-03 10:55'
  };

  function getReportDataset() {
    const D = window.SCData;
    const cat = state.category;

    if (cat === 'Membership Reports') {
      const rows = D.memberships.filter((m) => (!state.member || m.contactId === state.member) && (!state.status || m.membershipStatus === state.status));
      return {
        columns: [
          { label: 'Membership ID', key: 'membershipId' },
          { label: 'Member', key: 'memberName' },
          { label: 'Contact ID', key: 'contactId' },
          { label: 'Plan', key: 'planName' },
          { label: 'End Date', key: 'endDate' },
          { label: 'Net Amount', render: (r) => D.formatCurrency(r.netAmount) },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.membershipStatus) }
        ],
        rows,
        summaryBars: [
          { label: 'Active', val: D.memberships.filter((m) => m.membershipStatus === 'Active').length, color: 'bg-emerald-500' },
          { label: 'Expired', val: D.memberships.filter((m) => m.membershipStatus === 'Expired').length, color: 'bg-red-500' },
          { label: 'Suspended', val: D.memberships.filter((m) => m.membershipStatus === 'Suspended').length, color: 'bg-amber-500' },
          { label: 'Cancelled', val: D.memberships.filter((m) => m.membershipStatus === 'Cancelled').length, color: 'bg-gray-400' }
        ],
        csvRows: rows.map((r) => [r.membershipId, r.memberName, r.contactId, r.planName, r.startDate, r.endDate, r.netAmount, r.membershipStatus])
      };
    }

    if (cat === 'Attendance Reports') {
      const rows = D.attendance.filter((a) => (!state.member || a.contactId === state.member) && (!state.status || a.status === state.status));
      return {
        columns: [
          { label: 'Date', key: 'date' },
          { label: 'Member', key: 'memberName' },
          { label: 'Contact ID', key: 'contactId' },
          { label: 'Check-in', key: 'checkIn' },
          { label: 'Check-out', key: 'checkOut' },
          { label: 'Duration', key: 'duration' },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Present', val: D.attendance.filter((a) => a.status === 'Present').length, color: 'bg-emerald-500' },
          { label: 'Checked Out', val: D.attendance.filter((a) => a.status === 'Checked Out').length, color: 'bg-light-primary' },
          { label: 'Late', val: D.attendance.filter((a) => a.status === 'Late').length, color: 'bg-amber-500' },
          { label: 'Absent', val: D.attendance.filter((a) => a.status === 'Absent').length, color: 'bg-red-500' }
        ],
        csvRows: rows.map((r) => [r.date, r.memberName, r.contactId, r.checkIn, r.checkOut, r.duration, r.status])
      };
    }

    if (cat === 'Activity Participation Reports') {
      const rows = D.activities;
      return {
        columns: [
          { label: 'Activity', key: 'name' },
          { label: 'Category', key: 'category' },
          { label: 'Date', key: 'date' },
          { label: 'Instructor', key: 'instructor' },
          { label: 'Attended', render: (r) => `${r.attendedContactIds.length} / ${r.assignedContactIds.length}` },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: rows.slice(0, 4).map((a) => ({ label: a.category, val: a.attendedContactIds.length || a.assignedContactIds.length, color: 'bg-light-primary' })),
        csvRows: rows.map((r) => [r.id, r.name, r.category, r.date, r.instructor, r.attendedContactIds.length, r.status])
      };
    }

    if (cat === 'Care Task Reports') {
      const rows = D.careTasks.filter((t) => (!state.member || t.contactId === state.member) && (!state.status || t.status === state.status));
      return {
        columns: [
          { label: 'Task', key: 'taskName' },
          { label: 'Member', key: 'memberName' },
          { label: 'Caregiver', key: 'caregiver' },
          { label: 'Date', key: 'scheduledDate' },
          { label: 'Priority', render: (r) => window.SCUI.statusBadge(r.priority) },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Completed', val: D.careTasks.filter((t) => t.status === 'Completed').length, color: 'bg-emerald-500' },
          { label: 'Pending', val: D.careTasks.filter((t) => t.status === 'Pending').length, color: 'bg-amber-500' },
          { label: 'In Progress', val: D.careTasks.filter((t) => t.status === 'In Progress').length, color: 'bg-sky-500' },
          { label: 'Missed', val: D.careTasks.filter((t) => t.status === 'Missed').length, color: 'bg-red-500' }
        ],
        csvRows: rows.map((r) => [r.id, r.taskName, r.memberName, r.caregiver, r.scheduledDate, r.priority, r.status])
      };
    }

    if (cat === 'Health Observation Reports') {
      const rows = D.healthObservations.filter((o) => !state.member || o.contactId === state.member);
      return {
        columns: [
          { label: 'Member', key: 'memberName' },
          { label: 'Observation', key: 'type' },
          { label: 'Reading', render: (r) => `${r.value} ${r.unit}` },
          { label: 'Recorded Date', key: 'recordedDate' },
          { label: 'Recorded By', key: 'recordedBy' }
        ],
        rows,
        summaryBars: [
          { label: 'Blood Sugar', val: D.healthObservations.filter((o) => o.type === 'Blood Sugar').length, color: 'bg-light-primary' },
          { label: 'Blood Pressure', val: D.healthObservations.filter((o) => o.type === 'Blood Pressure').length, color: 'bg-sky-500' },
          { label: 'Pulse / Temp / Wt', val: D.healthObservations.filter((o) => !['Blood Sugar', 'Blood Pressure'].includes(o.type)).length, color: 'bg-emerald-500' }
        ],
        csvRows: rows.map((r) => [r.id, r.memberName, r.type, r.value, r.unit, r.recordedDate, r.recordedBy])
      };
    }

    if (cat === 'Diet Reports') {
      const rows = D.mealTracking.filter((m) => !state.member || m.contactId === state.member);
      return {
        columns: [
          { label: 'Member', key: 'memberName' },
          { label: 'Diet Plan', key: 'dietPlan' },
          { label: 'Meal', key: 'category' },
          { label: 'Menu Item', key: 'menuItem' },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Consumed Full', val: D.mealTracking.filter((m) => m.status === 'Consumed (Full)').length, color: 'bg-emerald-500' },
          { label: 'Partial', val: D.mealTracking.filter((m) => m.status === 'Consumed (Partial)').length, color: 'bg-amber-500' },
          { label: 'Scheduled', val: D.mealTracking.filter((m) => m.status === 'Scheduled').length, color: 'bg-gray-400' }
        ],
        csvRows: rows.map((r) => [r.id, r.memberName, r.dietPlan, r.category, r.menuItem, r.status])
      };
    }

    if (cat === 'Room Occupancy Reports') {
      const rows = D.rooms.flatMap((r) => r.beds.map((b) => ({ roomNo: r.roomNo, usageType: r.usageType, roomType: r.roomType, ...b })));
      return {
        columns: [
          { label: 'Room', key: 'roomNo' },
          { label: 'Bed', key: 'bedNo' },
          { label: 'Zone', key: 'usageType' },
          { label: 'Occupant', render: (r) => r.occupantName || '—' },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Occupied', val: rows.filter((b) => b.status === 'Occupied').length, color: 'bg-light-primary' },
          { label: 'Available', val: rows.filter((b) => b.status === 'Available').length, color: 'bg-emerald-500' },
          { label: 'Reserved', val: rows.filter((b) => b.status === 'Reserved').length, color: 'bg-amber-500' },
          { label: 'Maintenance', val: rows.filter((b) => b.status === 'Under Maintenance').length, color: 'bg-red-500' }
        ],
        csvRows: rows.map((r) => [r.roomNo, r.bedNo, r.usageType, r.occupantName, r.status])
      };
    }

    if (cat === 'Visitor Reports') {
      const rows = D.visitors.filter((v) => !state.member || v.contactId === state.member);
      return {
        columns: [
          { label: 'Visitor', key: 'visitorName' },
          { label: 'Member', key: 'memberName' },
          { label: 'Relationship', key: 'relationship' },
          { label: 'Date & Entry', render: (r) => `${r.entryDate} ${r.entryTime}` },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Currently Visiting', val: D.visitors.filter((v) => v.status === 'Currently Visiting').length, color: 'bg-sky-500' },
          { label: 'Checked Out', val: D.visitors.filter((v) => v.status === 'Checked Out').length, color: 'bg-emerald-500' }
        ],
        csvRows: rows.map((r) => [r.id, r.visitorName, r.memberName, r.relationship, r.entryDate, r.entryTime, r.status])
      };
    }

    if (cat === 'Incident Reports') {
      const rows = D.incidents.filter((i) => (!state.member || i.contactId === state.member) && (!state.status || i.status === state.status));
      return {
        columns: [
          { label: 'Incident ID', key: 'id' },
          { label: 'Member', key: 'memberName' },
          { label: 'Type', key: 'incidentType' },
          { label: 'Severity', render: (r) => window.SCUI.statusBadge(r.severity) },
          { label: 'Date', key: 'date' },
          { label: 'Status', render: (r) => window.SCUI.statusBadge(r.status) }
        ],
        rows,
        summaryBars: [
          { label: 'Resolved', val: D.incidents.filter((i) => i.status === 'Resolved').length, color: 'bg-emerald-500' },
          { label: 'Follow-up Required', val: D.incidents.filter((i) => i.status === 'Follow-up Required').length, color: 'bg-amber-500' },
          { label: 'Under Investigation', val: D.incidents.filter((i) => i.status === 'Under Investigation').length, color: 'bg-sky-500' }
        ],
        csvRows: rows.map((r) => [r.id, r.memberName, r.incidentType, r.severity, r.date, r.status])
      };
    }

    if (cat === 'Expense Reports') {
      const rows = (D.expenses || []).filter((e) => !state.status || e.approvalStatus === state.status);
      return {
        columns: [
          { label: 'Expense ID', key: 'expenseId' },
          { label: 'Date', key: 'date' },
          { label: 'Expense Name', key: 'expenseName' },
          { label: 'Category', key: 'category' },
          { label: 'Vendor / Contact', key: 'vendorName' },
          { label: 'Amount', render: (r) => D.formatCurrency(r.amount) },
          { label: 'Approval Status', render: (r) => window.SCUI.statusBadge(r.approvalStatus) }
        ],
        rows,
        summaryBars: [
          { label: 'Approved', val: (D.expenses || []).filter((e) => e.approvalStatus === 'Approved').length, color: 'bg-emerald-500' },
          { label: 'Pending Approval', val: (D.expenses || []).filter((e) => e.approvalStatus === 'Pending Approval').length, color: 'bg-amber-500' },
          { label: 'Rejected', val: (D.expenses || []).filter((e) => e.approvalStatus === 'Rejected').length, color: 'bg-red-500' }
        ],
        csvRows: rows.map((r) => [r.expenseId, r.date, r.expenseName, r.category, r.vendorName, r.amount, r.approvalStatus])
      };
    }

    // Revenue Reports
    const rows = D.invoices.filter((i) => (!state.member || i.contactId === state.member) && (!state.status || i.paymentStatus === state.status));
    return {
      columns: [
        { label: 'Invoice #', key: 'invoiceNo' },
        { label: 'Member', key: 'memberName' },
        { label: 'Category', key: 'category' },
        { label: 'Amount', render: (r) => D.formatCurrency(r.amount) },
        { label: 'Paid', render: (r) => D.formatCurrency(r.paidAmount) },
        { label: 'Outstanding', render: (r) => D.formatCurrency(r.outstandingAmount) },
        { label: 'Status', render: (r) => window.SCUI.statusBadge(r.paymentStatus) }
      ],
      rows,
      summaryBars: [
        { label: 'Paid Invoices', val: D.invoices.filter((i) => i.paymentStatus === 'Paid').length, color: 'bg-emerald-500' },
        { label: 'Partial', val: D.invoices.filter((i) => i.paymentStatus === 'Partial').length, color: 'bg-amber-500' },
        { label: 'Pending / Overdue', val: D.invoices.filter((i) => ['Pending', 'Overdue'].includes(i.paymentStatus)).length, color: 'bg-red-500' }
      ],
      csvRows: rows.map((r) => [r.invoiceNo, r.memberName, r.category, r.amount, r.paidAmount, r.outstandingAmount, r.paymentStatus])
    };
  }

  function render() {
    const D = window.SCData;
    const UI = window.SCUI;
    const ds = getReportDataset();
    const maxBar = Math.max(1, ...ds.summaryBars.map((b) => b.val));

    return `
      ${UI.pageHeader({
        title: 'Senior Care Reports',
        description: 'Generate operational, clinical, occupancy and revenue analytics across all Senior Care modules.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Reports' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Print Report', icon: 'print', onclick: 'window.print()' })}
          ${UI.btnSecondary({ label: 'Download PDF', icon: 'picture_as_pdf', onclick: 'window.SCReports.exportPdf()' })}
          ${UI.btnPrimary({ label: 'Export CSV', icon: 'download', onclick: 'window.SCReports.exportCsv()' })}
        `
      })}

      <!-- 10 Report Category Cards -->
      <section aria-label="Report Categories" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm no-print">
        ${CATEGORIES.map((c) => {
          const active = state.category === c.id;
          return `
            <button type="button" onclick="window.SCReports.setCategory('${UI.esc(c.id)}')"
              class="text-left rounded-md border p-3 transition-colors flex flex-col gap-1 ${active ? 'bg-light-primary-container border-light-primary text-light-primary' : 'bg-light-surface-container-lowest border-light-outline-variant hover:bg-light-surface-container-low'}">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px]">${UI.esc(c.icon)}</span>
                <span class="font-label text-label-sm font-semibold truncate">${UI.esc(c.id.replace(' Reports', ''))}</span>
              </div>
              <span class="font-body text-[11px] text-light-on-surface-variant line-clamp-2">${UI.esc(c.desc)}</span>
            </button>
          `;
        }).join('')}
      </section>

      <!-- Report Filter Controls -->
      <section class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-wrap items-end gap-gutter-md no-print">
        <div class="min-w-[180px] flex-1">
          ${UI.selectInput({ id: 'rep-name', label: 'Report Name', value: state.category, options: CATEGORIES.map((c) => c.id), onchange: "window.SCReports.setCategory(this.value)" })}
        </div>
        <div>${UI.datePicker({ id: 'rep-start', label: 'From Date', value: state.startDate })}</div>
        <div>${UI.datePicker({ id: 'rep-end', label: 'To Date', value: state.endDate })}</div>
        <div class="min-w-[170px]">
          ${UI.selectInput({ id: 'rep-member', label: 'Member Filter', value: state.member, options: [{ value: '', label: 'All Members' }, ...D.members.map((m) => ({ value: m.contactId, label: m.name }))] })}
        </div>
        <div class="min-w-[140px]">
          ${UI.selectInput({ id: 'rep-status', label: 'Status Filter', value: state.status, options: [{ value: '', label: 'All Statuses' }, 'Active', 'Present', 'Completed', 'Paid', 'Pending', 'Expired', 'Resolved'] })}
        </div>
        <div>
          ${UI.btnPrimary({ label: 'Generate Report', icon: 'analytics', onclick: 'window.SCReports.generate()' })}
        </div>
      </section>

      <!-- Report Output: Visualization + Table -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 class="font-headline text-headline-sm text-light-on-surface">${UI.esc(state.category)}</h2>
            <p class="font-body text-label-sm text-light-on-surface-variant">Generated: ${UI.esc(state.generatedAt)} · ${ds.rows.length} rows</p>
          </div>
          <div class="flex flex-col gap-3 pt-1">
            ${ds.summaryBars.map((b) => `
              <div class="flex flex-col gap-1">
                <div class="flex justify-between text-body-sm">
                  <span class="text-light-on-surface">${UI.esc(b.label)}</span>
                  <strong class="tabular-nums">${b.val}</strong>
                </div>
                <div class="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                  <div class="h-full rounded-full ${b.color}" style="width: ${Math.round((b.val / maxBar) * 100)}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="lg:col-span-2">
          ${UI.dataTable({ columns: ds.columns, rows: ds.rows })}
        </div>
      </div>
    `;
  }

  function setCategory(cat) {
    state.category = cat;
    state.status = '';
    window.SCApp.refresh();
  }

  function generate() {
    state.startDate = document.getElementById('rep-start')?.value || state.startDate;
    state.endDate = document.getElementById('rep-end')?.value || state.endDate;
    state.member = document.getElementById('rep-member')?.value || '';
    state.status = document.getElementById('rep-status')?.value || '';
    state.generatedAt = window.SCData?.formatDisplayTimestamp
      ? window.SCData.formatDisplayTimestamp(new Date())
      : new Date().toISOString().slice(0, 16).replace('T', ' ');
    window.SCUI.toast(`Generated ${state.category}`);
    window.SCApp.refresh();
  }

  function stripHtmlToText(html) {
    if (html === null || html === undefined) return '-';
    const tmp = document.createElement('div');
    tmp.innerHTML = String(html);
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim() || '-';
  }

  function sanitizePdfAscii(str) {
    return String(str ?? '-')
      .replace(/₹/g, 'Rs. ')
      .replace(/[—–]/g, '-')
      .replace(/[•·]/g, '|')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || '-';
  }

  function pdfEscape(str) {
    return sanitizePdfAscii(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function wrapPdfText(text, maxChars) {
    const clean = sanitizePdfAscii(text);
    const limit = Math.max(6, maxChars);
    if (clean.length <= limit) return [clean];
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    words.forEach((w) => {
      if (w.length > limit) {
        if (current) {
          lines.push(current);
          current = '';
        }
        for (let i = 0; i < w.length; i += limit) {
          lines.push(w.slice(i, i + limit));
        }
        return;
      }
      const next = current ? `${current} ${w}` : w;
      if (next.length <= limit) {
        current = next;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    });
    if (current) lines.push(current);
    return lines.length ? lines : ['-'];
  }

  /**
   * Builds a standards-compliant A4 Landscape PDF 1.4 binary Blob directly in client-side JS
   * (zero external library dependencies, works over file:// and http://).
   */
  function buildReportPdfBlob(ds) {
    const D = window.SCData;
    const pageWidth = 842;  // A4 Landscape width in pt
    const pageHeight = 595; // A4 Landscape height in pt
    const margin = 36;
    const contentWidth = pageWidth - margin * 2; // 770 pt
    const footerY = 26;
    const minRowY = 48;

    const cols = ds.columns || [];
    const colCount = Math.max(1, cols.length);
    const colWidths = cols.map((c) => {
      const lbl = String(c.label || '').toLowerCase();
      if (lbl.includes('id') || lbl.includes('#') || lbl === 'room' || lbl === 'bed') return 1.05;
      if (lbl.includes('date') || lbl.includes('status') || lbl.includes('severity') || lbl.includes('priority') || lbl.includes('check')) return 1.15;
      if (lbl.includes('amount') || lbl.includes('paid') || lbl.includes('outstanding') || lbl.includes('duration')) return 1.05;
      if (lbl.includes('member') || lbl.includes('expense') || lbl.includes('menu') || lbl.includes('plan') || lbl.includes('task') || lbl.includes('activity')) return 1.65;
      return 1.25;
    });
    const weightSum = colWidths.reduce((s, w) => s + w, 0) || 1;
    const widths = colWidths.map((w) => (w / weightSum) * contentWidth);

    const extractedRows = (ds.rows || []).map((row) =>
      cols.map((c) => (c.render ? stripHtmlToText(c.render(row)) : stripHtmlToText(row[c.key])))
    );

    const drawRectFill = (x, y, w, h, r, g, b) =>
      `q ${r} ${g} ${b} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f Q\n`;
    const drawLine = (x1, y1, x2, y2, lw, r, g, b) =>
      `q ${lw} w ${r} ${g} ${b} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q\n`;
    const drawText = (x, y, text, font = 'F1', size = 9, r = 0.07, g = 0.09, b = 0.15) =>
      `BT /${font} ${size} Tf ${r} ${g} ${b} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${pdfEscape(text)}) Tj ET\n`;

    const memberLabel = state.member
      ? (D.members.find((m) => m.contactId === state.member)?.name || state.member)
      : 'All Members';
    const activeUser = D.getActiveUser?.()?.fullName || 'Demo Owner';
    const summaryText = (ds.summaryBars || []).map((b) => `${b.label}: ${b.val}`).join('  |  ') || 'No summary metrics';

    const pageOps = [];
    let ops = '';
    let cursorY = pageHeight - margin;

    const drawHeaderBanner = (isFirstPage) => {
      // Brand top rule (#5B21B6)
      ops += drawRectFill(margin, pageHeight - 24, contentWidth, 4, 0.357, 0.129, 0.714);
      ops += drawText(margin, cursorY, 'THINKONIC PING - SENIOR CARE MANAGEMENT', 'F2', 9, 0.357, 0.129, 0.714);
      ops += drawText(pageWidth - margin - 135, cursorY, `Generated: ${state.generatedAt}`, 'F1', 8, 0.42, 0.45, 0.5);
      cursorY -= 20;
      ops += drawText(margin, cursorY, state.category, 'F2', isFirstPage ? 16 : 12, 0.07, 0.09, 0.15);
      cursorY -= isFirstPage ? 18 : 14;

      if (isFirstPage) {
        // Metadata box
        const boxH = 38;
        ops += drawRectFill(margin, cursorY - boxH, contentWidth, boxH, 0.97, 0.98, 0.99);
        ops += drawLine(margin, cursorY, margin + contentWidth, cursorY, 0.6, 0.88, 0.9, 0.93);
        ops += drawLine(margin, cursorY - boxH, margin + contentWidth, cursorY - boxH, 0.6, 0.88, 0.9, 0.93);
        ops += drawText(margin + 10, cursorY - 14, `Period: ${state.startDate} to ${state.endDate}   |   Member: ${memberLabel}   |   Status: ${state.status || 'All Statuses'}   |   Rows: ${extractedRows.length}   |   Prepared By: ${activeUser}`, 'F1', 8.5, 0.22, 0.25, 0.32);
        ops += drawText(margin + 10, cursorY - 29, `Summary: ${summaryText}`, 'F2', 8.5, 0.07, 0.09, 0.15);
        cursorY -= boxH + 14;
      }
    };

    const drawTableHeader = () => {
      const hdrH = 22;
      ops += drawRectFill(margin, cursorY - hdrH, contentWidth, hdrH, 0.93, 0.94, 0.96);
      ops += drawLine(margin, cursorY, margin + contentWidth, cursorY, 0.8, 0.78, 0.81, 0.85);
      ops += drawLine(margin, cursorY - hdrH, margin + contentWidth, cursorY - hdrH, 0.8, 0.78, 0.81, 0.85);
      let x = margin;
      cols.forEach((c, idx) => {
        const w = widths[idx];
        const maxC = Math.floor((w - 10) / 4.8);
        const label = sanitizePdfAscii(String(c.label || '').toUpperCase()).slice(0, Math.max(4, maxC));
        ops += drawText(x + 6, cursorY - 14, label, 'F2', 7.5, 0.25, 0.28, 0.34);
        x += w;
      });
      cursorY -= hdrH;
    };

    drawHeaderBanner(true);
    drawTableHeader();

    if (!extractedRows.length) {
      ops += drawText(margin + 10, cursorY - 22, 'No matching records found for the selected filters.', 'F1', 9.5, 0.42, 0.45, 0.5);
    } else {
      extractedRows.forEach((cells, rowIdx) => {
        const wrappedCells = cells.map((val, cIdx) => {
          const maxChars = Math.floor((widths[cIdx] - 12) / 4.5);
          return wrapPdfText(val, maxChars).slice(0, 3);
        });
        const maxLines = Math.max(1, ...wrappedCells.map((arr) => arr.length));
        const rowH = maxLines * 11 + 9;

        if (cursorY - rowH < minRowY) {
          pageOps.push(ops);
          ops = '';
          cursorY = pageHeight - margin;
          drawHeaderBanner(false);
          drawTableHeader();
        }

        if (rowIdx % 2 === 1) {
          ops += drawRectFill(margin, cursorY - rowH, contentWidth, rowH, 0.985, 0.988, 0.994);
        }
        ops += drawLine(margin, cursorY - rowH, margin + contentWidth, cursorY - rowH, 0.4, 0.89, 0.91, 0.93);

        let x = margin;
        wrappedCells.forEach((lines, cIdx) => {
          lines.forEach((ln, lineIdx) => {
            ops += drawText(x + 6, cursorY - 13 - lineIdx * 11, ln, cIdx === 0 ? 'F2' : 'F1', 8.2, 0.1, 0.12, 0.16);
          });
          x += widths[cIdx];
        });
        cursorY -= rowH;
      });
    }

    pageOps.push(ops);

    // Stamp footers with accurate Page X of Y
    const totalPages = pageOps.length;
    const finalizedStreams = pageOps.map((body, idx) => {
      let s = body;
      s += drawLine(margin, footerY + 12, margin + contentWidth, footerY + 12, 0.5, 0.85, 0.87, 0.9);
      s += drawText(margin, footerY, `Thinkonic Ping Senior Care | ${state.category}`, 'F1', 7.5, 0.45, 0.48, 0.53);
      s += drawText(pageWidth - margin - 65, footerY, `Page ${idx + 1} of ${totalPages}`, 'F1', 7.5, 0.45, 0.48, 0.53);
      return s;
    });

    // Assemble PDF 1.4 object table with byte-exact xref
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    const addObj = (id, body) => {
      offsets[id] = pdf.length;
      pdf += `${id} 0 obj\n${body}\nendobj\n`;
    };

    addObj(1, '<< /Type /Catalog /Pages 4 0 R >>');
    addObj(2, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const kidRefs = [];
    finalizedStreams.forEach((streamStr, idx) => {
      const streamId = 5 + idx * 2;
      const pageId = 6 + idx * 2;
      addObj(streamId, `<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`);
      addObj(pageId, `<< /Type /Page /Parent 4 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 2 0 R /F2 3 0 R >> >> /Contents ${streamId} 0 R >>`);
      kidRefs.push(`${pageId} 0 R`);
    });

    addObj(4, `<< /Type /Pages /Kids [ ${kidRefs.join(' ')} ] /Count ${kidRefs.length} >>`);

    const maxId = 4 + finalizedStreams.length * 2;
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= maxId; id++) {
      pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return { blob: new Blob([bytes], { type: 'application/pdf' }), pageCount: totalPages };
  }

  function exportPdf() {
    const ds = getReportDataset();
    const { blob, pageCount } = buildReportPdfBlob(ds);
    const dateTag = window.SCData?.TODAY || 'report';
    const fileName = `${state.category.toLowerCase().replace(/\s+/g, '_')}_${dateTag}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.SCUI.toast(`Downloaded ${fileName} (${pageCount} page${pageCount === 1 ? '' : 's'})`);
  }

  function exportCsv() {
    const ds = getReportDataset();
    const headers = ds.columns.map((c) => `"${c.label}"`).join(',');
    const lines = ds.csvRows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [headers, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.category.toLowerCase().replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    window.SCUI.toast(`Exported ${state.category} CSV`);
  }

  return { render, setCategory, generate, exportPdf, exportCsv };
})();
