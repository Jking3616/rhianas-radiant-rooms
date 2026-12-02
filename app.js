/* ==========================================================================
   Rhiana's Radiant Rooms LLC™ — Interactive Mockup Application Logic
   - Interactive Before & After Drag-Sliders + Category Filters
   - Live Multi-Month Appointment Calendar & Time Slot Picker
   - Dynamic Pricing & Recurring Discount Calculator
   - Multi-Rail Payment & Auto-Pay Scheduler (Zelle, Cash App, Venmo, Card, Apple Pay, Stripe)
   - .ICS Calendar Download & Persistent Mockup Demo Log
   ========================================================================== */

(function () {
  'use strict';

  const SERVICE_CATALOG = {
    standard: { name: 'Standard Serene Clean', base: 95, perBed: 15, perBath: 20 },
    deep: { name: 'Radiant Deep Clean', base: 155, perBed: 20, perBath: 28 },
    restoration: { name: 'Glass, Tile & Grout Revival', base: 115, perBed: 10, perBath: 30 },
    organization: { name: 'Room / Toy Room Organization', base: 140, perBed: 22, perBath: 15 },
    move: { name: 'Move-In / Move-Out Clean', base: 200, perBed: 25, perBath: 30 },
    janitorial: { name: 'Small Business & Janitorial', base: 130, perBed: 18, perBath: 22 }
  };

  const FREQ_CONFIG = {
    once: { label: 'One-Time Visit', discount: 0, intervalDays: 0 },
    weekly: { label: 'Weekly Plan', discount: 0.15, intervalDays: 7 },
    biweekly: { label: 'Bi-Weekly Plan', discount: 0.10, intervalDays: 14 },
    monthly: { label: 'Monthly Plan', discount: 0.05, intervalDays: 30 }
  };

  const PAYMENT_RAILS = {
    zelle: {
      label: 'Zelle®',
      handleLabel: "Rhiana's Zelle® Email",
      handle: 'rhianasradiantrooms@gmail.com',
      note: 'Zero fees! Clients can send directly from their banking app or schedule recurring bank transfers.'
    },
    cashapp: {
      label: 'Cash App',
      handleLabel: "Rhiana's $Cashtag (Placeholder)",
      handle: '$RhianasRadiantRooms',
      note: 'Instant mobile tap or QR scan — automatically texts a scheduled payment reminder link on cleaning day.'
    },
    venmo: {
      label: 'Venmo',
      handleLabel: "Rhiana's Venmo Handle (Placeholder)",
      handle: '@Rhianas-RadiantRooms',
      note: 'Fast 1-tap mobile payment with automatic SMS/email reminder on your scheduled date.'
    },
    card: {
      label: 'Credit / Debit Card (Square)',
      handleLabel: 'Card-on-File Auto-Scheduler',
      handle: null,
      note: 'Securely stores card via Square / Stripe to charge automatically on your scheduled cleaning dates.'
    },
    applepay: {
      label: 'Apple Pay',
      handleLabel: 'Apple Pay Express Checkout',
      handle: null,
      note: 'One-touch Face ID / Touch ID checkout on iPhone, iPad, and Mac.'
    },
    stripe: {
      label: 'Scheduled Auto-Invoice',
      handleLabel: 'Automated Email & Text Invoice',
      handle: 'rhianasradiantrooms@gmail.com',
      note: 'Sends a scheduled digital invoice with 1-click pay on each Weekly, Bi-Weekly, or Monthly visit.'
    }
  };

  const STORAGE_KEY = 'rrr_mockup_scheduled_items_v1';

  // Application State
  const today = new Date();
  const defaultAppt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3);
  if (defaultAppt.getDay() === 0) {
    defaultAppt.setDate(defaultAppt.getDate() + 1); // Skip Sunday
  }

  const state = {
    mode: 'full', // 'full' | 'payonly'
    calYear: defaultAppt.getFullYear(),
    calMonth: defaultAppt.getMonth(),
    selectedDate: startOfDay(defaultAppt),
    selectedSlot: '9:00 AM',
    frequency: 'biweekly',
    payMethod: 'zelle',
    payScheduleType: 'cleaning_day',
    lastConfirmedBooking: null
  };

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function formatShortDate(d) {
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function formatInputDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDays(d, days) {
    const copy = new Date(d.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  // 1. Sticky Header & Mobile Nav
  function initNavigation() {
    const header = document.getElementById('siteHeader');
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    const footerYear = document.getElementById('footerYear');

    if (footerYear) {
      footerYear.textContent = String(new Date().getFullYear());
    }

    window.addEventListener('scroll', function () {
      if (window.scrollY > 16) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });

    menuToggle.addEventListener('click', function () {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.textContent = isOpen ? '✕ Close' : '☰ Menu';
    });

    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰ Menu';
      });
    });

    const heroSchedulePayBtn = document.getElementById('heroSchedulePayBtn');
    if (heroSchedulePayBtn) {
      heroSchedulePayBtn.addEventListener('click', function () {
        setPortalMode('payonly');
      });
    }
  }

  // 2. Interactive Before & After Sliders + Category Filtering
  function updateSliderPosition(card, percent) {
    const clamped = Math.max(0, Math.min(100, Number(percent)));
    const beforeWrap = card.querySelector('.ba-before-wrap');
    const divider = card.querySelector('.ba-divider');
    const handle = card.querySelector('.ba-handle');
    const range = card.querySelector('.ba-range');

    if (beforeWrap) {
      beforeWrap.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    }
    if (divider) {
      divider.style.left = `${clamped}%`;
    }
    if (handle) {
      handle.style.left = `${clamped}%`;
    }
    if (range && Number(range.value) !== clamped) {
      range.value = String(clamped);
    }
  }

  function initBeforeAfterGallery() {
    const cards = document.querySelectorAll('.ba-card');
    cards.forEach(function (card) {
      const range = card.querySelector('.ba-range');
      if (range) {
        range.addEventListener('input', function (e) {
          updateSliderPosition(card, e.target.value);
        });
      }

      card.querySelectorAll('.ba-mini-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          updateSliderPosition(card, btn.getAttribute('data-pos'));
        });
      });

      updateSliderPosition(card, 50);
    });

    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');
        cards.forEach(function (card) {
          const cat = card.getAttribute('data-category');
          if (filter === 'all' || cat === filter) {
            card.classList.remove('hidden');
          } else {
            card.classList.add('hidden');
          }
        });
      });
    });
  }

  // 3. Service Card Quick-Select Buttons
  function initServiceQuickButtons() {
    const serviceSelect = document.getElementById('serviceSelect');
    document.querySelectorAll('.book-service-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const svc = btn.getAttribute('data-service');
        setPortalMode('full');
        if (serviceSelect && SERVICE_CATALOG[svc]) {
          serviceSelect.value = svc;
          recalculateAndRender();
        }
        const bookingEl = document.getElementById('booking');
        if (bookingEl) {
          bookingEl.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  // 4. Interactive Calendar Picker
  function renderCalendar() {
    const monthLabel = document.getElementById('calMonthLabel');
    const daysGrid = document.getElementById('calDaysGrid');
    if (!monthLabel || !daysGrid) return;

    const firstOfMonth = new Date(state.calYear, state.calMonth, 1);
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
    const startWeekday = firstOfMonth.getDay();
    const minDate = startOfDay(today);

    monthLabel.textContent = firstOfMonth.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });

    daysGrid.innerHTML = '';

    for (let i = 0; i < startWeekday; i++) {
      const spacer = document.createElement('span');
      spacer.className = 'cal-day empty';
      daysGrid.appendChild(spacer);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(state.calYear, state.calMonth, day);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      btn.textContent = String(day);

      const isPast = cellDate < minDate;
      const isSunday = cellDate.getDay() === 0;

      if (isPast || isSunday) {
        btn.disabled = true;
      } else {
        if (cellDate.getTime() === state.selectedDate.getTime()) {
          btn.classList.add('selected');
        }
        btn.addEventListener('click', function () {
          state.selectedDate = cellDate;
          renderCalendar();
          recalculateAndRender();
        });
      }

      daysGrid.appendChild(btn);
    }
  }

  function initCalendarControls() {
    document.getElementById('calPrevBtn').addEventListener('click', function () {
      state.calMonth -= 1;
      if (state.calMonth < 0) {
        state.calMonth = 11;
        state.calYear -= 1;
      }
      renderCalendar();
    });

    document.getElementById('calNextBtn').addEventListener('click', function () {
      state.calMonth += 1;
      if (state.calMonth > 11) {
        state.calMonth = 0;
        state.calYear += 1;
      }
      renderCalendar();
    });

    document.querySelectorAll('.slot-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.slot-btn').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        state.selectedSlot = btn.getAttribute('data-slot');
        recalculateAndRender();
      });
    });

    const invoicePayDate = document.getElementById('invoicePayDate');
    if (invoicePayDate) {
      invoicePayDate.value = formatInputDate(defaultAppt);
      invoicePayDate.min = formatInputDate(today);
    }
  }

  // 5. Mode Switcher, Frequency, Add-Ons & Payment Rail Controls
  function setPortalMode(mode) {
    state.mode = mode;
    const btnFull = document.getElementById('modeBookAndPay');
    const btnPay = document.getElementById('modePayOnly');
    const schedulerFields = document.getElementById('schedulerFields');
    const invoiceFields = document.getElementById('invoiceFields');
    const confirmBtn = document.getElementById('confirmBookingBtn');

    if (mode === 'payonly') {
      btnFull.classList.remove('active');
      btnPay.classList.add('active');
      schedulerFields.style.display = 'none';
      invoiceFields.style.display = 'block';
      confirmBtn.textContent = 'Confirm Scheduled Payment ✨';
    } else {
      btnPay.classList.remove('active');
      btnFull.classList.add('active');
      invoiceFields.style.display = 'none';
      schedulerFields.style.display = 'block';
      confirmBtn.textContent = 'Confirm Appointment & Payment Schedule ✨';
    }

    recalculateAndRender();
  }

  function renderPaymentDetailBox() {
    const box = document.getElementById('payDetailBox');
    const rail = PAYMENT_RAILS[state.payMethod];
    if (!box || !rail) return;

    if (rail.handle) {
      box.innerHTML = `
        <div style="font-size: 0.82rem; font-weight: 800; color: var(--ink-900);">${rail.handleLabel}</div>
        <div class="wallet-handle-row">
          <code>${rail.handle}</code>
          <button type="button" class="copy-chip" id="copyHandleBtn">Copy</button>
        </div>
        <div style="font-size: 0.79rem; color: var(--ink-500);">${rail.note}</div>
      `;
      const copyBtn = document.getElementById('copyHandleBtn');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(rail.handle).then(function () {
              copyBtn.textContent = 'Copied ✓';
              setTimeout(function () {
                copyBtn.textContent = 'Copy';
              }, 1800);
            });
          } else {
            copyBtn.textContent = 'Selected ✓';
          }
        });
      }
    } else {
      box.innerHTML = `
        <div style="font-size: 0.82rem; font-weight: 800; color: var(--ink-900); margin-bottom: 0.5rem;">${rail.handleLabel} (Mockup Preview)</div>
        <div class="form-row-2" style="margin-bottom: 0.5rem;">
          <input type="text" class="input-control" placeholder="Card Number •••• 4242" aria-label="Mock Card Number" style="padding: 0.52rem 0.75rem; font-size: 0.84rem;" />
          <input type="text" class="input-control" placeholder="MM/YY · CVC" aria-label="Mock Card Expiry" style="padding: 0.52rem 0.75rem; font-size: 0.84rem;" />
        </div>
        <div style="font-size: 0.78rem; color: var(--ink-500);">${rail.note}</div>
      `;
    }
  }

  function computeSummary() {
    const rail = PAYMENT_RAILS[state.payMethod];

    if (state.mode === 'payonly') {
      const rawAmt = Math.max(25, Number(document.getElementById('invoiceAmount').value) || 165);
      const invFreqKey = document.getElementById('invoiceFreqSelect').value;
      const invFreq = FREQ_CONFIG[invFreqKey] || FREQ_CONFIG.once;
      const dateStr = document.getElementById('invoicePayDate').value;
      const parsedDate = dateStr ? new Date(dateStr + 'T12:00:00') : state.selectedDate;
      const note = document.getElementById('invoiceRef').value.trim() || 'Scheduled Client Invoice';

      const dueToday = state.payScheduleType === 'deposit' ? Math.min(35, rawAmt) : rawAmt;

      return {
        title: note,
        subtotal: rawAmt,
        discountAmt: 0,
        discountLabel: '',
        finalTotal: rawAmt,
        dueDisplay: state.payScheduleType === 'deposit' ? `$${dueToday} deposit ($${rawAmt - dueToday} scheduled)` : `$${rawAmt}`,
        dateObj: parsedDate,
        slotLabel: `${formatShortDate(parsedDate)} (Scheduled Payment)`,
        freqKey: invFreqKey,
        freqLabel: invFreq.label,
        intervalDays: invFreq.intervalDays,
        railLabel: rail.label
      };
    }

    const svcKey = document.getElementById('serviceSelect').value;
    const svc = SERVICE_CATALOG[svcKey] || SERVICE_CATALOG.deep;
    const beds = Number(document.getElementById('bedroomsSelect').value) || 3;
    const baths = Number(document.getElementById('bathroomsSelect').value) || 2;
    const freq = FREQ_CONFIG[state.frequency] || FREQ_CONFIG.once;

    let addonsTotal = 0;
    const addonNames = [];
    document.querySelectorAll('.addon-check:checked').forEach(function (cb) {
      addonsTotal += Number(cb.getAttribute('data-price')) || 0;
      addonNames.push(cb.getAttribute('data-name'));
    });

    const subtotal = svc.base + beds * svc.perBed + baths * svc.perBath + addonsTotal;
    const discountAmt = Math.round(subtotal * freq.discount);
    const finalTotal = subtotal - discountAmt;

    return {
      title: `${svc.name} (${beds} BR / ${baths} BA)`,
      addons: addonNames,
      subtotal: subtotal,
      discountAmt: discountAmt,
      discountLabel: `${freq.label} Savings (${Math.round(freq.discount * 100)}%)`,
      finalTotal: finalTotal,
      dueDisplay:
        state.payScheduleType === 'deposit'
          ? `$35 today · $${Math.max(0, finalTotal - 35)} on Clean Day`
          : `$${finalTotal}`,
      dateObj: state.selectedDate,
      slotLabel: `${formatShortDate(state.selectedDate)} · ${state.selectedSlot}`,
      freqKey: state.frequency,
      freqLabel: freq.label,
      intervalDays: freq.intervalDays,
      railLabel: rail.label
    };
  }

  function recalculateAndRender() {
    const s = computeSummary();

    document.getElementById('sumServiceLabel').textContent = s.title;
    document.getElementById('sumSubtotal').textContent = `$${s.subtotal}`;

    const discountRow = document.getElementById('sumDiscountRow');
    if (s.discountAmt > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('sumDiscountLabel').textContent = s.discountLabel;
      document.getElementById('sumDiscountAmt').textContent = `-$${s.discountAmt}`;
    } else {
      discountRow.style.display = 'none';
    }

    document.getElementById('sumDateSlot').textContent = s.slotLabel;
    document.getElementById('sumPayMethod').textContent = s.railLabel;

    const totalLabel = document.getElementById('sumTotalDueLabel');
    if (state.payScheduleType === 'upfront') {
      totalLabel.textContent = 'Total Due Today';
    } else if (state.payScheduleType === 'deposit') {
      totalLabel.textContent = 'Deposit + Scheduled Balance';
    } else if (state.payScheduleType === 'autopay') {
      totalLabel.textContent = `Auto-Pay (${s.freqLabel})`;
    } else {
      totalLabel.textContent = 'Scheduled for Cleaning Day';
    }

    document.getElementById('sumTotalAmt').textContent = s.dueDisplay;

    const upcomingBox = document.getElementById('sumUpcomingDates');
    if (s.intervalDays > 0 && (state.payScheduleType === 'autopay' || state.mode === 'payonly' || s.freqKey !== 'once')) {
      const d1 = formatShortDate(s.dateObj);
      const d2 = formatShortDate(addDays(s.dateObj, s.intervalDays));
      const d3 = formatShortDate(addDays(s.dateObj, s.intervalDays * 2));
      upcomingBox.innerHTML = `<strong>📅 Upcoming Scheduled Payment Cycle:</strong><br/>1) ${d1} &nbsp;•&nbsp; 2) ${d2} &nbsp;•&nbsp; 3) ${d3}`;
    } else {
      upcomingBox.innerHTML = `<strong>📅 Payment Schedule:</strong> Scheduled on <strong>${formatShortDate(s.dateObj)}</strong> via ${s.railLabel}.`;
    }
  }

  function initFormControls() {
    document.getElementById('modeBookAndPay').addEventListener('click', function () {
      setPortalMode('full');
    });
    document.getElementById('modePayOnly').addEventListener('click', function () {
      setPortalMode('payonly');
    });

    ['serviceSelect', 'bedroomsSelect', 'bathroomsSelect', 'invoiceAmount', 'invoiceFreqSelect', 'invoicePayDate', 'invoiceRef'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', recalculateAndRender);
        el.addEventListener('change', recalculateAndRender);
      }
    });

    document.querySelectorAll('.addon-check').forEach(function (cb) {
      cb.addEventListener('change', recalculateAndRender);
    });

    document.querySelectorAll('.freq-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        document.querySelectorAll('.freq-pill').forEach(function (p) {
          p.classList.remove('active');
        });
        pill.classList.add('active');
        state.frequency = pill.getAttribute('data-freq');
        recalculateAndRender();
      });
    });

    document.querySelectorAll('.pay-method-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.pay-method-btn').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        state.payMethod = btn.getAttribute('data-method');
        renderPaymentDetailBox();
        recalculateAndRender();
      });
    });

    document.querySelectorAll('input[name="payScheduleType"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        document.querySelectorAll('.sched-option').forEach(function (opt) {
          opt.classList.remove('active');
        });
        const label = radio.closest('.sched-option');
        if (label) {
          label.classList.add('active');
        }
        state.payScheduleType = radio.value;
        recalculateAndRender();
      });
    });
  }

  // 6. Saved Bookings Log & Confirmation Modal + .ICS Generator
  function loadSavedItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveItem(item) {
    const list = loadSavedItems();
    list.unshift(item);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 8)));
    } catch (_) {
      // Ignore storage quota errors in private browsing
    }
    renderSavedItems();
  }

  function renderSavedItems() {
    const bar = document.getElementById('savedBookingsBar');
    const listEl = document.getElementById('savedBookingsList');
    const items = loadSavedItems();

    if (!items.length) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    listEl.innerHTML = items
      .map(function (it) {
        return `
          <div class="saved-item">
            <div>
              <strong>${escapeHtml(it.ref)} — ${escapeHtml(it.title)}</strong>
              <div style="color: var(--ink-500); font-size: 0.81rem;">
                ${escapeHtml(it.clientName)} (${escapeHtml(it.city)}) · ${escapeHtml(it.slotLabel)}
              </div>
            </div>
            <div style="text-align: right;">
              <strong style="color: var(--pink-600);">${escapeHtml(it.dueDisplay)}</strong>
              <div style="font-size: 0.78rem; color: var(--blue-700); font-weight: 700;">
                ${escapeHtml(it.railLabel)} · ${escapeHtml(it.freqLabel)}
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function downloadIcsFile(booking) {
    const d = booking.dateISO ? new Date(booking.dateISO) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dtStart = `${y}${m}${day}T090000`;
    const dtEnd = `${y}${m}${day}T113000`;

    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Rhianas Radiant Rooms LLC//Booking//EN',
      'BEGIN:VEVENT',
      `UID:${booking.ref}@rhianasradiantrooms.com`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:Rhiana's Radiant Rooms LLC - ${booking.title}`,
      `LOCATION:${booking.city}`,
      `DESCRIPTION:Ref ${booking.ref} | Payment: ${booking.dueDisplay} via ${booking.railLabel} (${booking.freqLabel})`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.ref}-Rhianas-Radiant-Rooms.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function initSubmissionAndModal() {
    const form = document.getElementById('bookingForm');
    const modal = document.getElementById('confirmModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    const icsBtn = document.getElementById('downloadIcsBtn');
    const clearBtn = document.getElementById('clearSavedBtn');

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('clientName');
      const phoneInput = document.getElementById('clientPhone');
      const emailInput = document.getElementById('clientEmail');

      const clientName = nameInput.value.trim() || 'Demo Guest';
      const clientPhone = phoneInput.value.trim() || '(216) 555-0148';
      const clientEmail = emailInput.value.trim() || 'client@example.com';
      const city = document.getElementById('clientCity').value;

      const s = computeSummary();
      const ref = 'RRR-' + Math.floor(1000 + Math.random() * 9000);

      const record = {
        ref: ref,
        title: s.title,
        clientName: clientName,
        clientPhone: clientPhone,
        clientEmail: clientEmail,
        city: city,
        slotLabel: s.slotLabel,
        dueDisplay: s.dueDisplay,
        railLabel: s.railLabel,
        freqLabel: s.freqLabel,
        dateISO: s.dateObj.toISOString()
      };

      state.lastConfirmedBooking = record;
      saveItem(record);

      document.getElementById('modalRefCode').textContent = `Confirmation #${ref}`;
      document.getElementById('modalSummaryBox').innerHTML = `
        <div><strong>Client:</strong> ${escapeHtml(clientName)} (${escapeHtml(city)})</div>
        <div><strong>Service:</strong> ${escapeHtml(s.title)}</div>
        <div><strong>Date &amp; Window:</strong> ${escapeHtml(s.slotLabel)}</div>
        <div><strong>Frequency:</strong> ${escapeHtml(s.freqLabel)}</div>
        <div><strong>Payment Method:</strong> ${escapeHtml(s.railLabel)}</div>
        <div><strong>Scheduled Amount:</strong> <span style="color: var(--pink-600); font-weight: 800;">${escapeHtml(s.dueDisplay)}</span></div>
        <div><strong>SMS / Email Reminders:</strong> ${escapeHtml(clientPhone)} · ${escapeHtml(clientEmail)}</div>
      `;

      modal.classList.remove('hidden');
    });

    closeBtn.addEventListener('click', function () {
      modal.classList.add('hidden');
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });

    icsBtn.addEventListener('click', function () {
      if (state.lastConfirmedBooking) {
        downloadIcsFile(state.lastConfirmedBooking);
      }
    });

    clearBtn.addEventListener('click', function () {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      renderSavedItems();
    });
  }

  // Boot Application
  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initBeforeAfterGallery();
    initServiceQuickButtons();
    initCalendarControls();
    initFormControls();
    initSubmissionAndModal();

    renderCalendar();
    renderPaymentDetailBox();
    recalculateAndRender();
    renderSavedItems();
  });
})();
