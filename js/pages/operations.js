/**
 * OPERATIONS SECTION — Modules 9–14:
 * 9.  Activities & Timetable (Daily/Weekly/Monthly, Recurring, Attendance)
 * 10. Care Management (Tasks, Caregiver-wise, Member-wise, Completion workflow)
 * 11. Diet & Nutrition (Diet Plans, Weekly Menu, Meal Consumption Tracking)
 * 12. Room & Bed Management (Adapts IPD: Day-care resting beds + Residential accommodation)
 * 13. Visitor Management (Check-in/Check-out, Current Visitors, History)
 * 14. Incident Management (Registration, Follow-up Drawer, Resolution)
 */
window.SCOperations = (function () {
  const state = {
    actMainTab: 'Regular Activities', // 'Regular Activities' | 'Paid Specialized Services'
    actView: 'daily',
    actDate: window.SCData.TODAY,
    actCat: '',
    actInstructor: '',
    actLocation: '',
    actStatus: '',
    actSearch: '',
    careTab: 'Daily Tasks',
    careCaregiver: '',
    careCategory: '',
    careMember: '',
    careDate: '',
    careSearch: '',
    dietTab: 'Meal Tracking',
    roomTab: 'Visual Map',
    roomFilter: '',
    visSearch: '',
    visDate: '',
    visTab: 'All',
    incSearch: '',
    incStatus: ''
  };

  /* =========================================================
   * MODULE 9: ACTIVITIES & TIMETABLE
   * ========================================================= */
  const ACT_CATEGORIES = ['Yoga', 'Meditation', 'Walking', 'Indoor Games', 'Music and Singing', 'Reading', 'Art and Craft', 'Group Discussions', 'Exercise', 'Recreation'];
  const ACT_STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Cancelled', 'Rescheduled'];
  const ACT_RECURRENCES = ['One-time', 'Daily', 'Daily (Mon-Sat)', 'Daily (Mon-Fri)', 'Mon, Wed, Fri', 'Tue, Thu, Sat', 'Thu, Sat', 'Weekly (Fri)'];

  function _parseDateLocal(dateStr) {
    const [y, m, d] = (dateStr || window.SCData.TODAY).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function _fmtDateLocal(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function _shiftDate(dateStr, days) {
    const dt = _parseDateLocal(dateStr);
    dt.setDate(dt.getDate() + days);
    return _fmtDateLocal(dt);
  }

  function _shiftMonth(dateStr, delta) {
    const dt = _parseDateLocal(dateStr);
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + delta);
    return _fmtDateLocal(dt);
  }

  function _formatLongDate(dateStr) {
    const dt = _parseDateLocal(dateStr);
    return dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function _getWeekDays(dateStr) {
    const dt = _parseDateLocal(dateStr);
    const dow = dt.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(dt);
    monday.setDate(dt.getDate() + mondayOffset);
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return Array.from({ length: 7 }, (_, i) => {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      return {
        date: _fmtDateLocal(cur),
        dayName: names[i],
        shortDay: names[i].slice(0, 3),
        label: cur.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      };
    });
  }

  function _matchesRecurrencePattern(recurring, dateStr, anchorDate) {
    const dow = _parseDateLocal(dateStr).getDay(); // 0=Sun, 1=Mon..6=Sat
    if (!recurring || recurring === 'One-time') return dateStr === anchorDate;
    if (recurring === 'Daily') return true;
    if (recurring === 'Daily (Mon-Sat)') return dow >= 1 && dow <= 6;
    if (recurring === 'Daily (Mon-Fri)') return dow >= 1 && dow <= 5;
    if (recurring === 'Mon, Wed, Fri') return dow === 1 || dow === 3 || dow === 5;
    if (recurring === 'Tue, Thu, Sat') return dow === 2 || dow === 4 || dow === 6;
    if (recurring === 'Thu, Sat') return dow === 4 || dow === 6;
    if (recurring === 'Weekly (Fri)') return dow === 5;
    return dateStr === anchorDate;
  }

  function _occursOnDate(act, dateStr) {
    if (act.date === dateStr) return true;
    if (!act.recurring || act.recurring === 'One-time') return false;
    return _matchesRecurrencePattern(act.recurring, dateStr, act.date);
  }

  function _getSessionAttendance(act, dateStr) {
    if (act.sessionAttendance && Array.isArray(act.sessionAttendance[dateStr])) {
      return act.sessionAttendance[dateStr];
    }
    if (dateStr === act.date && Array.isArray(act.attendedContactIds)) {
      return act.attendedContactIds;
    }
    return [];
  }

  function _getSessionStatus(act, dateStr) {
    if (dateStr === act.date) return act.status || 'Scheduled';
    if (act.status === 'Cancelled' && dateStr === act.date) return 'Cancelled';
    const att = _getSessionAttendance(act, dateStr);
    if (att.length > 0 && dateStr < window.SCData.TODAY) return 'Completed';
    if (dateStr < window.SCData.TODAY && act.status === 'Completed') return 'Completed';
    return 'Scheduled';
  }

  function _getInstructorContacts() {
    const D = window.SCData;
    const allowed = ['Employee', 'Caregiver', 'Doctor / Medical Professional'];
    return D.contacts.filter((c) => (c.status || 'Active') === 'Active' && (c.categories || []).some((cat) => allowed.includes(cat)));
  }

  function _filterActivitiesBase(list) {
    const q = state.actSearch.trim().toLowerCase();
    return list.filter((a) => {
      const matchQ = !q || `${a.name} ${a.instructor} ${a.location} ${a.category} ${a.recurring}`.toLowerCase().includes(q);
      const matchCat = !state.actCat || a.category === state.actCat;
      const matchInst = !state.actInstructor || a.instructor === state.actInstructor;
      const matchLoc = !state.actLocation || a.location === state.actLocation;
      const matchStatus = !state.actStatus || a.status === state.actStatus;
      return matchQ && matchCat && matchInst && matchLoc && matchStatus;
    });
  }

  function renderActivities() {
    const D = window.SCData;
    const UI = window.SCUI;
    const activeDate = state.actDate || D.TODAY;

    const instructors = Array.from(new Set([..._getInstructorContacts().map((c) => c.name), ...D.activities.map((a) => a.instructor)])).filter(Boolean);
    const locations = Array.from(new Set(D.activities.map((a) => a.location))).filter(Boolean);
    const baseFiltered = _filterActivitiesBase(D.activities);

    const weekDays = _getWeekDays(activeDate);
    const dailyRows = baseFiltered
      .filter((a) => _occursOnDate(a, activeDate))
      .map((a) => ({
        ...a,
        sessionDate: activeDate,
        sessionStatus: _getSessionStatus(a, activeDate),
        sessionAttended: _getSessionAttendance(a, activeDate)
      }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const weeklyRows = baseFiltered
      .filter((a) => weekDays.some((wd) => _occursOnDate(a, wd.date)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const viewSwitch = `
      <div class="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
        ${['daily', 'weekly', 'monthly'].map((v) => `
          <button type="button" onclick="window.SCOperations.setActView('${v}')"
            class="px-2.5 py-1 rounded text-label-sm capitalize ${state.actView === v ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface'}">${v}</button>
        `).join('')}
      </div>
    `;

    const activeDt = _parseDateLocal(activeDate);
    const navLabel = state.actView === 'daily'
      ? _formatLongDate(activeDate)
      : state.actView === 'weekly'
        ? `Week of ${weekDays[0].label} – ${weekDays[6].label}`
        : activeDt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    const dateNavigator = `
      <div class="flex flex-wrap items-center justify-between gap-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-sm">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="window.SCOperations.stepActDate(-1)" title="Previous"
            class="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[18px]">chevron_left</span>
          </button>
          <button type="button" onclick="window.SCOperations.goActToday()"
            class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm font-medium hover:bg-light-surface-container-low ${activeDate === D.TODAY ? 'bg-light-primary-container text-light-primary border-light-primary/30' : ''}">
            Today
          </button>
          <button type="button" onclick="window.SCOperations.stepActDate(1)" title="Next"
            class="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
          <div class="font-headline text-title-md text-light-on-surface ml-1">${UI.esc(navLabel)}</div>
        </div>
        <div class="flex items-center gap-2">
          <label for="act-date-picker" class="font-label text-label-sm text-light-on-surface-variant">Jump to date:</label>
          <input id="act-date-picker" type="date" value="${UI.esc(activeDate)}"
            class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 text-body-sm text-light-on-surface" />
        </div>
      </div>
    `;

    const kpiSource = state.actView === 'daily' ? dailyRows : baseFiltered;
    const totalRegistered = kpiSource.reduce((sum, a) => sum + (a.assignedContactIds || []).length, 0);
    const totalAttended = kpiSource.reduce((sum, a) => sum + _getSessionAttendance(a, a.sessionDate || activeDate).length, 0);
    const completedCount = kpiSource.filter((a) => (a.sessionStatus || a.status) === 'Completed').length;
    const activeCount = kpiSource.filter((a) => ['Scheduled', 'In Progress', 'Rescheduled'].includes(a.sessionStatus || a.status)).length;

    const kpisHtml = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: state.actView === 'daily' ? 'Sessions on Date' : 'Scheduled Activities', value: kpiSource.length, icon: 'event_note', subtitle: `${activeCount} upcoming / active`, tone: 'primary' })}
        ${UI.kpiCard({ title: 'Completed Sessions', value: completedCount, icon: 'task_alt', subtitle: `${kpiSource.filter((a) => (a.sessionStatus || a.status) === 'Cancelled').length} cancelled`, tone: 'success' })}
        ${UI.kpiCard({ title: 'Registered Slots', value: totalRegistered, icon: 'group_add', subtitle: `Across ${kpiSource.length} session(s)`, tone: 'info' })}
        ${UI.kpiCard({ title: 'Actual Attendance', value: totalAttended, icon: 'how_to_reg', subtitle: totalRegistered ? `${Math.round((totalAttended / totalRegistered) * 100)}% turnout` : 'No participants yet', tone: 'warning' })}
      </div>
    `;

    const columns = [
      {
        label: 'Activity',
        render: (r) => `
          <div>
            <button type="button" onclick="window.SCOperations.openActivityDetailsDrawer('${UI.esc(r.id)}', '${UI.esc(r.sessionDate || r.date)}')"
              class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.name)}</button>
            <div class="text-label-sm text-light-on-surface-variant flex flex-wrap items-center gap-1.5">
              <span>${UI.esc(r.category)}</span>
              <span>·</span>
              <span>${UI.esc(r.recurring)}</span>
              ${(r.rescheduleHistory || []).length ? `<span class="rounded bg-light-warning-container text-light-on-warning-container px-1.5 py-0 text-[10px]">Rescheduled ×${r.rescheduleHistory.length}</span>` : ''}
            </div>
          </div>
        `
      },
      {
        label: 'Date & Time',
        render: (r) => `<div class="tabular-nums font-medium">${UI.esc(r.sessionDate || r.date)}</div><div class="text-label-sm text-light-on-surface-variant tabular-nums">${UI.esc(r.startTime)}–${UI.esc(r.endTime)}</div>`
      },
      { label: 'Location', key: 'location' },
      {
        label: 'Instructor',
        render: (r) => {
          const cid = r.instructorContactId;
          return cid
            ? `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(cid)}')" class="text-light-primary hover:underline text-left">${UI.esc(r.instructor)}</button><div class="font-mono text-[10px] text-light-on-surface-variant">${UI.esc(cid)}</div>`
            : UI.esc(r.instructor);
        }
      },
      {
        label: 'Participation',
        render: (r) => {
          const dStr = r.sessionDate || r.date;
          const reg = (r.assignedContactIds || []).length;
          const att = _getSessionAttendance(r, dStr).length;
          const max = r.maxParticipants || 15;
          const pct = Math.min(100, Math.round((reg / max) * 100));
          return `
            <div class="text-body-sm tabular-nums">
              <span class="font-semibold text-light-on-surface">${att} attended</span>
              <span class="text-light-on-surface-variant"> · ${reg} reg / Max ${max}</span>
            </div>
            <div class="w-28 h-1.5 rounded-full bg-light-surface-container mt-1 overflow-hidden">
              <div class="h-full ${reg >= max ? 'bg-light-warning' : 'bg-light-primary'}" style="width:${pct}%"></div>
            </div>
          `;
        }
      },
      {
        label: 'Status',
        render: (r) => {
          const curStatus = r.sessionStatus || r.status;
          return `
            <div class="flex items-center gap-1.5">
              ${UI.statusBadge(curStatus)}
              <select aria-label="Change status for ${UI.esc(r.name)}" onchange="window.SCOperations.changeActivityStatus('${UI.esc(r.id)}', this.value)"
                class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-1.5 py-0.5 text-[11px] text-light-on-surface-variant">
                ${ACT_STATUSES.map((st) => `<option value="${UI.esc(st)}" ${r.status === st ? 'selected' : ''}>${UI.esc(st)}</option>`).join('')}
              </select>
            </div>
          `;
        }
      },
      {
        label: 'Actions',
        render: (r) => {
          const dStr = r.sessionDate || r.date;
          return `
            <div class="flex items-center gap-1.5 whitespace-nowrap">
              <button type="button" onclick="window.SCOperations.openActivityAttendanceDrawer('${UI.esc(r.id)}', '${UI.esc(dStr)}')"
                class="px-2 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm hover:opacity-90">Attendance</button>
              <button type="button" onclick="window.SCOperations.openRescheduleModal('${UI.esc(r.id)}')"
                class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Reschedule</button>
              <button type="button" onclick="window.SCOperations.openActivityDetailsDrawer('${UI.esc(r.id)}', '${UI.esc(dStr)}')" title="Activity Details & History"
                class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Details</button>
            </div>
          `;
        }
      }
    ];

    let viewBodyHtml = '';

    if (state.actView === 'daily') {
      const dailyTimetableHtml = `
        <section class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 class="font-headline text-headline-sm text-light-on-surface">Daily Timetable – ${UI.esc(_formatLongDate(activeDate))}</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant">Chronological schedule including recurring and date-specific sessions.</p>
            </div>
            <span class="font-label text-label-sm text-light-on-surface-variant">${dailyRows.length} session(s)</span>
          </div>
          ${dailyRows.length ? `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-light-outline-variant text-label-sm font-label uppercase text-light-on-surface-variant">
                    <th class="py-2 pr-4">Time</th>
                    <th class="py-2 pr-4">Activity</th>
                    <th class="py-2 pr-4">Instructor</th>
                    <th class="py-2 pr-4">Location</th>
                    <th class="py-2 pr-4">Status</th>
                    <th class="py-2 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-light-outline-variant/60 text-body-sm">
                  ${dailyRows.map((a) => `
                    <tr class="hover:bg-light-surface-container-low/60">
                      <td class="py-2.5 pr-4 tabular-nums font-medium whitespace-nowrap">${UI.esc(a.startTime)}–${UI.esc(a.endTime)}</td>
                      <td class="py-2.5 pr-4 font-medium text-light-on-surface">${UI.esc(a.name)}</td>
                      <td class="py-2.5 pr-4 text-light-on-surface-variant">${UI.esc(a.instructor)}</td>
                      <td class="py-2.5 pr-4 text-light-on-surface-variant">${UI.esc(a.location)}</td>
                      <td class="py-2.5 pr-4">${UI.statusBadge(a.sessionStatus)}</td>
                      <td class="py-2.5 text-right whitespace-nowrap">
                        <button type="button" onclick="window.SCOperations.openActivityAttendanceDrawer('${UI.esc(a.id)}', '${UI.esc(activeDate)}')"
                          class="text-light-primary font-label text-label-sm hover:underline">Mark Attendance (${a.sessionAttended.length}/${a.assignedContactIds.length})</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : UI.emptyState({ title: 'No activities scheduled for this day', message: 'Try switching dates, clearing filters, or clicking Schedule Activity.' })}
        </section>
      `;

      viewBodyHtml = `
        ${dailyTimetableHtml}
        <section class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <h3 class="font-headline text-title-md text-light-on-surface">Activities Listing</h3>
            <span class="font-label text-label-sm text-light-on-surface-variant">${dailyRows.length} activities</span>
          </div>
          ${UI.dataTable({ columns, rows: dailyRows })}
        </section>
      `;
    } else if (state.actView === 'weekly') {
      const weeklyMatrixRows = baseFiltered.slice().sort((a, b) => a.startTime.localeCompare(b.startTime));
      viewBodyHtml = `
        <section class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 class="font-headline text-headline-sm text-light-on-surface">Weekly Activity Schedule (${UI.esc(weekDays[0].label)} – ${UI.esc(weekDays[6].label)})</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant">Recurring weekly timetable across all seven days. Click any time slot to record attendance.</p>
            </div>
            <span class="font-label text-label-sm text-light-on-surface-variant">${weeklyMatrixRows.length} activities</span>
          </div>
          ${weeklyMatrixRows.length ? `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-light-outline-variant text-label-sm font-label text-light-on-surface-variant">
                    <th class="py-2 pr-3 min-w-[200px]">Activity</th>
                    ${weekDays.map((wd) => `
                      <th class="py-2 px-2 text-center min-w-[104px] ${wd.date === D.TODAY ? 'text-light-primary font-bold bg-light-primary-container/25 rounded-t' : ''}">
                        <button type="button" onclick="window.SCOperations.jumpActDate('${wd.date}', 'daily')" class="hover:underline">
                          <div>${wd.dayName}</div>
                          <div class="text-[10px] font-normal">${wd.label}</div>
                        </button>
                      </th>
                    `).join('')}
                  </tr>
                </thead>
                <tbody class="divide-y divide-light-outline-variant/60 text-body-sm">
                  ${weeklyMatrixRows.map((a) => `
                    <tr class="hover:bg-light-surface-container-low/50">
                      <td class="py-2.5 pr-3">
                        <button type="button" onclick="window.SCOperations.openActivityDetailsDrawer('${UI.esc(a.id)}', '${UI.esc(activeDate)}')"
                          class="font-medium text-light-primary hover:underline text-left">${UI.esc(a.name)}</button>
                        <div class="text-[11px] text-light-on-surface-variant">${UI.esc(a.instructor)} · ${UI.esc(a.location)}</div>
                      </td>
                      ${weekDays.map((wd) => {
                        const scheduled = a.recurring && a.recurring !== 'One-time'
                          ? _matchesRecurrencePattern(a.recurring, wd.date, a.date)
                          : a.date === wd.date;
                        if (!scheduled) {
                          return `<td class="py-2.5 px-2 text-center text-light-outline ${wd.date === D.TODAY ? 'bg-light-primary-container/10' : ''}">—</td>`;
                        }
                        const attCount = _getSessionAttendance(a, wd.date).length;
                        return `
                          <td class="py-2 px-1.5 text-center ${wd.date === D.TODAY ? 'bg-light-primary-container/10' : ''}">
                            <button type="button" onclick="window.SCOperations.openActivityAttendanceDrawer('${UI.esc(a.id)}', '${wd.date}')"
                              class="w-full rounded border border-light-primary/25 bg-light-primary-container/60 text-light-primary px-1.5 py-1 text-[11px] font-medium tabular-nums hover:bg-light-primary-container">
                              <div>${UI.esc(a.startTime)}–${UI.esc(a.endTime)}</div>
                              <div class="text-[10px] text-light-on-surface-variant">${attCount}/${(a.assignedContactIds || []).length} att</div>
                            </button>
                          </td>
                        `;
                      }).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : UI.emptyState({ title: 'No matching activities for this week' })}
        </section>

        <section class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <h3 class="font-headline text-title-md text-light-on-surface">Weekly Activities Listing</h3>
            <span class="font-label text-label-sm text-light-on-surface-variant">${weeklyRows.length} activities</span>
          </div>
          ${UI.dataTable({ columns, rows: weeklyRows })}
        </section>
      `;
    } else {
      const year = activeDt.getFullYear();
      const month = activeDt.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const firstDow = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
      const leadingBlanks = firstDow === 0 ? 6 : firstDow - 1;
      const monthName = activeDt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
      const monthlyListRows = baseFiltered.filter((a) =>
        a.date.startsWith(monthPrefix) || (a.recurring && a.recurring !== 'One-time')
      );

      viewBodyHtml = `
        <section class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 class="font-headline text-headline-sm">${UI.esc(monthName)} — Monthly Activity Calendar</h3>
            <span class="text-label-sm text-light-on-surface-variant">Click any activity to mark session attendance or click day to view Daily Timetable</span>
          </div>
          <div class="grid grid-cols-7 gap-2 text-center text-label-sm font-semibold text-light-on-surface-variant mb-2">
            <div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div><div>Sun</div>
          </div>
          <div class="grid grid-cols-7 gap-1.5">
            ${Array.from({ length: leadingBlanks }, () => `<div class="min-h-[92px] rounded bg-light-surface-container-low/25 border border-dashed border-light-outline-variant/40"></div>`).join('')}
            ${Array.from({ length: daysInMonth }, (_, idx) => {
              const day = idx + 1;
              const dateStr = `${monthPrefix}-${String(day).padStart(2, '0')}`;
              const dayActs = baseFiltered.filter((a) => _occursOnDate(a, dateStr)).sort((a, b) => a.startTime.localeCompare(b.startTime));
              const isToday = dateStr === D.TODAY;
              const isSelected = dateStr === activeDate;
              return `
                <div class="min-h-[96px] rounded border ${isToday ? 'border-light-primary bg-light-primary-container/20' : isSelected ? 'border-light-primary/60 bg-light-surface-container-low' : 'border-light-outline-variant bg-light-surface-container-low/30'} p-1.5 text-left flex flex-col gap-1">
                  <button type="button" onclick="window.SCOperations.jumpActDate('${dateStr}', 'daily')"
                    class="flex items-center justify-between font-label text-label-sm tabular-nums ${isToday ? 'text-light-primary font-bold' : 'text-light-on-surface-variant'} hover:text-light-primary">
                    <span>${day}</span>
                    ${dayActs.length ? `<span class="text-[10px] text-light-on-surface-variant">${dayActs.length}</span>` : ''}
                  </button>
                  <div class="flex flex-col gap-1 overflow-y-auto max-h-[76px]">
                    ${dayActs.slice(0, 3).map((a) => `
                      <button type="button" onclick="window.SCOperations.openActivityAttendanceDrawer('${UI.esc(a.id)}', '${dateStr}')"
                        title="${UI.esc(a.startTime)}–${UI.esc(a.endTime)} ${UI.esc(a.name)} (${UI.esc(a.location)})"
                        class="w-full text-left truncate rounded ${a.status === 'Cancelled' ? 'bg-light-error-container text-light-on-error-container line-through' : 'bg-light-primary-container text-light-primary'} px-1.5 py-0.5 text-[10px] hover:opacity-90">
                        ${UI.esc(a.startTime)} ${UI.esc(a.name)}
                      </button>
                    `).join('')}
                    ${dayActs.length > 3 ? `<button type="button" onclick="window.SCOperations.jumpActDate('${dateStr}', 'daily')" class="text-[10px] text-light-primary text-left px-1 hover:underline">+${dayActs.length - 3} more</button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <h3 class="font-headline text-title-md text-light-on-surface">Scheduled Activities in ${UI.esc(monthName)}</h3>
            <span class="font-label text-label-sm text-light-on-surface-variant">${monthlyListRows.length} activities</span>
          </div>
          ${UI.dataTable({ columns, rows: monthlyListRows })}
        </section>
      `;
    }

    const mainTabsHtml = `
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="window.SCOperations.setActMainTab('Regular Activities')"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-lg transition-colors ${state.actMainTab === 'Regular Activities' ? 'bg-light-primary-container text-light-primary font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">
            <span class="material-symbols-outlined text-[17px]">event_note</span>
            <span>1. Regular Activities</span>
            <span class="rounded-full px-1.5 py-0.5 text-[11px] bg-light-surface-container-lowest border border-light-outline-variant tabular-nums">${D.activities.length}</span>
          </button>
          <button type="button" onclick="window.SCOperations.setActMainTab('Paid Specialized Services')"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-lg transition-colors ${state.actMainTab === 'Paid Specialized Services' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">
            <span class="material-symbols-outlined text-[17px]">medical_services</span>
            <span>2. Paid Specialized Services</span>
            <span class="rounded-full px-1.5 py-0.5 text-[11px] bg-light-surface-container-lowest border border-light-outline-variant tabular-nums">${D.paidSessions.length}</span>
          </button>
        </div>
        <span class="text-label-sm text-light-on-surface-variant">Regular group activities are membership/free; Paid Specialized Services track individual bookings &amp; billing separately.</span>
      </div>
    `;

    if (state.actMainTab === 'Paid Specialized Services' && window.SCPaidServices) {
      return `
        ${UI.pageHeader({
          title: 'Activities & Timetable',
          description: 'Manage regular senior care activities and individually booked paid specialized professional services.',
          crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Activities & Timetable' }],
          actionsHtml: `${UI.btnSecondary({ label: 'Schedule Regular Activity', icon: 'event', onclick: "window.SCOperations.setActMainTab('Regular Activities'); window.SCOperations.openActivityModal()" })} ${UI.btnPrimary({ label: 'Book Paid Session', icon: 'event_available', onclick: "window.SCPaidServices.openBookSessionModal()" })}`
        })}
        ${mainTabsHtml}
        ${window.SCPaidServices.render()}
      `;
    }

    return `
      ${UI.pageHeader({
        title: 'Activities & Timetable',
        description: 'Schedule, organize, and monitor regular recreational activities and individually booked paid specialized services.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Activities & Timetable' }],
        actionsHtml: `${viewSwitch} ${UI.btnSecondary({ label: 'Book Paid Session', icon: 'medical_services', onclick: "window.SCPaidServices.openBookSessionModal()" })} ${UI.btnPrimary({ label: 'Schedule Activity', icon: 'event_available', onclick: "window.SCOperations.openActivityModal()" })}`
      })}

      ${mainTabsHtml}
      ${dateNavigator}
      ${kpisHtml}

      ${UI.searchFilterBar({
        id: 'act-filter-bar',
        searchId: 'act-search-input',
        placeholder: 'Search activity name, category, instructor or location...',
        searchValue: state.actSearch,
        rightLabel: `${state.actView === 'daily' ? dailyRows.length : baseFiltered.length} shown`,
        filters: [
          { id: 'act-cat-filter', label: 'Category', value: state.actCat, options: [{ value: '', label: 'All categories' }, ...ACT_CATEGORIES] },
          { id: 'act-inst-filter', label: 'Instructor', value: state.actInstructor, options: [{ value: '', label: 'All instructors' }, ...instructors] },
          { id: 'act-loc-filter', label: 'Location', value: state.actLocation, options: [{ value: '', label: 'All locations' }, ...locations] },
          { id: 'act-status-filter', label: 'Status', value: state.actStatus, options: [{ value: '', label: 'All statuses' }, ...ACT_STATUSES] }
        ]
      })}

      ${viewBodyHtml}
    `;
  }

  function bindActivitiesEvents() {
    if (state.actMainTab === 'Paid Specialized Services' && window.SCPaidServices) {
      return window.SCPaidServices.bindEvents();
    }
    const bindInput = (id, key, refocus = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(refocus ? 'input' : 'change', (e) => {
        state[key] = e.target.value;
        window.SCApp.refresh(refocus ? { focusId: id } : {});
      });
    };
    bindInput('act-search-input', 'actSearch', true);
    bindInput('act-cat-filter', 'actCat');
    bindInput('act-inst-filter', 'actInstructor');
    bindInput('act-loc-filter', 'actLocation');
    bindInput('act-status-filter', 'actStatus');
    bindInput('act-date-picker', 'actDate');
  }

  function setActMainTab(tab) { state.actMainTab = tab; window.SCApp.refresh(); }
  function setActView(v) { state.actView = v; window.SCApp.refresh(); }
  function jumpActDate(dateStr, view) {
    state.actDate = dateStr;
    if (view) state.actView = view;
    window.SCApp.refresh();
  }
  function goActToday() {
    state.actDate = window.SCData.TODAY;
    window.SCApp.refresh();
  }
  function syncTodayRollover(prevToday, nextToday) {
    if (!state.actDate || state.actDate === prevToday) {
      state.actDate = nextToday;
    }
  }
  function stepActDate(delta) {
    const cur = state.actDate || window.SCData.TODAY;
    if (state.actView === 'daily') state.actDate = _shiftDate(cur, delta);
    else if (state.actView === 'weekly') state.actDate = _shiftDate(cur, delta * 7);
    else state.actDate = _shiftMonth(cur, delta);
    window.SCApp.refresh();
  }

  function changeActivityStatus(actId, newStatus) {
    const D = window.SCData;
    const a = D.activities.find((x) => x.id === actId);
    if (!a || !ACT_STATUSES.includes(newStatus)) return;
    a.status = newStatus;
    if (newStatus === 'Cancelled' || newStatus === 'Completed') {
      a.notificationsSent = a.notificationsSent || [];
      a.notificationsSent.unshift({ date: D.TODAY, message: `Status updated to ${newStatus} (historical record retained)` });
    }
    window.SCUI.toast(`${a.name} marked ${newStatus}`);
    window.SCApp.refresh();
  }

  function openActivityModal(actId = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = actId ? D.activities.find((a) => a.id === actId) : null;
    const instructorContacts = _getInstructorContacts();
    const instructorOptions = instructorContacts.map((c) => ({
      value: c.contactId,
      label: `${c.name} (${c.department || c.categories.join(', ')})`
    }));
    const defaultInstId = existing?.instructorContactId
      || instructorContacts.find((c) => c.name === (existing?.instructor || 'Vikram Nair'))?.contactId
      || instructorOptions[0]?.value || '';

    UI.openModal({
      title: existing ? `Edit Activity — ${existing.name}` : 'Schedule Activity',
      subtitle: 'Select an instructor from centralized Contacts, define recurrence, location, and maximum participant capacity.',
      bodyHtml: `
        <form id="act-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.formInput({ id: 'af-name', label: 'Activity Name', value: existing?.name || '', required: true })}</div>
          ${UI.selectInput({ id: 'af-cat', label: 'Category', value: existing?.category || 'Yoga', options: ACT_CATEGORIES })}
          ${UI.selectInput({ id: 'af-status', label: 'Status', value: existing?.status || 'Scheduled', options: ACT_STATUSES })}
          ${UI.datePicker({ id: 'af-date', label: 'Date', value: existing?.date || state.actDate || D.TODAY, required: true })}
          ${UI.selectInput({ id: 'af-rec', label: 'Recurrence Frequency', value: existing?.recurring || 'One-time', options: ACT_RECURRENCES })}
          ${UI.formInput({ id: 'af-start', label: 'Start Time', type: 'time', value: existing?.startTime || '10:00', required: true })}
          ${UI.formInput({ id: 'af-end', label: 'End Time', type: 'time', value: existing?.endTime || '11:00', required: true })}
          ${UI.formInput({ id: 'af-loc', label: 'Location / Venue', value: existing?.location || 'Recreation Lounge', required: true })}
          ${UI.selectInput({ id: 'af-inst', label: 'Instructor (from Contacts)', value: defaultInstId, options: instructorOptions })}
          ${UI.formInput({ id: 'af-max', label: 'Maximum Participant Capacity', type: 'number', min: 1, value: existing?.maxParticipants || 15, required: true })}
          <div class="flex items-end pb-1">
            <label class="inline-flex items-center gap-2 text-body-sm cursor-pointer">
              <input id="af-notify" type="checkbox" ${existing ? '' : 'checked'} class="rounded border-light-outline text-light-primary" />
              <span>Notify Care Team &amp; Registered Family Contacts</span>
            </label>
          </div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'af-desc', label: 'Description / Care Instructions', value: existing?.description || '', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Save Changes' : 'Create Activity', icon: 'save', onclick: `window.SCOperations.saveActivity('${UI.esc(actId)}')` })}
      `
    });
  }

  function saveActivity(actId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('act-form');
    if (!form.reportValidity()) return;

    const startTime = document.getElementById('af-start').value;
    const endTime = document.getElementById('af-end').value;
    if (startTime >= endTime) {
      return UI.toast('End Time must be later than Start Time.', 'error');
    }

    const instContactId = document.getElementById('af-inst').value;
    const instContact = D.contacts.find((c) => c.contactId === instContactId);
    const notify = document.getElementById('af-notify')?.checked;

    const payload = {
      name: document.getElementById('af-name').value.trim(),
      category: document.getElementById('af-cat').value,
      status: document.getElementById('af-status').value,
      date: document.getElementById('af-date').value,
      recurring: document.getElementById('af-rec').value,
      startTime,
      endTime,
      location: document.getElementById('af-loc').value.trim(),
      instructor: instContact ? instContact.name : 'Vikram Nair',
      instructorContactId: instContact ? instContact.contactId : '',
      maxParticipants: Math.max(1, Number(document.getElementById('af-max').value || 15)),
      description: document.getElementById('af-desc').value.trim()
    };

    if (actId) {
      const a = D.activities.find((x) => x.id === actId);
      if (a) {
        const scheduleChanged = a.date !== payload.date || a.startTime !== payload.startTime || a.endTime !== payload.endTime;
        if (scheduleChanged) {
          a.rescheduleHistory = a.rescheduleHistory || [];
          a.rescheduleHistory.unshift({
            oldDate: a.date,
            oldStartTime: a.startTime,
            oldEndTime: a.endTime,
            newDate: payload.date,
            newStartTime: payload.startTime,
            newEndTime: payload.endTime,
            reason: 'Updated via Activity Edit form',
            changedBy: D.currentUser.fullName,
            changedAt: `${D.TODAY} 15:45`
          });
          payload.status = 'Rescheduled';
        }
        Object.assign(a, payload);
        if (notify) {
          a.notificationsSent = a.notificationsSent || [];
          a.notificationsSent.unshift({ date: D.TODAY, message: `Updated schedule shared with members & caregivers (${a.date} ${a.startTime})` });
        }
      }
      UI.toast(`Updated ${payload.name}`);
    } else {
      const newAct = {
        id: 'ACT-' + String(D.activities.length + 1).padStart(2, '0'),
        assignedContactIds: D.members.slice(0, Math.min(5, payload.maxParticipants)).map((m) => m.contactId),
        attendedContactIds: [],
        sessionAttendance: {},
        rescheduleHistory: [],
        notificationsSent: notify ? [{ date: D.TODAY, message: `Scheduled notification sent to members & Care Management` }] : [],
        ...payload
      };
      D.activities.unshift(newAct);
      state.actDate = payload.date;
      UI.toast(`Scheduled ${payload.name}${notify ? ' & notified participants' : ''}`);
    }
    UI.closeModal();
    window.SCApp.refresh();
  }

  function openRescheduleModal(actId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const a = D.activities.find((x) => x.id === actId);
    if (!a) return;

    UI.openModal({
      title: `Reschedule Activity — ${a.name}`,
      subtitle: `Current schedule: ${a.date} · ${a.startTime}–${a.endTime} (${a.location}). Previous schedule is preserved in history.`,
      bodyHtml: `
        <form id="act-reschedule-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.datePicker({ id: 'ar-date', label: 'New Date', value: a.date, required: true })}
          ${UI.formInput({ id: 'ar-loc', label: 'Location', value: a.location, required: true })}
          ${UI.formInput({ id: 'ar-start', label: 'New Start Time', type: 'time', value: a.startTime, required: true })}
          ${UI.formInput({ id: 'ar-end', label: 'New End Time', type: 'time', value: a.endTime, required: true })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'ar-reason', label: 'Reason for Reschedule', placeholder: 'e.g., Instructor availability, weather shift, hall maintenance...', rows: 2, required: true })}</div>
          <div class="sm:col-span-2">
            <label class="inline-flex items-center gap-2 text-body-sm cursor-pointer">
              <input id="ar-notify" type="checkbox" checked class="rounded border-light-outline text-light-primary" />
              <span>Notify registered senior citizens, family contacts &amp; Care Management about schedule change</span>
            </label>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Reschedule', icon: 'event_repeat', onclick: `window.SCOperations.confirmReschedule('${UI.esc(a.id)}')` })}
      `
    });
  }

  function confirmReschedule(actId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const a = D.activities.find((x) => x.id === actId);
    if (!a) return;
    const form = document.getElementById('act-reschedule-form');
    if (!form.reportValidity()) return;

    const newDate = document.getElementById('ar-date').value;
    const newStart = document.getElementById('ar-start').value;
    const newEnd = document.getElementById('ar-end').value;
    const newLoc = document.getElementById('ar-loc').value.trim();
    const reason = document.getElementById('ar-reason').value.trim();
    const notify = document.getElementById('ar-notify')?.checked;

    if (newStart >= newEnd) {
      return UI.toast('New End Time must be later than Start Time.', 'error');
    }

    a.rescheduleHistory = a.rescheduleHistory || [];
    a.rescheduleHistory.unshift({
      oldDate: a.date,
      oldStartTime: a.startTime,
      oldEndTime: a.endTime,
      newDate,
      newStartTime: newStart,
      newEndTime: newEnd,
      reason,
      changedBy: D.currentUser.fullName,
      changedAt: `${D.TODAY} 15:46`
    });

    a.date = newDate;
    a.startTime = newStart;
    a.endTime = newEnd;
    a.location = newLoc;
    a.status = 'Rescheduled';

    if (notify) {
      a.notificationsSent = a.notificationsSent || [];
      a.notificationsSent.unshift({ date: D.TODAY, message: `Reschedule alert sent to ${(a.assignedContactIds || []).length} members & families: moved to ${newDate} ${newStart}–${newEnd}` });
    }

    UI.closeModal();
    UI.toast(`Rescheduled ${a.name} to ${newDate} (${newStart}–${newEnd})${notify ? ' & notified participants' : ''}`);
    window.SCApp.refresh();
  }

  function openActivityDetailsDrawer(actId, sessionDate = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const a = D.activities.find((x) => x.id === actId);
    if (!a) return;
    const dStr = sessionDate || a.date;
    const attIds = _getSessionAttendance(a, dStr);
    const regCount = (a.assignedContactIds || []).length;
    const hist = a.rescheduleHistory || [];
    const notifs = a.notificationsSent || [];

    UI.openDrawer({
      title: `${a.name}`,
      subtitle: `${a.category} · ${a.recurring} · ${dStr} (${a.startTime}–${a.endTime})`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg text-body-sm">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
            <div><span class="text-[11px] text-light-on-surface-variant block">Status</span>${UI.statusBadge(_getSessionStatus(a, dStr))}</div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Location</span><strong>${UI.esc(a.location)}</strong></div>
            <div>
              <span class="text-[11px] text-light-on-surface-variant block">Instructor</span>
              ${a.instructorContactId
                ? `<button type="button" onclick="window.SCUI.closeDrawer(); window.SCContacts.openDetails('${UI.esc(a.instructorContactId)}')" class="font-medium text-light-primary hover:underline">${UI.esc(a.instructor)}</button>`
                : `<strong>${UI.esc(a.instructor)}</strong>`}
            </div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Participation (${UI.esc(dStr)})</span><strong>${attIds.length} attended</strong> / ${regCount} reg (Max ${a.maxParticipants})</div>
          </div>

          <div class="rounded border border-light-outline-variant p-3">
            <div class="text-label-sm uppercase text-light-on-surface-variant mb-1">Session Notes &amp; Quick Status Workflow</div>
            <p class="mb-3 text-light-on-surface">${UI.esc(a.description || 'Recreational senior care activity.')}</p>
            <div class="flex flex-wrap gap-1.5">
              ${ACT_STATUSES.map((st) => `
                <button type="button" onclick="window.SCOperations.changeActivityStatus('${UI.esc(a.id)}', '${UI.esc(st)}'); window.SCOperations.openActivityDetailsDrawer('${UI.esc(a.id)}', '${UI.esc(dStr)}')"
                  class="px-2.5 py-1 rounded text-label-sm border ${a.status === st ? 'bg-light-primary text-white border-light-primary' : 'border-light-outline-variant hover:bg-light-surface-container-low'}">
                  ${UI.esc(st)}
                </button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-title text-title-md">Reschedule History (${hist.length})</h4>
              ${UI.btnSecondary({ label: 'Reschedule', icon: 'event_repeat', onclick: `window.SCUI.closeDrawer(); window.SCOperations.openRescheduleModal('${UI.esc(a.id)}')` })}
            </div>
            ${hist.length ? `
              <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
                ${hist.map((h) => `
                  <div class="p-3">
                    <div class="flex justify-between font-medium">
                      <span>${UI.esc(h.oldDate)} (${UI.esc(h.oldStartTime)}–${UI.esc(h.oldEndTime)}) → ${UI.esc(h.newDate)} (${UI.esc(h.newStartTime)}–${UI.esc(h.newEndTime)})</span>
                      <span class="text-label-sm text-light-on-surface-variant">${UI.esc(h.changedAt)}</span>
                    </div>
                    <div class="text-label-sm text-light-on-surface-variant mt-0.5">Reason: ${UI.esc(h.reason)} · By ${UI.esc(h.changedBy)}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="rounded border border-dashed border-light-outline-variant p-3 text-light-on-surface-variant">Original schedule unchanged.</div>`}
          </div>

          <div>
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-title text-title-md">Care &amp; Family Notifications (${notifs.length})</h4>
              ${UI.btnSecondary({ label: 'Send Activity Alert', icon: 'notifications_active', onclick: `window.SCOperations.notifyActivityParticipants('${UI.esc(a.id)}', '${UI.esc(dStr)}')` })}
            </div>
            ${notifs.length ? `
              <div class="divide-y divide-light-outline-variant rounded border border-light-outline-variant">
                ${notifs.map((n) => `<div class="p-2.5 flex justify-between"><span>${UI.esc(n.message)}</span><span class="text-label-sm text-light-on-surface-variant tabular-nums">${UI.esc(n.date)}</span></div>`).join('')}
              </div>
            ` : `<div class="rounded border border-dashed border-light-outline-variant p-3 text-light-on-surface-variant">No alerts sent for this activity yet.</div>`}
          </div>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Edit Activity', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCOperations.openActivityModal('${UI.esc(a.id)}')` })}
        ${UI.btnPrimary({ label: 'Manage Attendance', icon: 'how_to_reg', onclick: `window.SCUI.closeDrawer(); window.SCOperations.openActivityAttendanceDrawer('${UI.esc(a.id)}', '${UI.esc(dStr)}')` })}
      `
    });
  }

  function notifyActivityParticipants(actId, sessionDate) {
    const D = window.SCData;
    const a = D.activities.find((x) => x.id === actId);
    if (!a) return;
    a.notificationsSent = a.notificationsSent || [];
    a.notificationsSent.unshift({
      date: D.TODAY,
      message: `Sent reminder for ${sessionDate || a.date} (${a.startTime}–${a.endTime}) to ${(a.assignedContactIds || []).length} registered members & family contacts`
    });
    window.SCUI.toast(`Notified ${(a.assignedContactIds || []).length} members & family contacts`);
    openActivityDetailsDrawer(actId, sessionDate || a.date);
  }

  function openActivityAttendanceDrawer(actId, sessionDate = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const a = D.activities.find((x) => x.id === actId);
    if (!a) return;
    const dStr = sessionDate || state.actDate || a.date;
    a.sessionAttendance = a.sessionAttendance || {};
    if (!Array.isArray(a.sessionAttendance[dStr])) {
      a.sessionAttendance[dStr] = dStr === a.date ? [...(a.attendedContactIds || [])] : [];
    }
    const attendedIds = a.sessionAttendance[dStr];
    const registeredIds = a.assignedContactIds || [];

    UI.openDrawer({
      title: `Session Attendance — ${a.name}`,
      subtitle: `Session Date: ${dStr} · ${a.startTime}–${a.endTime} · ${a.location} (Instructor: ${a.instructor})`,
      width: 'max-w-3xl',
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md">
          <div class="grid grid-cols-3 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3 text-body-sm">
            <div><span class="text-[11px] text-light-on-surface-variant block">Registered Participants</span><strong class="text-headline-sm">${registeredIds.length}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Attended (${UI.esc(dStr)})</span><strong class="text-headline-sm text-light-primary">${attendedIds.length}</strong></div>
            <div><span class="text-[11px] text-light-on-surface-variant block">Maximum Capacity</span><strong class="text-headline-sm">${a.maxParticipants}</strong></div>
          </div>
          <div class="rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm">
            ${UI.esc(a.description || 'Group recreational activity.')} <span class="text-light-on-surface-variant">· Attendance is saved separately per session date (${UI.esc(dStr)}), and maximum capacity (${a.maxParticipants}) is enforced.</span>
          </div>
          <div class="divide-y divide-light-outline-variant border border-light-outline-variant rounded-md">
            <div class="grid grid-cols-12 bg-light-surface-container-low px-4 py-2 font-label text-label-sm uppercase text-light-on-surface-variant">
              <div class="col-span-6">Senior Citizen (Member Directory)</div>
              <div class="col-span-3 text-center">Registered</div>
              <div class="col-span-3 text-center">Attended (${UI.esc(dStr)})</div>
            </div>
            ${D.members.map((m) => {
              const isReg = registeredIds.includes(m.contactId);
              const isAtt = attendedIds.includes(m.contactId);
              return `
                <div class="grid grid-cols-12 items-center px-4 py-2.5 hover:bg-light-surface-container-low/60">
                  <div class="col-span-6">
                    <div class="font-body text-body-sm font-medium">${UI.esc(m.name)}</div>
                    <div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(m.contactId)} · ${UI.esc(m.memberType)}</div>
                  </div>
                  <div class="col-span-3 text-center">
                    <input type="checkbox" ${isReg ? 'checked' : ''}
                      onchange="window.SCOperations.toggleActivityRegistration('${UI.esc(a.id)}', '${UI.esc(m.contactId)}', this.checked, '${UI.esc(dStr)}', this)"
                      class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  </div>
                  <div class="col-span-3 text-center">
                    <input type="checkbox" ${isAtt ? 'checked' : ''}
                      onchange="window.SCOperations.toggleActivityAttendance('${UI.esc(a.id)}', '${UI.esc(m.contactId)}', this.checked, '${UI.esc(dStr)}', this)"
                      class="rounded border-light-outline text-light-primary focus:ring-light-primary" />
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Notify Participants', icon: 'notifications', onclick: `window.SCOperations.notifyActivityParticipants('${UI.esc(a.id)}', '${UI.esc(dStr)}')` })}
        ${UI.btnPrimary({ label: 'Done', onclick: 'window.SCUI.closeDrawer(); window.SCApp.refresh();' })}
      `
    });
  }

  function toggleActivityRegistration(actId, contactId, checked, sessionDate, inputEl) {
    const a = window.SCData.activities.find((x) => x.id === actId);
    if (!a) return;
    a.assignedContactIds = a.assignedContactIds || [];
    if (checked) {
      if (!a.assignedContactIds.includes(contactId)) {
        if (a.assignedContactIds.length >= a.maxParticipants) {
          if (inputEl) inputEl.checked = false;
          return window.SCUI.toast(`Maximum capacity (${a.maxParticipants}) reached for ${a.name}. Increase capacity before adding more participants.`, 'error');
        }
        a.assignedContactIds.push(contactId);
      }
    } else {
      a.assignedContactIds = a.assignedContactIds.filter((id) => id !== contactId);
      const dStr = sessionDate || a.date;
      if (a.sessionAttendance && a.sessionAttendance[dStr]) {
        a.sessionAttendance[dStr] = a.sessionAttendance[dStr].filter((id) => id !== contactId);
      }
      if (dStr === a.date) {
        a.attendedContactIds = (a.attendedContactIds || []).filter((id) => id !== contactId);
      }
    }
    window.SCUI.toast('Updated participant registration');
    openActivityAttendanceDrawer(actId, sessionDate);
  }

  function toggleActivityAttendance(actId, contactId, checked, sessionDate, inputEl) {
    const a = window.SCData.activities.find((x) => x.id === actId);
    if (!a) return;
    const dStr = sessionDate || a.date;
    a.sessionAttendance = a.sessionAttendance || {};
    if (!Array.isArray(a.sessionAttendance[dStr])) {
      a.sessionAttendance[dStr] = dStr === a.date ? [...(a.attendedContactIds || [])] : [];
    }
    a.assignedContactIds = a.assignedContactIds || [];

    if (checked) {
      if (!a.assignedContactIds.includes(contactId)) {
        if (a.assignedContactIds.length >= a.maxParticipants) {
          if (inputEl) inputEl.checked = false;
          return window.SCUI.toast(`Maximum capacity (${a.maxParticipants}) reached. Cannot check in beyond configured capacity.`, 'error');
        }
        a.assignedContactIds.push(contactId);
      }
      if (a.sessionAttendance[dStr].length >= a.maxParticipants && !a.sessionAttendance[dStr].includes(contactId)) {
        if (inputEl) inputEl.checked = false;
        return window.SCUI.toast(`Session attendance cannot exceed maximum capacity (${a.maxParticipants}).`, 'error');
      }
      if (!a.sessionAttendance[dStr].includes(contactId)) a.sessionAttendance[dStr].push(contactId);
    } else {
      a.sessionAttendance[dStr] = a.sessionAttendance[dStr].filter((id) => id !== contactId);
    }
    if (dStr === a.date) {
      a.attendedContactIds = [...a.sessionAttendance[dStr]];
    }
    window.SCUI.toast(`Updated attendance for ${dStr}`);
    openActivityAttendanceDrawer(actId, dStr);
  }

  /* =========================================================
   * MODULE 10: CARE MANAGEMENT
   * ========================================================= */
  const CARE_CATEGORIES = [
    'Walking Assistance',
    'Bathing Assistance',
    'Meal Assistance',
    'Personal Hygiene',
    'Mobility Assistance',
    'Medication Assistance',
    'Special Supervision'
  ];
  const CARE_STATUSES = ['Pending', 'In Progress', 'Completed', 'Missed'];

  function _getCaregiverOptions() {
    const D = window.SCData;
    const contactCaregivers = D.contacts
      .filter((c) => (c.status || 'Active') === 'Active' && (c.categories || []).some((cat) => ['Caregiver', 'Employee'].includes(cat)))
      .map((c) => c.name);
    return Array.from(new Set([...contactCaregivers, ...D.staff.map((s) => s.name)]));
  }

  function renderCareManagement() {
    const D = window.SCData;
    const UI = window.SCUI;
    const caregivers = _getCaregiverOptions();

    const tabs = [
      { id: 'Daily Tasks', label: 'All Daily Tasks', count: D.careTasks.length },
      { id: 'Pending', label: 'Pending / Active', count: D.careTasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length },
      { id: 'Completed', label: 'Completed', count: D.careTasks.filter((t) => t.status === 'Completed').length },
      { id: 'Missed', label: 'Missed', count: D.careTasks.filter((t) => t.status === 'Missed').length },
      { id: 'Member Care Requirements', label: 'Member Care Requirements', count: D.members.length },
      { id: 'Caregiver-wise', label: 'Caregiver Assignments', count: caregivers.length }
    ];

    const filtered = D.careTasks.filter((t) => {
      const q = state.careSearch.trim().toLowerCase();
      const matchQ = !q || `${t.taskName} ${t.memberName} ${t.caregiver} ${t.category} ${t.remarks || ''}`.toLowerCase().includes(q);
      const matchCg = !state.careCaregiver || t.caregiver === state.careCaregiver;
      const matchCat = !state.careCategory || t.category === state.careCategory;
      const matchMem = !state.careMember || t.contactId === state.careMember;
      const matchDate = !state.careDate || t.scheduledDate === state.careDate;
      let matchTab = true;
      if (state.careTab === 'Pending') matchTab = t.status === 'Pending' || t.status === 'In Progress';
      else if (['Completed', 'Missed'].includes(state.careTab)) matchTab = t.status === state.careTab;
      return matchQ && matchCg && matchCat && matchMem && matchDate && matchTab;
    });

    const columns = [
      {
        label: 'Task & Assistance Category',
        render: (r) => `<div class="font-medium">${UI.esc(r.taskName)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.category)}</div>`
      },
      {
        label: 'Member',
        render: (r) => {
          const m = D.getMemberByContactId(r.contactId);
          return `
            <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}', 'Care Requirements')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>
            <div class="text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)}${m?.specialAttention ? ' · <span class="text-light-error font-semibold">Priority</span>' : ''}</div>
          `;
        }
      },
      { label: 'Assigned Caregiver', key: 'caregiver' },
      { label: 'Schedule', render: (r) => `<span class="tabular-nums">${UI.esc(r.scheduledDate)} ${UI.esc(r.scheduledTime)}</span>` },
      { label: 'Priority', render: (r) => UI.statusBadge(r.priority) },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Staff Remarks',
        render: (r) => r.remarks
          ? `<div class="max-w-[220px] text-body-sm text-light-on-surface">${UI.esc(r.remarks)}</div>${r.completedAt ? `<div class="text-[10px] text-emerald-700">At ${UI.esc(r.completedAt)}${r.updatedBy ? ` · ${UI.esc(r.updatedBy)}` : ''}</div>` : ''}`
          : `<span class="text-light-on-surface-variant text-label-sm">—</span>`
      },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1.5 whitespace-nowrap">
            ${r.status === 'Pending' ? `<button type="button" onclick="window.SCOperations.quickUpdateCareStatus('${UI.esc(r.id)}', 'In Progress')" class="px-2 py-1 rounded border border-sky-200 bg-sky-50 text-sky-700 text-label-sm">Start</button>` : ''}
            <button type="button" onclick="window.SCOperations.openCompleteTaskModal('${UI.esc(r.id)}')"
              class="px-2.5 py-1 rounded ${r.status !== 'Completed' ? 'bg-light-primary text-light-on-primary' : 'border border-light-outline-variant hover:bg-light-surface-container-low'} text-label-sm">
              ${r.status !== 'Completed' ? 'Update / Complete' : 'Edit Remarks'}
            </button>
          </div>
        `
      }
    ];

    let tabBodyHtml = '';
    if (state.careTab === 'Member Care Requirements') {
      const memRows = D.members.filter((m) => {
        const q = state.careSearch.trim().toLowerCase();
        return !q || `${m.name} ${m.contactId} ${(m.careRequirements || []).join(' ')} ${(m.conditions || []).join(' ')}`.toLowerCase().includes(q);
      });
      const memCols = [
        {
          label: 'Member',
          render: (m) => `
            <button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(m.contactId)}', 'Care Requirements')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(m.name)}</button>
            <div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(m.contactId)} · ${UI.esc(m.memberType)}</div>
          `
        },
        {
          label: 'Individual Care Requirements',
          render: (m) => (m.careRequirements && m.careRequirements.length)
            ? `<ul class="list-disc pl-4 text-body-sm space-y-0.5">${m.careRequirements.map((req) => `<li>${UI.esc(req)}</li>`).join('')}</ul>`
            : `<span class="text-light-on-surface-variant text-label-sm">Standard supervision</span>`
        },
        { label: 'Special Attention', render: (m) => m.specialAttention ? UI.statusBadge('High').replace('High', 'Priority Care') : UI.statusBadge('Low').replace('Low', 'Standard') },
        { label: 'Active Tasks', render: (m) => `<span class="tabular-nums font-medium">${D.careTasks.filter((t) => t.contactId === m.contactId).length}</span>` },
        {
          label: 'Actions',
          render: (m) => `
            <div class="flex items-center gap-1.5 whitespace-nowrap">
              <button type="button" onclick="window.SCOperations.openCareRequirementsModal('${UI.esc(m.contactId)}')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit Requirements</button>
              <button type="button" onclick="window.SCOperations.openCareTaskModal('${UI.esc(m.contactId)}')" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">+ Assign Task</button>
            </div>
          `
        }
      ];
      tabBodyHtml = `
        ${UI.searchFilterBar({
          id: 'care-req-filter',
          searchId: 'care-search-input',
          placeholder: 'Search member, Contact ID or care requirement...',
          searchValue: state.careSearch,
          rightLabel: `${memRows.length} members`
        })}
        ${UI.dataTable({ columns: memCols, rows: memRows })}
      `;
    } else if (state.careTab === 'Caregiver-wise') {
      const cgRows = caregivers.map((name) => {
        const tasks = D.careTasks.filter((t) => t.caregiver === name);
        const contact = D.contacts.find((c) => c.name === name);
        const shift = contact?.caregiverMeta?.shift || D.staff.find((s) => s.name === name)?.shift || 'Day Shift';
        return {
          name,
          contactId: contact?.contactId || '',
          shift,
          total: tasks.length,
          pending: tasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length,
          completed: tasks.filter((t) => t.status === 'Completed').length,
          tasks
        };
      });
      tabBodyHtml = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          ${cgRows.map((cg) => `
            <article class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="font-headline text-title-md text-light-on-surface">
                    ${cg.contactId
                      ? `<button type="button" onclick="window.SCContacts.openDetails('${UI.esc(cg.contactId)}')" class="text-light-primary hover:underline">${UI.esc(cg.name)}</button>`
                      : UI.esc(cg.name)}
                  </div>
                  <div class="text-label-sm text-light-on-surface-variant">Shift: ${UI.esc(cg.shift)} · ${cg.completed}/${cg.total} completed</div>
                </div>
                ${UI.btnSecondary({ label: 'Assign Task', icon: 'add_task', onclick: `window.SCOperations.openCareTaskModal('', '${UI.esc(cg.name)}')` })}
              </div>
              <div class="divide-y divide-light-outline-variant border border-light-outline-variant rounded">
                ${cg.tasks.length ? cg.tasks.map((t) => `
                  <div class="p-2.5 flex items-center justify-between gap-2 text-body-sm">
                    <div class="min-w-0">
                      <div class="font-medium truncate">${UI.esc(t.taskName)}</div>
                      <div class="text-[11px] text-light-on-surface-variant">${UI.esc(t.memberName)} · ${UI.esc(t.category)} · ${UI.esc(t.scheduledTime)}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      ${UI.statusBadge(t.status)}
                      <button type="button" onclick="window.SCOperations.openCompleteTaskModal('${UI.esc(t.id)}')" class="px-2 py-0.5 rounded border border-light-outline-variant text-[11px] hover:bg-light-surface-container-low">Update</button>
                    </div>
                  </div>
                `).join('') : `<div class="p-3 text-label-sm text-light-on-surface-variant">No daily tasks currently assigned.</div>`}
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else {
      tabBodyHtml = `
        ${UI.searchFilterBar({
          id: 'care-filter-bar',
          searchId: 'care-search-input',
          placeholder: 'Search task, member, category or remarks...',
          searchValue: state.careSearch,
          rightLabel: `${filtered.length} tasks`,
          filters: [
            { id: 'care-cat-filter', label: 'Assistance', value: state.careCategory, options: [{ value: '', label: 'All assistance types' }, ...CARE_CATEGORIES] },
            { id: 'care-cg-filter', label: 'Caregiver', value: state.careCaregiver, options: [{ value: '', label: 'All caregivers' }, ...caregivers] },
            { id: 'care-mem-filter', label: 'Member', value: state.careMember, options: [{ value: '', label: 'All members' }, ...D.members.map((m) => ({ value: m.contactId, label: m.name }))] },
            { id: 'care-date-filter', type: 'date', label: 'Date', value: state.careDate }
          ]
        })}
        ${UI.dataTable({ columns, rows: filtered })}
      `;
    }

    return `
      ${UI.pageHeader({
        title: 'Care Management',
        description: 'Maintain individual member care requirements, assign daily caregiver tasks, and update completion status & remarks.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Care Management' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Member Care Requirements', icon: 'medical_information', onclick: "window.SCOperations.setCareTab('Member Care Requirements')" })}
          ${UI.btnPrimary({ label: 'Assign Care Task', icon: 'add_task', onclick: "window.SCOperations.openCareTaskModal()" })}
        `
      })}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Care Tasks', value: D.careTasks.length, icon: 'assignment', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Pending / Active', value: D.careTasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length, icon: 'pending', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Completed Tasks', value: D.careTasks.filter((t) => t.status === 'Completed').length, icon: 'task_alt', tone: 'success' })}
        ${UI.kpiCard({ title: 'Priority Care Members', value: D.members.filter((m) => m.specialAttention).length, icon: 'health_and_safety', subtitle: `${D.careTasks.filter((t) => t.status === 'Missed').length} missed tasks`, tone: 'danger' })}
      </div>

      ${UI.tabs({ items: tabs, activeId: state.careTab, onChange: 'window.SCOperations.setCareTab' })}
      ${tabBodyHtml}
    `;
  }

  function bindCareEvents() {
    const bind = (id, key, refocus = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(refocus ? 'input' : 'change', (e) => {
        state[key] = e.target.value;
        window.SCApp.refresh(refocus ? { focusId: id } : {});
      });
    };
    bind('care-search-input', 'careSearch', true);
    bind('care-cat-filter', 'careCategory');
    bind('care-cg-filter', 'careCaregiver');
    bind('care-mem-filter', 'careMember');
    bind('care-date-filter', 'careDate');
  }

  function setCareTab(t) { state.careTab = t; window.SCApp.refresh(); }

  function openCareRequirementsModal(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.getMemberByContactId(contactId);
    if (!m) return;

    UI.openModal({
      title: `Individual Care Requirements — ${m.name}`,
      subtitle: `Contact ID: ${m.contactId} · ${m.memberType} · Conditions: ${(m.conditions || []).join(', ') || 'None listed'}`,
      bodyHtml: `
        <form id="care-req-form" class="flex flex-col gap-gutter-md">
          ${UI.textArea({
            id: 'cr-list',
            label: 'Individual Care Requirements (one per line)',
            value: (m.careRequirements || []).join('\n'),
            rows: 4,
            placeholder: 'e.g., Walking assistance with walker\nAssisted bathing with anti-slip mat\nDiabetic meal supervision'
          })}
          ${UI.formInput({ id: 'cr-diet', label: 'Assigned Diet / Nutrition Support', value: m.dietPlan || '' })}
          <label class="inline-flex items-center gap-2 text-body-sm cursor-pointer">
            <input id="cr-special" type="checkbox" ${m.specialAttention ? 'checked' : ''} class="rounded border-light-outline text-light-primary" />
            <span>Flag member as <strong>Priority / Special Attention</strong></span>
          </label>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Care Requirements', icon: 'save', onclick: `window.SCOperations.saveCareRequirements('${UI.esc(m.contactId)}')` })}
      `
    });
  }

  function saveCareRequirements(contactId) {
    const D = window.SCData;
    const UI = window.SCUI;
    const m = D.getMemberByContactId(contactId);
    if (!m) return;
    const raw = document.getElementById('cr-list').value;
    m.careRequirements = raw.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
    m.dietPlan = document.getElementById('cr-diet').value.trim() || m.dietPlan;
    m.specialAttention = Boolean(document.getElementById('cr-special').checked);

    const contact = D.contacts.find((c) => c.contactId === contactId);
    if (contact) {
      contact.seniorMeta = contact.seniorMeta || {};
      contact.seniorMeta.specialNotes = m.careRequirements.join('; ');
    }
    UI.closeModal();
    UI.toast(`Saved care requirements for ${m.name}`);
    window.SCApp.refresh();
  }

  function openCareTaskModal(preContactId = '', preCaregiver = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const caregivers = _getCaregiverOptions();
    const selMember = preContactId || D.members[0]?.contactId || '';
    const memberObj = D.getMemberByContactId(selMember);

    UI.openModal({
      title: 'Assign Daily Care Task',
      subtitle: 'Assign walking, bathing, meal assistance, personal hygiene, or supervision tasks to a caregiver.',
      bodyHtml: `
        <form id="care-task-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ctf-mem', label: 'Select Member', value: selMember, options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name} (${m.memberType})` })), required: true })}</div>
          <div id="ctf-mem-req-hint" class="sm:col-span-2 rounded bg-light-surface-container-low border border-light-outline-variant p-2.5 text-body-sm">
            <strong>Care Requirements:</strong> ${UI.esc((memberObj?.careRequirements || []).join(' · ') || 'Standard supervision')}
          </div>
          <div class="sm:col-span-2">${UI.formInput({ id: 'ctf-name', label: 'Task Name', required: true, placeholder: 'e.g., Afternoon walking assistance & personal hygiene check' })}</div>
          ${UI.selectInput({ id: 'ctf-cat', label: 'Assistance Category', options: CARE_CATEGORIES })}
          ${UI.selectInput({ id: 'ctf-cg', label: 'Assigned Caregiver', value: preCaregiver || caregivers[0], options: caregivers })}
          ${UI.datePicker({ id: 'ctf-date', label: 'Scheduled Date', value: D.TODAY, required: true })}
          ${UI.formInput({ id: 'ctf-time', label: 'Scheduled Time', type: 'time', value: '14:00', required: true })}
          ${UI.selectInput({ id: 'ctf-prio', label: 'Priority', options: ['High', 'Medium', 'Low'] })}
          ${UI.selectInput({ id: 'ctf-status', label: 'Status', options: CARE_STATUSES })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'ctf-inst', label: 'Care Instructions', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Assign Task', icon: 'add_task', onclick: 'window.SCOperations.saveCareTask()' })}
      `
    });

    setTimeout(() => {
      document.getElementById('ctf-mem')?.addEventListener('change', (e) => {
        const m = D.getMemberByContactId(e.target.value);
        const hint = document.getElementById('ctf-mem-req-hint');
        if (hint && m) {
          hint.innerHTML = `<strong>Care Requirements:</strong> ${UI.esc((m.careRequirements || []).join(' · ') || 'Standard supervision')}`;
        }
      });
    }, 20);
  }

  function saveCareTask() {
    const D = window.SCData;
    const UI = window.SCUI;
    const form = document.getElementById('care-task-form');
    if (!form.reportValidity()) return;
    const contactId = document.getElementById('ctf-mem').value;
    const m = D.getMemberByContactId(contactId);
    D.careTasks.unshift({
      id: 'CTK-' + String(D.careTasks.length + 1).padStart(2, '0'),
      contactId,
      memberName: m ? m.name : contactId,
      taskName: document.getElementById('ctf-name').value.trim(),
      category: document.getElementById('ctf-cat').value,
      caregiver: document.getElementById('ctf-cg').value,
      scheduledDate: document.getElementById('ctf-date').value,
      scheduledTime: document.getElementById('ctf-time').value,
      priority: document.getElementById('ctf-prio').value,
      status: document.getElementById('ctf-status').value,
      completedAt: '',
      updatedBy: D.currentUser.fullName,
      instructions: document.getElementById('ctf-inst').value.trim(),
      remarks: ''
    });
    UI.closeModal();
    UI.toast('Assigned care task');
    window.SCApp.refresh();
  }

  function quickUpdateCareStatus(taskId, newStatus) {
    const D = window.SCData;
    const t = D.careTasks.find((x) => x.id === taskId);
    if (!t) return;
    t.status = newStatus;
    t.updatedBy = t.caregiver || D.currentUser.fullName;
    window.SCUI.toast(`${t.taskName} marked ${newStatus}`);
    window.SCApp.refresh();
  }

  function openCompleteTaskModal(taskId) {
    const UI = window.SCUI;
    const D = window.SCData;
    const t = D.careTasks.find((x) => x.id === taskId);
    if (!t) return;
    const now = new Date();
    const defTime = t.completedAt || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const staffOptions = _getCaregiverOptions();

    UI.openModal({
      title: `Update Care Task Status & Remarks — ${t.memberName}`,
      subtitle: `${t.taskName} (${t.category})`,
      bodyHtml: `
        <form id="complete-task-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2 rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-sm">
            <strong>Instructions:</strong> ${UI.esc(t.instructions || 'Standard care protocol')}
          </div>
          ${UI.selectInput({ id: 'cmp-status', label: 'Task Completion Status', value: t.status === 'Pending' ? 'Completed' : t.status, options: CARE_STATUSES })}
          ${UI.formInput({ id: 'cmp-time', label: 'Completion / Update Time', type: 'time', value: defTime, required: true })}
          <div class="sm:col-span-2">${UI.selectInput({ id: 'cmp-staff', label: 'Updated By (Assigned Staff)', value: t.updatedBy || t.caregiver || D.currentUser.fullName, options: staffOptions })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'cmp-remarks', label: 'Staff Remarks & Observations', value: t.remarks || '', required: true, rows: 3, placeholder: 'Condition observed, comfort level, skin/mobility notes...' })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Status & Remarks', icon: 'check_circle', onclick: `window.SCOperations.confirmCompleteTask('${UI.esc(taskId)}')` })}
      `
    });
  }

  function confirmCompleteTask(taskId) {
    const t = window.SCData.careTasks.find((x) => x.id === taskId);
    const form = document.getElementById('complete-task-form');
    if (!t || !form.reportValidity()) return;
    t.status = document.getElementById('cmp-status').value;
    t.completedAt = t.status === 'Completed' ? document.getElementById('cmp-time').value : '';
    t.updatedBy = document.getElementById('cmp-staff').value;
    t.remarks = document.getElementById('cmp-remarks').value.trim();
    window.SCUI.closeModal();
    window.SCUI.toast(`Updated ${t.id} (${t.status}) for ${t.memberName}`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 11: DIET & NUTRITION
   * ========================================================= */
  function renderDiet() {
    const D = window.SCData;
    const UI = window.SCUI;

    const tabs = [
      { id: 'Meal Tracking', label: 'Meal Consumption Tracking', count: D.mealTracking.length },
      { id: 'Diet Plans', label: 'Diet Plans', count: D.dietPlans.length },
      { id: 'Weekly Menu', label: 'Weekly Menu', count: D.weeklyMenu.length }
    ];

    let body = '';
    if (state.dietTab === 'Meal Tracking') {
      body = UI.dataTable({
        rows: D.mealTracking,
        columns: [
          { label: 'Member', render: (r) => `<div class="font-medium">${UI.esc(r.memberName)}</div><div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.contactId)}</div>` },
          { label: 'Diet Plan', key: 'dietPlan' },
          { label: 'Meal Category', key: 'category' },
          { label: 'Menu Item', key: 'menuItem' },
          { label: 'Status', render: (r) => UI.statusBadge(r.status) },
          { label: 'Served Time / Remarks', render: (r) => `<div>${UI.esc(r.servedTime || 'Pending')}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.caregiverRemarks || '—')}</div>` },
          {
            label: 'Action',
            render: (r) => r.status === 'Scheduled'
              ? `<button type="button" onclick="window.SCOperations.openRecordMealModal('${UI.esc(r.id)}')" class="px-2.5 py-1 rounded bg-light-primary text-light-on-primary text-label-sm">Record Served</button>`
              : `<span class="text-label-sm text-emerald-700">Logged</span>`
          }
        ]
      });
    } else if (state.dietTab === 'Diet Plans') {
      body = `
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
          ${D.dietPlans.map((dp) => `
            <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="font-label text-label-sm uppercase text-light-primary">${UI.esc(dp.dietType)}</span>
                  <h3 class="font-headline text-headline-sm text-light-on-surface">${UI.esc(dp.name)}</h3>
                </div>
                <span class="rounded-full bg-light-surface-container px-2 py-0.5 text-label-sm">${dp.assignedMembers} members</span>
              </div>
              <p class="text-body-sm text-light-on-surface-variant">${UI.esc(dp.description)}</p>
              <div class="text-body-sm pt-1"><strong>Preferences:</strong> ${UI.esc(dp.preferences)}</div>
              <div class="text-body-sm text-light-error"><strong>Restrictions:</strong> ${UI.esc(dp.restrictions)}</div>
              <div class="text-label-sm text-light-on-surface-variant"><strong>Instructions:</strong> ${UI.esc(dp.specialInstructions)}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      body = UI.dataTable({
        showPagination: false,
        rows: D.weeklyMenu,
        columns: [
          { label: 'Day', render: (r) => `<strong>${UI.esc(r.day)}</strong>` },
          { label: 'Breakfast', key: 'breakfast' },
          { label: 'Lunch', key: 'lunch' },
          { label: 'Evening Snacks', key: 'snacks' },
          { label: 'Dinner', key: 'dinner' }
        ]
      });
    }

    return `
      ${UI.pageHeader({
        title: 'Diet & Nutrition',
        description: 'Manage senior diet plans, allergies, weekly menus and daily meal consumption tracking.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Diet & Nutrition' }],
        actionsHtml: UI.btnPrimary({ label: 'Create Diet Plan', icon: 'restaurant_menu', onclick: "window.SCOperations.openDietPlanModal()" })
      })}

      ${UI.tabs({ items: tabs, activeId: state.dietTab, onChange: 'window.SCOperations.setDietTab' })}
      ${body}
    `;
  }

  function setDietTab(t) { state.dietTab = t; window.SCApp.refresh(); }

  function openDietPlanModal() {
    const UI = window.SCUI;
    UI.openModal({
      title: 'Create Diet Plan',
      bodyHtml: `
        <form id="diet-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.formInput({ id: 'dp-name', label: 'Diet Plan Name', required: true })}
          ${UI.selectInput({ id: 'dp-type', label: 'Diet Type', options: ['Regular', 'Diabetic', 'Low Sodium', 'Soft Food', 'Liquid Diet', 'Customized'] })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'dp-desc', label: 'Description', rows: 2 })}</div>
          ${UI.formInput({ id: 'dp-pref', label: 'Food Preferences' })}
          ${UI.formInput({ id: 'dp-allergy', label: 'Food Allergies' })}
          ${UI.formInput({ id: 'dp-rest', label: 'Dietary Restrictions' })}
          ${UI.formInput({ id: 'dp-inst', label: 'Special Instructions' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Diet Plan', icon: 'save', onclick: 'window.SCOperations.saveDietPlan()' })}
      `
    });
  }

  function saveDietPlan() {
    const D = window.SCData;
    const form = document.getElementById('diet-form');
    if (!form.reportValidity()) return;
    D.dietPlans.unshift({
      id: 'DPL-' + (D.dietPlans.length + 1),
      name: document.getElementById('dp-name').value.trim(),
      dietType: document.getElementById('dp-type').value,
      description: document.getElementById('dp-desc').value.trim(),
      preferences: document.getElementById('dp-pref').value.trim(),
      allergies: document.getElementById('dp-allergy').value.trim() || 'None',
      restrictions: document.getElementById('dp-rest').value.trim(),
      specialInstructions: document.getElementById('dp-inst').value.trim(),
      assignedMembers: 0
    });
    state.dietTab = 'Diet Plans';
    window.SCUI.closeModal();
    window.SCUI.toast('Created diet plan');
    window.SCApp.refresh();
  }

  function openRecordMealModal(mealId) {
    const UI = window.SCUI;
    const ml = window.SCData.mealTracking.find((x) => x.id === mealId);
    if (!ml) return;
    UI.openModal({
      title: `Record Meal Consumption — ${ml.memberName}`,
      subtitle: `${ml.category}: ${ml.menuItem}`,
      bodyHtml: `
        <form id="meal-rec-form" class="flex flex-col gap-gutter-md">
          ${UI.selectInput({ id: 'mr-status', label: 'Consumption Status', options: ['Consumed (Full)', 'Consumed (Partial)', 'Refused / Skipped'] })}
          ${UI.formInput({ id: 'mr-time', label: 'Served Time', type: 'time', value: '13:00', required: true })}
          ${UI.textArea({ id: 'mr-remarks', label: 'Caregiver Remarks', placeholder: 'Appetite, hydration, swallow comfort...' })}
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Save Meal Log', icon: 'check', onclick: `window.SCOperations.confirmRecordMeal('${UI.esc(mealId)}')` })}
      `
    });
  }

  function confirmRecordMeal(mealId) {
    const ml = window.SCData.mealTracking.find((x) => x.id === mealId);
    if (!ml) return;
    ml.status = document.getElementById('mr-status').value;
    ml.servedTime = document.getElementById('mr-time').value;
    ml.caregiverRemarks = document.getElementById('mr-remarks').value.trim();
    window.SCUI.closeModal();
    window.SCUI.toast(`Recorded meal for ${ml.memberName}`);
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 12: ROOM & BED MANAGEMENT (Replaces / Adapts IPD)
   * ========================================================= */
  function renderRooms() {
    const D = window.SCData;
    const UI = window.SCUI;

    const allBeds = D.rooms.flatMap((r) => r.beds.map((b) => ({ ...b, roomNo: r.roomNo, roomType: r.roomType, usageType: r.usageType, floor: r.floor })));
    const filteredRooms = D.rooms.filter((r) => !state.roomFilter || r.usageType === state.roomFilter || r.roomType === state.roomFilter);

    const tabs = [
      { id: 'Visual Map', label: 'Room & Bed Map', count: D.rooms.length },
      { id: 'Bed Listing', label: 'All Beds Table', count: allBeds.length }
    ];

    const visualMap = `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
        ${filteredRooms.map((r) => `
          <div class="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="font-headline text-headline-sm text-light-on-surface">${UI.esc(r.roomNo)}</h3>
                  <span class="rounded bg-light-surface-container px-2 py-0.5 font-label text-[11px]">${UI.esc(r.roomType)}</span>
                </div>
                <div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.floor)} · <strong>${UI.esc(r.usageType)}</strong></div>
              </div>
              ${UI.statusBadge(r.status)}
            </div>
            <p class="text-body-sm text-light-on-surface-variant">${UI.esc(r.description)}</p>
            <div class="flex flex-col gap-2">
              ${r.beds.map((b) => `
                <div class="rounded border border-light-outline-variant p-2.5 bg-light-surface-container-low/50 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-mono text-mono-sm font-medium">${UI.esc(b.bedNo)} ${b.occupantName ? `— <span class="font-body text-light-on-surface">${UI.esc(b.occupantName)}</span>` : ''}</div>
                    <div class="text-[11px] text-light-on-surface-variant">${b.accommodationType ? `${UI.esc(b.accommodationType)} · Since ${UI.esc(b.allocationDate)}` : (b.remarks || 'Ready for allocation')}</div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    ${UI.statusBadge(b.status)}
                    ${b.status === 'Available' ? `<button type="button" onclick="window.SCOperations.openAllocateBedModal('${UI.esc(r.roomNo)}', '${UI.esc(b.bedNo)}')" class="px-2 py-1 rounded bg-light-primary text-light-on-primary text-[11px]">Allocate</button>` : ''}
                    ${b.status === 'Occupied' ? `<button type="button" onclick="window.SCOperations.checkoutBed('${UI.esc(r.roomNo)}', '${UI.esc(b.bedNo)}')" class="px-2 py-1 rounded border border-light-outline-variant text-[11px] hover:bg-white">Check-out</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    const bedTable = UI.dataTable({
      rows: allBeds,
      columns: [
        { label: 'Room / Bed', render: (r) => `<span class="font-mono font-medium">${UI.esc(r.bedNo)}</span> <span class="text-label-sm text-light-on-surface-variant">(${UI.esc(r.roomType)})</span>` },
        { label: 'Zone', key: 'usageType' },
        { label: 'Member / Occupant', render: (r) => r.occupantName ? `<div>${UI.esc(r.occupantName)}</div><div class="font-mono text-[11px] text-light-on-surface-variant">${UI.esc(r.occupantContactId)}</div>` : '—' },
        { label: 'Accommodation Type', render: (r) => UI.esc(r.accommodationType || '—') },
        { label: 'Allocation / Check-out', render: (r) => r.allocationDate ? `${r.allocationDate}${r.expectedCheckOut ? ` → ${r.expectedCheckOut}` : ''}` : '—' },
        { label: 'Bed Status', render: (r) => UI.statusBadge(r.status) }
      ]
    });

    return `
      ${UI.pageHeader({
        title: 'Room & Bed Management',
        description: 'Adapted from Ping IPD for temporary Day-Care resting beds and Residential accommodation.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Room & Bed Management' }],
        actionsHtml: `
          ${UI.btnSecondary({ label: 'Add Room', icon: 'meeting_room', onclick: "window.SCOperations.openAddRoomModal()" })}
          ${UI.btnPrimary({ label: 'Allocate Bed', icon: 'bed', onclick: "window.SCOperations.openAllocateBedModal()" })}
        `
      })}

      <div class="rounded-md bg-light-primary-container/50 border border-violet-200 px-gutter-lg py-gutter-sm text-body-sm text-light-on-surface flex items-center gap-2">
        <span class="material-symbols-outlined text-[18px] text-light-primary">info</span>
        <span><strong>Day-Care Policy:</strong> Day-care members do not require permanent room allocation. Ground Floor R-101 provides temporary resting beds, while Floors 1 &amp; 2 handle overnight and permanent residential accommodation.</span>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        ${UI.tabs({ items: tabs, activeId: state.roomTab, onChange: 'window.SCOperations.setRoomTab' })}
        <select onchange="window.SCOperations.setRoomFilter(this.value)" class="rounded border border-light-outline-variant py-1.5 pl-3 pr-8 text-body-sm bg-light-surface-container-lowest">
          <option value="">All Zones &amp; Room Types</option>
          <option value="Day Care Resting Zone" ${state.roomFilter === 'Day Care Resting Zone' ? 'selected' : ''}>Day Care Resting Zone</option>
          <option value="Residential Wing" ${state.roomFilter === 'Residential Wing' ? 'selected' : ''}>Residential Wing</option>
          <option value="Single" ${state.roomFilter === 'Single' ? 'selected' : ''}>Single</option>
          <option value="Double" ${state.roomFilter === 'Double' ? 'selected' : ''}>Double</option>
          <option value="Shared" ${state.roomFilter === 'Shared' ? 'selected' : ''}>Shared</option>
        </select>
      </div>

      ${state.roomTab === 'Visual Map' ? visualMap : bedTable}
    `;
  }

  function setRoomTab(t) { state.roomTab = t; window.SCApp.refresh(); }
  function setRoomFilter(v) { state.roomFilter = v; window.SCApp.refresh(); }

  function openAddRoomModal() {
    const UI = window.SCUI;
    UI.openModal({
      title: 'Add Room',
      bodyHtml: `
        <form id="room-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.formInput({ id: 'rf-no', label: 'Room Number', required: true, placeholder: 'e.g., R-206' })}
          ${UI.selectInput({ id: 'rf-type', label: 'Room Type', options: ['Single', 'Double', 'Shared'] })}
          ${UI.formInput({ id: 'rf-floor', label: 'Floor', value: '2nd Floor', required: true })}
          ${UI.formInput({ id: 'rf-cap', label: 'Capacity (Beds)', type: 'number', min: 1, max: 6, value: 2, required: true })}
          ${UI.selectInput({ id: 'rf-usage', label: 'Usage Zone', options: ['Residential Wing', 'Day Care Resting Zone'] })}
          ${UI.selectInput({ id: 'rf-status', label: 'Status', options: ['Active', 'Inactive'] })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'rf-fac', label: 'Facilities (comma-separated)', value: 'Attached Bath, Nurse Call' })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'rf-desc', label: 'Description', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Create Room', icon: 'save', onclick: 'window.SCOperations.saveRoom()' })}
      `
    });
  }

  function saveRoom() {
    const D = window.SCData;
    const form = document.getElementById('room-form');
    if (!form.reportValidity()) return;
    const roomNo = document.getElementById('rf-no').value.trim();
    const cap = Number(document.getElementById('rf-cap').value || 1);
    const beds = Array.from({ length: cap }, (_, i) => ({
      bedNo: `${roomNo}-${String.fromCharCode(65 + i)}`,
      status: 'Available',
      occupantContactId: '',
      occupantName: '',
      accommodationType: '',
      allocationDate: '',
      expectedCheckOut: '',
      remarks: ''
    }));
    D.rooms.push({
      roomNo,
      roomType: document.getElementById('rf-type').value,
      usageType: document.getElementById('rf-usage').value,
      floor: document.getElementById('rf-floor').value.trim(),
      capacity: cap,
      facilities: document.getElementById('rf-fac').value.split(',').map((s) => s.trim()).filter(Boolean),
      description: document.getElementById('rf-desc').value.trim(),
      status: document.getElementById('rf-status').value,
      beds
    });
    window.SCUI.closeModal();
    window.SCUI.toast(`Added room ${roomNo} with ${cap} bed(s)`);
    window.SCApp.refresh();
  }

  function openAllocateBedModal(preRoom = '', preBed = '') {
    const D = window.SCData;
    const UI = window.SCUI;
    const availBeds = [];
    D.rooms.forEach((r) => r.beds.forEach((b) => { if (b.status === 'Available') availBeds.push({ value: `${r.roomNo}::${b.bedNo}`, label: `${b.bedNo} (${r.roomType} · ${r.usageType})` }); }));
    if (!availBeds.length) return UI.toast('No available beds right now', 'warning');

    UI.openModal({
      title: 'Allocate Bed / Residential Check-in',
      subtitle: 'Supports temporary Day-Care resting beds and Residential accommodation.',
      bodyHtml: `
        <form id="bed-alloc-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ba-mem', label: 'Select Existing Member', options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name} (${m.memberType})` })), required: true })}</div>
          <div class="sm:col-span-2">${UI.selectInput({ id: 'ba-bed', label: 'Select Room & Bed', value: preRoom && preBed ? `${preRoom}::${preBed}` : availBeds[0].value, options: availBeds, required: true })}</div>
          ${UI.selectInput({ id: 'ba-type', label: 'Accommodation Type', options: ['Temporary Day Resting', 'Overnight / Short Stay', 'Permanent Residential'] })}
          ${UI.datePicker({ id: 'ba-date', label: 'Allocation Date', value: D.TODAY, required: true })}
          ${UI.datePicker({ id: 'ba-out', label: 'Expected Check-out (Optional)', value: '' })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'ba-rem', label: 'Remarks', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Confirm Allocation', icon: 'bed', onclick: 'window.SCOperations.saveBedAllocation()' })}
      `
    });
  }

  function saveBedAllocation() {
    const D = window.SCData;
    const contactId = document.getElementById('ba-mem').value;
    const m = D.getMemberByContactId(contactId);
    const [roomNo, bedNo] = document.getElementById('ba-bed').value.split('::');
    const room = D.rooms.find((r) => r.roomNo === roomNo);
    const bed = room?.beds.find((b) => b.bedNo === bedNo);
    if (!bed) return;
    bed.status = 'Occupied';
    bed.occupantContactId = contactId;
    bed.occupantName = m ? m.name : contactId;
    bed.accommodationType = document.getElementById('ba-type').value;
    bed.allocationDate = document.getElementById('ba-date').value;
    bed.expectedCheckOut = document.getElementById('ba-out').value;
    bed.remarks = document.getElementById('ba-rem').value.trim();
    window.SCUI.closeModal();
    window.SCUI.toast(`Allocated ${bedNo} to ${bed.occupantName}`);
    window.SCApp.refresh();
  }

  function checkoutBed(roomNo, bedNo) {
    const room = window.SCData.rooms.find((r) => r.roomNo === roomNo);
    const bed = room?.beds.find((b) => b.bedNo === bedNo);
    if (!bed) return;
    window.SCUI.confirmDialog({
      title: `Check-out Bed ${bedNo}`,
      message: `Mark ${bed.occupantName} as checked out and release ${bedNo} as Available?`,
      confirmLabel: 'Confirm Check-out',
      onConfirm: () => {
        bed.status = 'Available';
        bed.occupantContactId = '';
        bed.occupantName = '';
        bed.accommodationType = '';
        bed.allocationDate = '';
        bed.expectedCheckOut = '';
        bed.remarks = 'Released & sanitized';
        window.SCUI.toast(`${bedNo} is now Available`);
        window.SCApp.refresh();
      }
    });
  }

  /* =========================================================
   * MODULE 13: VISITOR MANAGEMENT
   * ========================================================= */
  function renderVisitors() {
    const D = window.SCData;
    const UI = window.SCUI;

    const tabs = [
      { id: 'All', label: 'All Visitors', count: D.visitors.length },
      { id: 'Currently Visiting', label: 'Currently Visiting', count: D.visitors.filter((v) => v.status === 'Currently Visiting').length },
      { id: 'Checked Out', label: 'Visitor History', count: D.visitors.filter((v) => v.status === 'Checked Out').length }
    ];

    const filtered = D.visitors.filter((v) => {
      const q = state.visSearch.trim().toLowerCase();
      const matchQ = !q || `${v.visitorName} ${v.memberName} ${v.mobile} ${v.purpose}`.toLowerCase().includes(q);
      const matchDate = !state.visDate || v.entryDate === state.visDate;
      const matchTab = state.visTab === 'All' || v.status === state.visTab;
      return matchQ && matchDate && matchTab;
    });

    const columns = [
      { label: 'Visitor Name', render: (r) => `<div class="font-medium">${UI.esc(r.visitorName)}</div><div class="text-label-sm text-light-on-surface-variant tabular-nums">${UI.esc(r.mobile)}</div>` },
      { label: 'Relationship', key: 'relationship' },
      { label: 'Senior Care Member', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Purpose of Visit', key: 'purpose' },
      { label: 'Entry / Exit', render: (r) => `<div class="tabular-nums">${UI.esc(r.entryDate)} · In ${UI.esc(r.entryTime)}</div><div class="text-label-sm text-light-on-surface-variant tabular-nums">${r.exitTime ? `Out ${UI.esc(r.exitTime)}` : 'On premises'}</div>` },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => r.status === 'Currently Visiting'
          ? `<button type="button" onclick="window.SCOperations.checkOutVisitor('${UI.esc(r.id)}')" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Check-out</button>`
          : `<span class="text-label-sm text-light-on-surface-variant">—</span>`
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Visitor Management',
        description: 'Register family & guest check-ins, track active visitors and maintain member-wise visit logs.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Visitor Management' }],
        actionsHtml: UI.btnPrimary({ label: 'Register Visitor Check-in', icon: 'badge', onclick: "window.SCOperations.openVisitorModal()" })
      })}

      ${UI.tabs({ items: tabs, activeId: state.visTab, onChange: 'window.SCOperations.setVisTab' })}

      ${UI.searchFilterBar({
        id: 'vis-filter-bar',
        searchId: 'vis-search-input',
        placeholder: 'Search visitor name, member, mobile or purpose...',
        searchValue: state.visSearch,
        rightLabel: `${filtered.length} visits`,
        filters: [{ id: 'vis-date-filter', type: 'date', label: 'Entry Date', value: state.visDate }]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindVisitorEvents() {
    const s = document.getElementById('vis-search-input');
    const d = document.getElementById('vis-date-filter');
    if (s) s.addEventListener('input', (e) => { state.visSearch = e.target.value; window.SCApp.refresh({ focusId: 'vis-search-input' }); });
    if (d) d.addEventListener('change', (e) => { state.visDate = e.target.value; window.SCApp.refresh(); });
  }

  function setVisTab(t) { state.visTab = t; window.SCApp.refresh(); }

  function checkOutVisitor(visId) {
    const v = window.SCData.visitors.find((x) => x.id === visId);
    if (!v) return;
    v.status = 'Checked Out';
    v.exitTime = '15:10';
    window.SCUI.toast(`Checked out visitor ${v.visitorName}`);
    window.SCApp.refresh();
  }

  function openVisitorModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Visitor Registration & Check-in',
      bodyHtml: `
        <form id="vis-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.formInput({ id: 'vf-name', label: 'Visitor Name', required: true })}
          ${UI.formInput({ id: 'vf-mob', label: 'Mobile Number', required: true })}
          ${UI.formInput({ id: 'vf-rel', label: 'Relationship', required: true, placeholder: 'Son, Daughter, Friend...' })}
          ${UI.selectInput({ id: 'vf-mem', label: 'Senior Care Member', options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}
          <div class="sm:col-span-2">${UI.formInput({ id: 'vf-purpose', label: 'Purpose of Visit', required: true })}</div>
          ${UI.datePicker({ id: 'vf-date', label: 'Entry Date', value: D.TODAY, required: true })}
          ${UI.formInput({ id: 'vf-time', label: 'Entry Time', type: 'time', value: '14:45', required: true })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'vf-rem', label: 'Remarks', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Check-in Visitor', icon: 'how_to_reg', onclick: 'window.SCOperations.saveVisitor()' })}
      `
    });
  }

  function saveVisitor() {
    const D = window.SCData;
    const form = document.getElementById('vis-form');
    if (!form.reportValidity()) return;
    const contactId = document.getElementById('vf-mem').value;
    const m = D.getMemberByContactId(contactId);
    D.visitors.unshift({
      id: 'VIS-' + (D.visitors.length + 1),
      visitorName: document.getElementById('vf-name').value.trim(),
      mobile: document.getElementById('vf-mob').value.trim(),
      relationship: document.getElementById('vf-rel').value.trim(),
      contactId,
      memberName: m ? m.name : contactId,
      purpose: document.getElementById('vf-purpose').value.trim(),
      entryDate: document.getElementById('vf-date').value,
      entryTime: document.getElementById('vf-time').value,
      exitTime: '',
      status: 'Currently Visiting',
      remarks: document.getElementById('vf-rem').value.trim()
    });
    window.SCUI.closeModal();
    window.SCUI.toast('Visitor checked in');
    window.SCApp.refresh();
  }

  /* =========================================================
   * MODULE 14: INCIDENT MANAGEMENT
   * ========================================================= */
  function renderIncidents() {
    const D = window.SCData;
    const UI = window.SCUI;

    const filtered = D.incidents.filter((i) => {
      const q = state.incSearch.trim().toLowerCase();
      const matchQ = !q || `${i.id} ${i.memberName} ${i.incidentType} ${i.location}`.toLowerCase().includes(q);
      const matchStatus = !state.incStatus || i.status === state.incStatus;
      return matchQ && matchStatus;
    });

    const columns = [
      { label: 'Incident ID', render: (r) => `<span class="font-mono text-mono-sm font-medium">${UI.esc(r.id)}</span>` },
      { label: 'Member', render: (r) => `<button type="button" onclick="window.SCMembers.openMemberProfile('${UI.esc(r.contactId)}')" class="font-medium text-light-primary hover:underline text-left">${UI.esc(r.memberName)}</button>` },
      { label: 'Type', key: 'incidentType' },
      { label: 'Severity', render: (r) => UI.statusBadge(r.severity) },
      { label: 'Date & Location', render: (r) => `<div class="tabular-nums">${UI.esc(r.date)} ${UI.esc(r.time)}</div><div class="text-label-sm text-light-on-surface-variant">${UI.esc(r.location)}</div>` },
      { label: 'Notifications', render: (r) => `<div class="text-label-sm">Doctor: <strong>${r.doctorInformed ? 'Yes' : 'No'}</strong> · Family: <strong>${r.familyInformed ? 'Yes' : 'No'}</strong></div>` },
      { label: 'Resolution Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `<button type="button" onclick="window.SCOperations.openIncidentDrawer('${UI.esc(r.id)}')" class="px-2.5 py-1 rounded bg-light-primary-container text-light-primary font-medium text-label-sm">Details &amp; Follow-up</button>`
      }
    ];

    return `
      ${UI.pageHeader({
        title: 'Incident Management',
        description: 'Log falls, medical emergencies and safety events with structured follow-up & family escalation.',
        crumbs: [{ label: 'Senior Care', href: '#dashboard' }, { label: 'Operations' }, { label: 'Incident Management' }],
        actionsHtml: UI.btnPrimary({ label: 'Register Incident', icon: 'report_problem', onclick: "window.SCOperations.openIncidentModal()" })
      })}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        ${UI.kpiCard({ title: 'Total Incidents Logged', value: D.incidents.length, icon: 'summarize', tone: 'primary' })}
        ${UI.kpiCard({ title: 'Follow-up Required', value: D.incidents.filter((i) => i.status === 'Follow-up Required').length, icon: 'notification_important', tone: 'warning' })}
        ${UI.kpiCard({ title: 'Under Investigation', value: D.incidents.filter((i) => i.status === 'Under Investigation').length, icon: 'policy', tone: 'info' })}
        ${UI.kpiCard({ title: 'Resolved', value: D.incidents.filter((i) => i.status === 'Resolved').length, icon: 'verified', tone: 'success' })}
      </div>

      ${UI.searchFilterBar({
        id: 'inc-filter-bar',
        searchId: 'inc-search-input',
        placeholder: 'Search incident ID, member, type or location...',
        searchValue: state.incSearch,
        rightLabel: `${filtered.length} incidents`,
        filters: [{ id: 'inc-status-filter', label: 'Status', value: state.incStatus, options: [{ value: '', label: 'All statuses' }, 'Reported', 'Under Investigation', 'Follow-up Required', 'Resolved'] }]
      })}

      ${UI.dataTable({ columns, rows: filtered })}
    `;
  }

  function bindIncidentEvents() {
    const s = document.getElementById('inc-search-input');
    const st = document.getElementById('inc-status-filter');
    if (s) s.addEventListener('input', (e) => { state.incSearch = e.target.value; window.SCApp.refresh({ focusId: 'inc-search-input' }); });
    if (st) st.addEventListener('change', (e) => { state.incStatus = e.target.value; window.SCApp.refresh(); });
  }

  function openIncidentModal() {
    const D = window.SCData;
    const UI = window.SCUI;
    UI.openModal({
      title: 'Register Incident Report',
      bodyHtml: `
        <form id="inc-form" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${UI.selectInput({ id: 'if-mem', label: 'Member', options: D.members.map((m) => ({ value: m.contactId, label: `${m.contactId} — ${m.name}` })), required: true })}
          ${UI.selectInput({ id: 'if-type', label: 'Incident Type', options: ['Fall', 'Injury', 'Sudden Illness', 'Medical Emergency', 'Missing Member', 'Other'] })}
          ${UI.selectInput({ id: 'if-sev', label: 'Severity', options: ['Low', 'Medium', 'High'] })}
          ${UI.formInput({ id: 'if-loc', label: 'Location', required: true, placeholder: 'e.g., Courtyard, Room 201' })}
          ${UI.datePicker({ id: 'if-date', label: 'Date', value: D.TODAY, required: true })}
          ${UI.formInput({ id: 'if-time', label: 'Time', type: 'time', value: '14:30', required: true })}
          <div class="sm:col-span-2">${UI.textArea({ id: 'if-desc', label: 'Incident Description', required: true, rows: 2 })}</div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'if-action', label: 'Immediate Action Taken', required: true, rows: 2 })}</div>
          ${UI.formInput({ id: 'if-staff', label: 'Staff Involved', value: 'Anjali Kulkarni' })}
          ${UI.selectInput({ id: 'if-status', label: 'Resolution Status', options: ['Reported', 'Under Investigation', 'Follow-up Required', 'Resolved'] })}
          <div class="sm:col-span-2 flex flex-wrap gap-6 pt-1">
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="if-doc" type="checkbox" checked class="rounded border-light-outline text-light-primary" /> Doctor Informed</label>
            <label class="inline-flex items-center gap-2 text-body-sm"><input id="if-fam" type="checkbox" checked class="rounded border-light-outline text-light-primary" /> Family Informed</label>
          </div>
          <div class="sm:col-span-2">${UI.textArea({ id: 'if-followup', label: 'Follow-up Details', rows: 2 })}</div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: 'Submit Incident Report', icon: 'save', onclick: 'window.SCOperations.saveIncident()' })}
      `
    });
  }

  function saveIncident() {
    const D = window.SCData;
    const form = document.getElementById('inc-form');
    if (!form.reportValidity()) return;
    const contactId = document.getElementById('if-mem').value;
    const m = D.getMemberByContactId(contactId);
    D.incidents.unshift({
      id: 'INC-' + (101 + D.incidents.length),
      contactId,
      memberName: m ? m.name : contactId,
      incidentType: document.getElementById('if-type').value,
      severity: document.getElementById('if-sev').value,
      date: document.getElementById('if-date').value,
      time: document.getElementById('if-time').value,
      location: document.getElementById('if-loc').value.trim(),
      description: document.getElementById('if-desc').value.trim(),
      immediateAction: document.getElementById('if-action').value.trim(),
      staffInvolved: document.getElementById('if-staff').value.trim(),
      doctorInformed: document.getElementById('if-doc').checked,
      familyInformed: document.getElementById('if-fam').checked,
      followUpDetails: document.getElementById('if-followup').value.trim(),
      status: document.getElementById('if-status').value
    });
    window.SCUI.closeModal();
    window.SCUI.toast('Incident logged');
    window.SCApp.refresh();
  }

  function openIncidentDrawer(incId) {
    const UI = window.SCUI;
    const inc = window.SCData.incidents.find((i) => i.id === incId);
    if (!inc) return;
    UI.openDrawer({
      title: `Incident ${inc.id} — ${inc.incidentType}`,
      subtitle: `${inc.memberName} (${inc.contactId}) · ${inc.date} at ${inc.time}`,
      bodyHtml: `
        <div class="flex flex-col gap-gutter-md text-body-sm">
          <div class="flex items-center gap-2">${UI.statusBadge(inc.severity)} ${UI.statusBadge(inc.status)} <span class="text-light-on-surface-variant">Location: ${UI.esc(inc.location)}</span></div>
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm uppercase text-light-on-surface-variant mb-1">Description</div>${UI.esc(inc.description)}</div>
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm uppercase text-light-on-surface-variant mb-1">Immediate Action Taken</div>${UI.esc(inc.immediateAction)}</div>
          <div class="rounded border border-light-outline-variant p-3"><div class="text-label-sm uppercase text-light-on-surface-variant mb-1">Staff &amp; Escalations</div>Staff: ${UI.esc(inc.staffInvolved)} · Doctor Informed: <strong>${inc.doctorInformed ? 'Yes' : 'No'}</strong> · Family Informed: <strong>${inc.familyInformed ? 'Yes' : 'No'}</strong></div>
          <form id="inc-update-form" class="flex flex-col gap-gutter-md pt-2 border-t border-light-outline-variant">
            ${UI.selectInput({ id: 'iu-status', label: 'Update Resolution Status', value: inc.status, options: ['Reported', 'Under Investigation', 'Follow-up Required', 'Resolved'] })}
            ${UI.textArea({ id: 'iu-followup', label: 'Follow-up Details & Resolution Notes', value: inc.followUpDetails, rows: 3 })}
          </form>
        </div>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Close', onclick: 'window.SCUI.closeDrawer()' })}
        ${UI.btnPrimary({ label: 'Update Incident', icon: 'save', onclick: `window.SCOperations.updateIncident('${UI.esc(inc.id)}')` })}
      `
    });
  }

  function updateIncident(incId) {
    const inc = window.SCData.incidents.find((i) => i.id === incId);
    if (!inc) return;
    inc.status = document.getElementById('iu-status').value;
    inc.followUpDetails = document.getElementById('iu-followup').value.trim();
    window.SCUI.closeDrawer();
    window.SCUI.toast(`Updated ${inc.id} (${inc.status})`);
    window.SCApp.refresh();
  }

  function navigateCare(tab = 'Daily Tasks') {
    state.careTab = tab;
    window.location.hash = '#care-management';
    window.SCApp.refresh();
  }

  return {
    renderActivities, bindActivitiesEvents, setActMainTab, setActView, jumpActDate, goActToday, stepActDate, syncTodayRollover, changeActivityStatus,
    openActivityModal, saveActivity, openRescheduleModal, confirmReschedule,
    openActivityDetailsDrawer, notifyActivityParticipants, openActivityAttendanceDrawer,
    toggleActivityRegistration, toggleActivityAttendance,
    renderCareManagement, bindCareEvents, setCareTab, openCareRequirementsModal, saveCareRequirements, openCareTaskModal, saveCareTask, quickUpdateCareStatus, openCompleteTaskModal, confirmCompleteTask, navigateCare,
    renderDiet, setDietTab, openDietPlanModal, saveDietPlan, openRecordMealModal, confirmRecordMeal,
    renderRooms, setRoomTab, setRoomFilter, openAddRoomModal, saveRoom, openAllocateBedModal, saveBedAllocation, checkoutBed,
    renderVisitors, bindVisitorEvents, setVisTab, checkOutVisitor, openVisitorModal, saveVisitor,
    renderIncidents, bindIncidentEvents, openIncidentModal, saveIncident, openIncidentDrawer, updateIncident
  };
})();
