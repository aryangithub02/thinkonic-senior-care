/**
 * ENGAGEMENT — GREETINGS MODULE (#greetings)
 * Matches Thinkonic Ping Greetings UI (Birthdays | Anniversaries segmented toggle + Jan..Dec month selector)
 * while integrating Senior Care Contacts, Feb 29 leap-day observance, year-boundary upcoming calculation,
 * duplicate prevention, event history, and reason-logged deletion.
 */
window.SCGreetings = (function () {
  const MONTHS = [
    { num: 1, short: 'Jan', full: 'January' },
    { num: 2, short: 'Feb', full: 'February' },
    { num: 3, short: 'Mar', full: 'March' },
    { num: 4, short: 'Apr', full: 'April' },
    { num: 5, short: 'May', full: 'May' },
    { num: 6, short: 'Jun', full: 'June' },
    { num: 7, short: 'Jul', full: 'July' },
    { num: 8, short: 'Aug', full: 'August' },
    { num: 9, short: 'Sep', full: 'September' },
    { num: 10, short: 'Oct', full: 'October' },
    { num: 11, short: 'Nov', full: 'November' },
    { num: 12, short: 'Dec', full: 'December' }
  ];

  function getCurrentMonthNum() {
    const parts = String(window.SCData?.TODAY || '').split('-');
    const m = Number(parts[1]);
    return m >= 1 && m <= 12 ? m : (new Date().getMonth() + 1);
  }

  const state = {
    eventTab: 'Birthday', // 'Birthday' | 'Anniversary'
    viewScope: 'month',   // 'month' | 'upcoming' | 'all'
    selectedMonth: getCurrentMonthNum(),
    rangeDays: 30,        // 7 | 15 | 30 when viewScope === 'upcoming'
    search: '',
    contactTypeFilter: '',
    statusFilter: '',
    page: 1,
    pageSize: 10
  };

  function parseYMD(str) {
    if (!str || typeof str !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { year, month, day };
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  function buildOccurrenceDate(year, month, day) {
    const isFeb29Adjusted = month === 2 && day === 29 && !isLeapYear(year);
    const resolvedDay = isFeb29Adjusted ? 28 : day;
    const dt = new Date(year, month - 1, resolvedDay);
    dt.setHours(0, 0, 0, 0);
    return { date: dt, isFeb29Adjusted };
  }

  function diffCalendarDays(fromDt, toDt) {
    const ms = 24 * 60 * 60 * 1000;
    const utcFrom = Date.UTC(fromDt.getFullYear(), fromDt.getMonth(), fromDt.getDate());
    const utcTo = Date.UTC(toDt.getFullYear(), toDt.getMonth(), toDt.getDate());
    return Math.round((utcTo - utcFrom) / ms);
  }

  function resolveContactType(contact) {
    if (!contact) return 'Other Contact';
    const D = window.SCData;
    const member = D.getMemberByContactId(contact.contactId);
    const cats = Array.isArray(contact.categories) ? contact.categories : [];
    if (member || cats.includes('Senior Citizen')) return 'Member';
    if (cats.includes('Family Member') || cats.includes('Guardian')) return 'Family Member';
    return 'Other Contact';
  }

  function formatOrdinal(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num <= 0) return '—';
    const mod100 = num % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
    const last = num % 10;
    const suffix = last === 1 ? 'st' : last === 2 ? 'nd' : last === 3 ? 'rd' : 'th';
    return `${num}${suffix}`;
  }

  function enrichGreeting(g) {
    const D = window.SCData;
    const contact = D.contacts.find((c) => c.contactId === g.contactId) || null;
    const member = contact ? D.getMemberByContactId(contact.contactId) : null;
    const contactType = resolveContactType(contact);
    const parsed = parseYMD(g.eventDate);
    const todayParsed = parseYMD(D.TODAY);
    const todayDt = todayParsed
      ? new Date(todayParsed.year, todayParsed.month - 1, todayParsed.day)
      : new Date();
    todayDt.setHours(0, 0, 0, 0);
    const todayYear = todayDt.getFullYear();

    if (!parsed) {
      return {
        ...g,
        contact,
        member,
        personName: contact ? contact.name : 'Unknown Contact',
        phoneNumber: contact ? contact.mobile : '—',
        contactType,
        eventMonth: null,
        eventDay: null,
        nextOccasion: '—',
        daysRemaining: 9999,
        status: 'Upcoming',
        ageOrYearsLabel: '—',
        isLeapDayEvent: false,
        leapObservedNote: ''
      };
    }

    const isLeapDayEvent = parsed.month === 2 && parsed.day === 29;
    const occThisYear = buildOccurrenceDate(todayYear, parsed.month, parsed.day);
    const celebratedThisYear = Array.isArray(g.celebratedYears) && g.celebratedYears.includes(todayYear);
    const diffThisYear = diffCalendarDays(todayDt, occThisYear.date);

    let nextOccObj;
    let daysRemaining;
    let status;
    let milestoneYear;

    if (diffThisYear === 0) {
      if (celebratedThisYear) {
        status = 'Completed';
        nextOccObj = buildOccurrenceDate(todayYear + 1, parsed.month, parsed.day);
        daysRemaining = diffCalendarDays(todayDt, nextOccObj.date);
      } else {
        status = 'Today';
        nextOccObj = occThisYear;
        daysRemaining = 0;
      }
      milestoneYear = todayYear;
    } else if (diffThisYear > 0) {
      nextOccObj = occThisYear;
      daysRemaining = diffThisYear;
      status = celebratedThisYear ? 'Completed' : 'Upcoming';
      milestoneYear = todayYear;
    } else {
      nextOccObj = buildOccurrenceDate(todayYear + 1, parsed.month, parsed.day);
      daysRemaining = diffCalendarDays(todayDt, nextOccObj.date);
      status = daysRemaining <= 30 ? 'Upcoming' : 'Completed';
      milestoneYear = status === 'Upcoming' ? todayYear + 1 : todayYear;
    }

    const nextOccasion = D.formatYMD(nextOccObj.date);
    const yearsCount = milestoneYear - parsed.year;
    let ageOrYearsLabel = '—';
    if (yearsCount >= 0 && parsed.year >= 1900) {
      if (g.eventType === 'Birthday') {
        ageOrYearsLabel = status === 'Upcoming' ? `Turning ${yearsCount} yrs` : `${yearsCount} yrs`;
      } else {
        ageOrYearsLabel = `${formatOrdinal(yearsCount)} Year`;
      }
    }

    const leapObservedNote = isLeapDayEvent && nextOccObj.isFeb29Adjusted
      ? `Feb 29 (observed Feb 28 in ${nextOccObj.date.getFullYear()})`
      : (isLeapDayEvent ? 'Feb 29 (Leap Day)' : '');

    return {
      ...g,
      contact,
      member,
      personName: contact ? contact.name : 'Unknown Contact',
      phoneNumber: contact ? contact.mobile : '—',
      contactType,
      careType: member?.careType || contact?.seniorMeta?.careType || '',
      eventMonth: parsed.month,
      eventDay: parsed.day,
      nextOccasion,
      daysRemaining,
      status,
      ageOrYearsLabel,
      isLeapDayEvent,
      leapObservedNote
    };
  }

  function formatDaysLabel(item) {
    if (item.status === 'Today') return 'Today!';
    if (item.daysRemaining === 1) return 'Tomorrow';
    return `In ${item.daysRemaining} days`;
  }

  function render() {
    const UI = window.SCUI;
    const canWrite = window.SCApp.canWrite('greetings');
    const all = window.SCData.greetings.map(enrichGreeting);

    const birthdays = all.filter((x) => x.eventType === 'Birthday');
    const anniversaries = all.filter((x) => x.eventType === 'Anniversary');

    const totalBirthdays = birthdays.length;
    const birthdaysToday = birthdays.filter((x) => x.status === 'Today').length;
    const upcomingBirthdays = birthdays.filter((x) => x.daysRemaining > 0 && x.daysRemaining <= state.rangeDays && x.status !== 'Completed').length;

    const totalAnniversaries = anniversaries.length;
    const anniversariesToday = anniversaries.filter((x) => x.status === 'Today').length;
    const upcomingAnniversaries = anniversaries.filter((x) => x.daysRemaining > 0 && x.daysRemaining <= state.rangeDays && x.status !== 'Completed').length;

    const activeMonthObj = MONTHS.find((m) => m.num === state.selectedMonth) || MONTHS[0];

    const filtered = all.filter((item) => {
      if (item.eventType !== state.eventTab) return false;
      if (state.viewScope === 'month' && item.eventMonth !== state.selectedMonth) return false;
      if (state.viewScope === 'upcoming' && !(item.status === 'Today' || (item.daysRemaining > 0 && item.daysRemaining <= state.rangeDays && item.status !== 'Completed'))) {
        return false;
      }
      const q = state.search.trim().toLowerCase();
      const matchQ = !q || `${item.personName} ${item.contactId} ${item.phoneNumber} ${item.anniversaryType || ''} ${item.notes || ''}`.toLowerCase().includes(q);
      const matchType = !state.contactTypeFilter || item.contactType === state.contactTypeFilter;
      const matchStatus = !state.statusFilter || item.status === state.statusFilter;
      return matchQ && matchType && matchStatus;
    }).sort((a, b) => {
      if (state.viewScope === 'month') {
        return (a.eventDay || 0) - (b.eventDay || 0) || a.personName.localeCompare(b.personName);
      }
      return a.daysRemaining - b.daysRemaining || a.personName.localeCompare(b.personName);
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const columns = [
      {
        label: 'Name',
        render: (r) => `
          <div class="flex flex-col">
            <button type="button" onclick="window.SCGreetings.openGreetingDrawer('${UI.esc(r.id)}')" class="text-left font-medium text-light-on-surface hover:text-light-primary hover:underline">${UI.esc(r.personName)}</button>
            <span class="font-mono text-label-sm text-light-on-surface-variant">${UI.esc(r.contactId)}${r.careType ? ` · ${UI.esc(r.careType)}` : ''}</span>
          </div>
        `
      },
      {
        label: 'Contact Type',
        render: (r) => `<span class="inline-flex items-center rounded bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-secondary-container whitespace-nowrap">${UI.esc(r.contactType)}</span>`
      },
      {
        label: 'Event Type',
        render: (r) => `
          <div class="flex flex-col">
            <span class="font-medium text-light-on-surface">${UI.esc(r.eventType)}</span>
            ${r.anniversaryType ? `<span class="text-label-sm text-light-on-surface-variant">${UI.esc(r.anniversaryType)}</span>` : ''}
          </div>
        `
      },
      {
        label: 'Event Date',
        render: (r) => `
          <div class="flex flex-col tabular-nums">
            <span>${UI.esc(r.eventDate)}</span>
            ${r.isLeapDayEvent ? '<span class="text-[11px] text-amber-700">Leap Day (Feb 29)</span>' : ''}
          </div>
        `
      },
      { label: 'Age / Years', render: (r) => `<span class="tabular-nums whitespace-nowrap">${UI.esc(r.ageOrYearsLabel)}</span>` },
      { label: 'Phone Number', render: (r) => `<span class="tabular-nums whitespace-nowrap">${UI.esc(r.phoneNumber)}</span>` },
      {
        label: 'Next Occasion',
        render: (r) => `
          <div class="flex flex-col tabular-nums whitespace-nowrap">
            <span class="font-medium">${UI.esc(r.nextOccasion)}</span>
            <span class="text-label-sm text-light-on-surface-variant">${UI.esc(formatDaysLabel(r))}</span>
          </div>
        `
      },
      { label: 'Status', render: (r) => UI.statusBadge(r.status) },
      {
        label: 'Actions',
        render: (r) => `
          <div class="flex items-center gap-1 whitespace-nowrap">
            <button type="button" onclick="window.SCGreetings.openGreetingDrawer('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">View</button>
            ${canWrite ? `
              <button type="button" onclick="window.SCGreetings.openGreetingModal('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-light-outline-variant text-label-sm hover:bg-light-surface-container-low">Edit</button>
              <button type="button" onclick="window.SCGreetings.deleteGreeting('${UI.esc(r.id)}')" class="px-2 py-1 rounded border border-red-200 text-light-error text-label-sm hover:bg-red-50">Delete</button>
            ` : ''}
          </div>
        `
      }
    ];

    const emptyEntityWord = state.eventTab === 'Birthday' ? 'birthdays' : 'anniversaries';
    const emptyScopeText = state.viewScope === 'month'
      ? `No ${emptyEntityWord} found for ${activeMonthObj.full}.`
      : state.viewScope === 'upcoming'
        ? `No upcoming ${emptyEntityWord} in the next ${state.rangeDays} days.`
        : `No ${emptyEntityWord} found.`;

    return `
      ${UI.pageHeader({
        title: 'Greetings',
        description: 'Upcoming birthdays and anniversaries for your contacts',
        actionsHtml: canWrite ? UI.btnPrimary({ label: 'Add Greeting', icon: 'add', onclick: 'window.SCGreetings.openGreetingModal()' }) : ''
      })}

      <!-- Thinkonic Reference Primary Control Bar: [ Birthdays | Anniversaries ] + [ Jan .. Dec ] -->
      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div class="flex flex-wrap items-center gap-gutter-lg">
          <div class="inline-flex rounded-md border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden shadow-xs" role="tablist" aria-label="Greeting Category">
            <button type="button" role="tab" aria-selected="${state.eventTab === 'Birthday'}"
              onclick="window.SCGreetings.setEventTab('Birthday')"
              class="px-4 py-2 font-label text-label-lg font-medium transition-colors ${state.eventTab === 'Birthday' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface hover:bg-light-surface-container-low'}">
              Birthdays
            </button>
            <button type="button" role="tab" aria-selected="${state.eventTab === 'Anniversary'}"
              onclick="window.SCGreetings.setEventTab('Anniversary')"
              class="px-4 py-2 font-label text-label-lg font-medium border-l border-light-outline-variant transition-colors ${state.eventTab === 'Anniversary' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface hover:bg-light-surface-container-low'}">
              Anniversaries
            </button>
          </div>

          <nav aria-label="Months" class="flex flex-wrap items-center gap-1">
            ${MONTHS.map((m) => {
              const isSelected = state.viewScope === 'month' && state.selectedMonth === m.num;
              return `
                <button type="button" onclick="window.SCGreetings.setMonth(${m.num})"
                  class="px-2.5 py-1.5 rounded font-label text-body-sm transition-colors ${isSelected ? 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-semibold shadow-xs' : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'}">
                  ${m.short}
                </button>
              `;
            }).join('')}
          </nav>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" onclick="window.SCGreetings.setUpcomingScope(7)"
            class="px-2.5 py-1.5 rounded border font-label text-label-sm transition-colors ${state.viewScope === 'upcoming' && state.rangeDays === 7 ? 'bg-light-primary-container border-light-primary/40 text-light-on-primary-container font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
            Next 7d
          </button>
          <button type="button" onclick="window.SCGreetings.setUpcomingScope(15)"
            class="px-2.5 py-1.5 rounded border font-label text-label-sm transition-colors ${state.viewScope === 'upcoming' && state.rangeDays === 15 ? 'bg-light-primary-container border-light-primary/40 text-light-on-primary-container font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
            Next 15d
          </button>
          <button type="button" onclick="window.SCGreetings.setUpcomingScope(30)"
            class="px-2.5 py-1.5 rounded border font-label text-label-sm transition-colors ${state.viewScope === 'upcoming' && state.rangeDays === 30 ? 'bg-light-primary-container border-light-primary/40 text-light-on-primary-container font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
            Next 30d
          </button>
          <button type="button" onclick="window.SCGreetings.setAllScope()"
            class="px-2.5 py-1.5 rounded border font-label text-label-sm transition-colors ${state.viewScope === 'all' ? 'bg-light-primary-container border-light-primary/40 text-light-on-primary-container font-semibold' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'}">
            All
          </button>
        </div>
      </div>

      <!-- Compact Summary Strip (Birthdays & Anniversaries Today / Upcoming / Total) -->
      <div class="flex flex-wrap items-center justify-between gap-gutter-sm text-label-sm text-light-on-surface-variant">
        <div class="flex flex-wrap items-center gap-3">
          <span><strong class="text-light-on-surface">Birthdays:</strong> ${totalBirthdays} total · <span class="${birthdaysToday ? 'text-light-primary font-semibold' : ''}">${birthdaysToday} today</span> · ${upcomingBirthdays} in next ${state.rangeDays}d</span>
          <span class="hidden sm:inline text-light-outline">|</span>
          <span><strong class="text-light-on-surface">Anniversaries:</strong> ${totalAnniversaries} total · <span class="${anniversariesToday ? 'text-light-primary font-semibold' : ''}">${anniversariesToday} today</span> · ${upcomingAnniversaries} in next ${state.rangeDays}d</span>
        </div>
        ${(state.search || state.contactTypeFilter || state.statusFilter) ? `
          <button type="button" onclick="window.SCGreetings.clearFilters()" class="text-light-primary hover:underline font-medium">Clear filters</button>
        ` : ''}
      </div>

      ${(filtered.length === 0 && !state.search && !state.contactTypeFilter && !state.statusFilter) ? `
        <div class="w-full py-24 flex items-center justify-center text-center">
          <p class="font-body text-body-md text-light-on-surface-variant">${UI.esc(emptyScopeText)}</p>
        </div>
      ` : `
        ${UI.searchFilterBar({
          id: 'grt-filter-bar',
          searchId: 'grt-search-input',
          placeholder: 'Search by name, Contact ID, phone, or notes...',
          searchValue: state.search,
          rightLabel: `${filtered.length} ${emptyEntityWord}`,
          filters: [
            { id: 'grt-type-filter', label: 'Contact Type', value: state.contactTypeFilter, options: [{ value: '', label: 'All Contact Types' }, 'Member', 'Family Member', 'Other Contact'] },
            { id: 'grt-status-filter', label: 'Status', value: state.statusFilter, options: [{ value: '', label: 'All Statuses' }, 'Today', 'Upcoming', 'Completed'] }
          ]
        })}

        ${filtered.length === 0 ? `
          <div class="w-full py-20 flex items-center justify-center text-center">
            <p class="font-body text-body-md text-light-on-surface-variant">${UI.esc(emptyScopeText)}</p>
          </div>
        ` : `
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
                    <tr class="hover:bg-light-surface-container-low/70 transition-colors ${row.status === 'Today' ? 'bg-light-primary-container/15' : ''}">
                      ${columns.map((c) => `<td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface align-middle">${c.render ? c.render(row) : UI.esc(row[c.key] ?? '—')}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            ${UI.pagination({ page: state.page, pageSize: state.pageSize, total: filtered.length, onPageChange: 'window.SCGreetings.setPage' })}
          </div>
        `}
      `}
    `;
  }

  function openGreetingDrawer(id) {
    const D = window.SCData;
    const UI = window.SCUI;
    const raw = D.greetings.find((g) => g.id === id);
    if (!raw) return;
    const item = enrichGreeting(raw);
    const canWrite = window.SCApp.canWrite('greetings');

    UI.openDrawer({
      title: item.personName,
      subtitle: `${item.eventType}${item.anniversaryType ? ` · ${item.anniversaryType}` : ''} · ${item.contactId}`,
      bodyHtml: `
        <div class="flex flex-col gap-gutter-lg">
          <div class="flex flex-wrap items-center gap-2">
            ${UI.statusBadge(item.status)}
            <span class="rounded bg-light-surface-container px-2 py-0.5 font-label text-label-sm">${UI.esc(item.contactType)}</span>
            ${item.careType ? `<span class="rounded bg-sky-50 border border-sky-200 text-sky-700 px-2 py-0.5 font-label text-label-sm">${UI.esc(item.careType)}</span>` : ''}
          </div>

          <div class="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg grid grid-cols-2 gap-3 text-body-sm">
            <div><span class="text-label-sm text-light-on-surface-variant block">Original Event Date</span><strong class="tabular-nums">${UI.esc(item.eventDate)}</strong></div>
            <div><span class="text-label-sm text-light-on-surface-variant block">Next Occasion</span><strong class="tabular-nums">${UI.esc(item.nextOccasion)}</strong> <span class="text-label-sm text-light-on-surface-variant">(${UI.esc(formatDaysLabel(item))})</span></div>
            <div><span class="text-label-sm text-light-on-surface-variant block">Age / Milestone Year</span><strong>${UI.esc(item.ageOrYearsLabel)}</strong></div>
            <div><span class="text-label-sm text-light-on-surface-variant block">Phone Number</span><strong class="tabular-nums">${UI.esc(item.phoneNumber)}</strong></div>
            ${item.leapObservedNote ? `<div class="col-span-2 text-label-sm text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">${UI.esc(item.leapObservedNote)}</div>` : ''}
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-1">Notes</h4>
            <p class="text-body-sm text-light-on-surface rounded-md border border-light-outline-variant p-3 bg-light-surface-container-lowest">
              ${UI.esc(item.notes || 'No celebration notes recorded.')}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            ${item.member ? `
              <button type="button" onclick="window.SCUI.closeDrawer(); window.SCMembers.openMemberProfile('${UI.esc(item.contactId)}')"
                class="px-3 py-1.5 rounded border border-light-outline-variant text-label-sm font-medium hover:bg-light-surface-container-low">
                Open Member Profile
              </button>
            ` : ''}
            <button type="button" onclick="window.SCUI.closeDrawer(); window.location.hash='#contacts'"
              class="px-3 py-1.5 rounded border border-light-outline-variant text-label-sm font-medium hover:bg-light-surface-container-low">
              View Contact Directory
            </button>
          </div>

          <div>
            <h4 class="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">Event History</h4>
            <div class="flex flex-col gap-2">
              ${(item.history || []).map((h) => `
                <div class="rounded border border-light-outline-variant px-3 py-2 text-body-sm">
                  <div class="flex items-center justify-between text-label-sm text-light-on-surface-variant">
                    <strong class="text-light-on-surface">${UI.esc(h.action)}</strong>
                    <span class="tabular-nums">${UI.esc(h.timestamp)} · ${UI.esc(h.actor)}</span>
                  </div>
                  ${h.note ? `<div class="text-body-sm text-light-on-surface-variant mt-0.5">${UI.esc(h.note)}</div>` : ''}
                </div>
              `).join('') || '<p class="text-body-sm text-light-on-surface-variant">No history entries yet.</p>'}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <div class="flex flex-wrap items-center justify-between gap-2 w-full">
          <div class="flex gap-2">
            ${canWrite && item.status === 'Today' ? UI.btnPrimary({ label: 'Mark Celebrated', icon: 'check_circle', onclick: `window.SCGreetings.markCelebrated('${UI.esc(item.id)}')` }) : ''}
            ${canWrite ? UI.btnSecondary({ label: 'Edit Greeting', icon: 'edit', onclick: `window.SCUI.closeDrawer(); window.SCGreetings.openGreetingModal('${UI.esc(item.id)}')` }) : ''}
          </div>
          ${canWrite ? `<button type="button" onclick="window.SCGreetings.deleteGreeting('${UI.esc(item.id)}')" class="px-3 py-1.5 rounded border border-red-200 text-light-error text-label-lg font-medium hover:bg-red-50">Delete</button>` : ''}
        </div>
      `
    });
  }

  function openGreetingModal(id = '') {
    if (!window.SCApp.canWrite('greetings')) {
      return window.SCUI.toast('Read-only access: cannot add or edit greetings.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = id ? D.greetings.find((g) => g.id === id) : null;
    const initContactId = existing ? existing.contactId : '';
    const initEventType = existing ? existing.eventType : state.eventTab;
    const initContact = initContactId ? D.contacts.find((c) => c.contactId === initContactId) : null;
    const initTypeLabel = initContact ? resolveContactType(initContact) : 'Select a contact';

    UI.openModal({
      title: existing ? 'Edit Greeting Record' : 'Add Greeting',
      subtitle: 'Link important dates directly to existing Ping Contacts without duplicating person records.',
      size: 'md',
      bodyHtml: `
        <form id="grt-form" onsubmit="return false;" class="flex flex-col gap-gutter-md">
          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Search Existing Contacts</label>
            <input id="grt-contact-search" type="search" placeholder="Search contact by name, phone number, or Contact ID..."
              oninput="window.SCGreetings._filterContactOptions(this.value)"
              ${existing ? 'disabled' : ''}
              class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm mb-2 disabled:opacity-60" />

            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Select Contact *</label>
            <select id="grt-contact-id" required ${existing ? 'disabled' : ''} onchange="window.SCGreetings._onContactChange()"
              class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm disabled:opacity-70">
              <option value="">-- Choose Contact --</option>
              ${D.contacts.map((c) => `
                <option value="${UI.esc(c.contactId)}" ${c.contactId === initContactId ? 'selected' : ''}>
                  ${UI.esc(c.name)} · ${UI.esc(c.mobile || 'No phone')} · ${UI.esc(resolveContactType(c))} (${UI.esc(c.contactId)})
                </option>
              `).join('')}
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Contact Type (Auto-identified)</label>
              <div id="grt-auto-type" class="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm font-medium text-light-on-surface">
                ${UI.esc(initTypeLabel)}
              </div>
            </div>
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Event Type *</label>
              <select id="grt-event-type" onchange="window.SCGreetings._onEventTypeChange()"
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">
                <option value="Birthday" ${initEventType === 'Birthday' ? 'selected' : ''}>Birthday</option>
                <option value="Anniversary" ${initEventType === 'Anniversary' ? 'selected' : ''}>Anniversary</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Event Date *</label>
              <input id="grt-event-date" type="date" required value="${UI.esc(existing ? existing.eventDate : '')}"
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              <span class="text-[11px] text-light-on-surface-variant">Original date is preserved (including Feb 29 leap dates).</span>
            </div>
            <div id="grt-anniv-wrap" class="${initEventType === 'Anniversary' ? '' : 'hidden'}">
              <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Anniversary Type / Description *</label>
              <input id="grt-anniv-type" type="text" list="grt-anniv-presets" value="${UI.esc(existing?.anniversaryType || '')}"
                placeholder="e.g. Wedding Anniversary, Work Anniversary"
                class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm" />
              <datalist id="grt-anniv-presets">
                <option value="Wedding Anniversary"></option>
                <option value="Work Anniversary"></option>
                <option value="Facility Joining Anniversary"></option>
                <option value="Golden Jubilee Milestone"></option>
              </datalist>
            </div>
          </div>

          <div>
            <label class="block font-label text-label-sm text-light-on-surface-variant mb-1">Notes</label>
            <textarea id="grt-notes" rows="2" placeholder="Optional preferences, celebration instructions, or family plans..."
              class="w-full rounded border border-light-outline bg-light-surface-container-lowest px-3 py-2 text-body-sm">${UI.esc(existing?.notes || '')}</textarea>
          </div>

          <div id="grt-dup-warning" class="hidden rounded-md bg-amber-50 border border-amber-200 p-3 text-body-sm text-amber-950">
            <div class="font-medium mb-1">Duplicate event record detected for this contact and event type.</div>
            <label class="inline-flex items-center gap-2 text-label-sm cursor-pointer">
              <input id="grt-allow-dup" type="checkbox" class="rounded border-amber-400 text-light-primary focus:ring-light-primary" />
              <span>Explicitly allow another record for this person &amp; event type</span>
            </label>
          </div>
        </form>
      `,
      footerHtml: `
        ${UI.btnSecondary({ label: 'Cancel', onclick: 'window.SCUI.closeModal()' })}
        ${UI.btnPrimary({ label: existing ? 'Save Changes' : 'Save Greeting', icon: 'check', onclick: `window.SCGreetings.saveGreeting('${UI.esc(id)}')` })}
      `
    });

    if (!existing) _checkDuplicateBanner();
  }

  function _filterContactOptions(query) {
    const D = window.SCData;
    const UI = window.SCUI;
    const sel = document.getElementById('grt-contact-id');
    if (!sel) return;
    const q = String(query || '').trim().toLowerCase();
    const current = sel.value;
    const matches = D.contacts.filter((c) => !q || `${c.name} ${c.mobile || ''} ${c.contactId}`.toLowerCase().includes(q));
    sel.innerHTML = `<option value="">-- Choose Contact (${matches.length} found) --</option>` + matches.map((c) => `
      <option value="${UI.esc(c.contactId)}" ${c.contactId === current ? 'selected' : ''}>
        ${UI.esc(c.name)} · ${UI.esc(c.mobile || 'No phone')} · ${UI.esc(resolveContactType(c))} (${UI.esc(c.contactId)})
      </option>
    `).join('');
  }

  function _checkDuplicateBanner() {
    const contactId = document.getElementById('grt-contact-id')?.value;
    const eventType = document.getElementById('grt-event-type')?.value;
    const banner = document.getElementById('grt-dup-warning');
    if (!banner) return;
    const dup = contactId && eventType && window.SCData.greetings.some((g) => g.contactId === contactId && g.eventType === eventType);
    banner.classList.toggle('hidden', !dup);
  }

  function _onContactChange() {
    const contactId = document.getElementById('grt-contact-id')?.value;
    const contact = window.SCData.contacts.find((c) => c.contactId === contactId);
    const badge = document.getElementById('grt-auto-type');
    if (badge) badge.textContent = contact ? resolveContactType(contact) : 'Select a contact';
    const eventType = document.getElementById('grt-event-type')?.value;
    const dateInput = document.getElementById('grt-event-date');
    if (eventType === 'Birthday' && contact?.dob && dateInput && !dateInput.value) {
      dateInput.value = contact.dob;
    }
    _checkDuplicateBanner();
  }

  function _onEventTypeChange() {
    const eventType = document.getElementById('grt-event-type')?.value;
    const wrap = document.getElementById('grt-anniv-wrap');
    if (wrap) wrap.classList.toggle('hidden', eventType !== 'Anniversary');
    if (eventType === 'Birthday') {
      const contactId = document.getElementById('grt-contact-id')?.value;
      const contact = window.SCData.contacts.find((c) => c.contactId === contactId);
      const dateInput = document.getElementById('grt-event-date');
      if (contact?.dob && dateInput && !dateInput.value) dateInput.value = contact.dob;
    }
    _checkDuplicateBanner();
  }

  function saveGreeting(id = '') {
    if (!window.SCApp.canWrite('greetings')) {
      return window.SCUI.toast('Read-only access: cannot modify greetings.', 'warning');
    }
    const D = window.SCData;
    const UI = window.SCUI;
    const existing = id ? D.greetings.find((g) => g.id === id) : null;

    const contactId = existing ? existing.contactId : document.getElementById('grt-contact-id')?.value;
    const eventType = document.getElementById('grt-event-type')?.value;
    const eventDate = document.getElementById('grt-event-date')?.value;
    const anniversaryType = eventType === 'Anniversary' ? (document.getElementById('grt-anniv-type')?.value.trim() || '') : '';
    const notes = document.getElementById('grt-notes')?.value.trim() || '';

    if (!contactId) return UI.toast('Please select an existing Contact.', 'warning');
    if (!eventDate || !parseYMD(eventDate)) return UI.toast('Please provide a valid Event Date.', 'warning');
    if (eventType === 'Anniversary' && !anniversaryType) {
      return UI.toast('Please enter an Anniversary Type or description.', 'warning');
    }

    const dup = D.greetings.find((g) => g.id !== id && g.contactId === contactId && g.eventType === eventType);
    const allowDup = Boolean(document.getElementById('grt-allow-dup')?.checked);
    if (dup && !existing && !allowDup) {
      document.getElementById('grt-dup-warning')?.classList.remove('hidden');
      return UI.toast('Duplicate greeting exists for this person and event type. Check explicit allowance to proceed.', 'warning');
    }

    const contact = D.contacts.find((c) => c.contactId === contactId);
    const actor = D.getActiveUser().fullName;
    const stamp = D.formatDisplayTimestamp(new Date());
    const parsed = parseYMD(eventDate);

    if (existing) {
      const changes = [];
      if (existing.eventDate !== eventDate) changes.push(`Date corrected from ${existing.eventDate} to ${eventDate}`);
      if (existing.eventType !== eventType) changes.push(`Event type changed from ${existing.eventType} to ${eventType}`);
      if (existing.anniversaryType !== anniversaryType && eventType === 'Anniversary') changes.push(`Anniversary type updated to ${anniversaryType}`);
      existing.eventType = eventType;
      existing.eventDate = eventDate;
      existing.anniversaryType = anniversaryType;
      existing.notes = notes;
      existing.history = existing.history || [];
      existing.history.unshift({
        timestamp: stamp,
        actor,
        action: 'Updated',
        note: changes.length ? changes.join(' · ') : 'Notes updated'
      });
      state.eventTab = eventType;
      if (parsed && state.viewScope === 'month') state.selectedMonth = parsed.month;
      UI.closeModal();
      UI.toast(`Updated greeting for ${contact?.name || contactId}`);
      window.SCApp.refresh();
      return;
    }

    const newRecord = {
      id: 'GRT-' + String(101 + D.greetings.length + Math.floor(Math.random() * 50)),
      contactId,
      eventType,
      eventDate,
      anniversaryType,
      notes,
      celebratedYears: [],
      createdBy: actor,
      createdAt: D.TODAY,
      history: [{ timestamp: stamp, actor, action: 'Created', note: `${eventType} (${eventDate}) linked to ${contact?.name || contactId}` }]
    };
    D.greetings.unshift(newRecord);
    state.eventTab = eventType;
    if (parsed) {
      state.viewScope = 'month';
      state.selectedMonth = parsed.month;
    }
    UI.closeModal();
    UI.toast(`Added ${eventType} greeting for ${contact?.name || contactId}`);
    window.SCApp.refresh();
  }

  function markCelebrated(id) {
    if (!window.SCApp.canWrite('greetings')) {
      return window.SCUI.toast('Read-only access: cannot update celebration status.', 'warning');
    }
    const D = window.SCData;
    const g = D.greetings.find((x) => x.id === id);
    if (!g) return;
    const todayYear = (parseYMD(D.TODAY)?.year) || new Date().getFullYear();
    g.celebratedYears = g.celebratedYears || [];
    if (!g.celebratedYears.includes(todayYear)) {
      g.celebratedYears.push(todayYear);
      g.history = g.history || [];
      g.history.unshift({
        timestamp: D.formatDisplayTimestamp(new Date()),
        actor: D.getActiveUser().fullName,
        action: 'Marked Celebrated / Completed',
        note: `Completed ${todayYear} celebration recognition`
      });
    }
    window.SCUI.closeDrawer();
    window.SCUI.toast('Occasion marked as Celebrated / Completed');
    window.SCApp.refresh();
  }

  function deleteGreeting(id) {
    if (!window.SCApp.canWrite('greetings')) {
      return window.SCUI.toast('Read-only access: cannot delete greetings.', 'warning');
    }
    const D = window.SCData;
    const raw = D.greetings.find((g) => g.id === id);
    if (!raw) return;
    const item = enrichGreeting(raw);
    window.SCDeletions.confirmDeleteWithReason({
      entityType: 'Greeting',
      entityLabel: 'greeting',
      recordName: `${item.personName} (${item.eventType})`,
      subInfo: `${item.contactId} · ${item.eventDate}`,
      onDelete: () => {
        const idx = D.greetings.findIndex((g) => g.id === id);
        if (idx === -1) return false;
        D.greetings.splice(idx, 1);
        return true;
      }
    });
  }

  function bindEvents() {
    document.getElementById('grt-search-input')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      window.SCApp.refresh({ focusId: 'grt-search-input' });
    });
    document.getElementById('grt-type-filter')?.addEventListener('change', (e) => {
      state.contactTypeFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
    document.getElementById('grt-status-filter')?.addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      state.page = 1;
      window.SCApp.refresh();
    });
  }

  return {
    render,
    bindEvents,
    setEventTab: (tab) => { state.eventTab = tab; state.page = 1; window.SCApp.refresh(); },
    setMonth: (m) => { state.viewScope = 'month'; state.selectedMonth = m; state.page = 1; window.SCApp.refresh(); },
    setUpcomingScope: (days) => { state.viewScope = 'upcoming'; state.rangeDays = days; state.page = 1; window.SCApp.refresh(); },
    setAllScope: () => { state.viewScope = 'all'; state.page = 1; window.SCApp.refresh(); },
    setPage: (p) => { state.page = p; window.SCApp.refresh(); },
    clearFilters: () => { state.search = ''; state.contactTypeFilter = ''; state.statusFilter = ''; state.page = 1; window.SCApp.refresh(); },
    openGreetingDrawer,
    openGreetingModal,
    _filterContactOptions,
    _onContactChange,
    _onEventTypeChange,
    saveGreeting,
    markCelebrated,
    deleteGreeting
  };
})();
