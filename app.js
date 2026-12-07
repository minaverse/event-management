/* Event Management — Pelacak Kalender Acara Instansi Pemerintahan
   Data tersimpan di localStorage peramban. Tidak ada server. */
(function () {
  'use strict';

  var LS_KEY = 'eventManagement.events.v1';

  var STAGES_DEFAULT = [
    'Perencanaan & Konsep',
    'Persetujuan Pimpinan',
    'Persiapan Teknis & Logistik',
    'Pelaksanaan Acara',
    'Pelaporan & Evaluasi'
  ];

  var MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var DOW_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  var STATUS_CLASS = {
    'Perencanaan': 'perencanaan',
    'Persiapan': 'persiapan',
    'Berlangsung': 'berlangsung',
    'Selesai': 'selesai',
    'Ditunda': 'ditunda'
  };

  /* ---------- util ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'ev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseDate(s) { // 'YYYY-MM-DD' -> Date lokal
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function fmtDate(s) {
    if (!s) return '—';
    var d = parseDate(s);
    return d.getDate() + ' ' + MONTHS_ID[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtDateTime(iso) {
    var d = new Date(iso);
    return d.getDate() + ' ' + MONTHS_ID[d.getMonth()] + ' ' + d.getFullYear() +
      ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function fmtRupiah(n) {
    if (n == null || n === '' || isNaN(+n)) return '—';
    return 'Rp' + Number(n).toLocaleString('id-ID');
  }

  /* ---------- data ---------- */
  function loadEvents() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveEvents() {
    localStorage.setItem(LS_KEY, JSON.stringify(events));
  }

  var events = loadEvents();

  function progressOf(ev) {
    if (!ev.stages || ev.stages.length === 0) return 0;
    var done = ev.stages.filter(function (s) { return s.done; }).length;
    return Math.round((done / ev.stages.length) * 100);
  }
  function isDone(ev) {
    return ev.status === 'Selesai' || progressOf(ev) === 100;
  }
  function needsAttention(ev) {
    if (isDone(ev) || ev.status === 'Ditunda') return false;
    var today = todayStr();
    if (ev.endDate < today) return true; // lewat tenggat tapi belum selesai
    var start = parseDate(ev.startDate);
    var now = parseDate(today);
    var diffDays = Math.round((start - now) / 86400000);
    return diffDays >= 0 && diffDays <= 7 && progressOf(ev) < 50;
  }
  function deriveState(ev) {
    if (isDone(ev)) return 'done';
    if (ev.status === 'Ditunda') return 'postponed';
    var today = todayStr();
    if (ev.startDate <= today && today <= ev.endDate) return 'ongoing';
    if (ev.startDate > today) return 'upcoming';
    return 'overdue';
  }

  /* ---------- state tampilan ---------- */
  var now = new Date();
  var viewYear = now.getFullYear();
  var viewMonth = now.getMonth(); // 0-11
  var selectedDate = null; // 'YYYY-MM-DD' atau null
  var detailId = null;

  /* ---------- ringkasan ---------- */
  function renderSummary() {
    var total = events.length;
    var ongoing = 0, upcoming = 0, done = 0, attention = 0, sum = 0;
    events.forEach(function (ev) {
      var st = deriveState(ev);
      if (st === 'ongoing') ongoing++;
      if (st === 'upcoming') upcoming++;
      if (st === 'done') done++;
      if (needsAttention(ev)) attention++;
      sum += progressOf(ev);
    });
    $('stat-total').textContent = total;
    $('stat-ongoing').textContent = ongoing;
    $('stat-upcoming').textContent = upcoming;
    $('stat-done').textContent = done;
    $('stat-attention').textContent = attention;
    $('stat-progress').textContent = (total ? Math.round(sum / total) : 0) + '%';
  }

  /* ---------- filter ---------- */
  function getFilters() {
    return {
      q: $('filter-q').value.trim().toLowerCase(),
      status: $('filter-status').value,
      category: $('filter-category').value,
      unit: $('filter-unit').value
    };
  }
  function refreshUnitOptions() {
    var sel = $('filter-unit');
    var cur = sel.value;
    var units = [];
    events.forEach(function (ev) {
      if (ev.unit && units.indexOf(ev.unit) === -1) units.push(ev.unit);
    });
    units.sort(function (a, b) { return a.localeCompare(b, 'id'); });
    sel.innerHTML = '<option value="">Semua Unit Kerja</option>' +
      units.map(function (u) { return '<option>' + esc(u) + '</option>'; }).join('');
    if (units.indexOf(cur) !== -1) sel.value = cur;
  }
  function eventMatchesFilters(ev, f) {
    if (f.status && ev.status !== f.status) return false;
    if (f.category && ev.category !== f.category) return false;
    if (f.unit && ev.unit !== f.unit) return false;
    if (f.q) {
      var hay = [ev.name, ev.pic, ev.location, ev.unit, ev.description].join(' ').toLowerCase();
      if (hay.indexOf(f.q) === -1) return false;
    }
    return true;
  }
  function filtersActive(f) {
    return !!(f.q || f.status || f.category || f.unit);
  }

  /* ---------- kalender ---------- */
  function renderCalendar() {
    $('cal-title').textContent = MONTHS_ID[viewMonth] + ' ' + viewYear;
    var grid = $('calendar-grid');
    var html = DOW_ID.map(function (d) { return '<div class="cal-dow">' + d + '</div>'; }).join('');

    var first = new Date(viewYear, viewMonth, 1);
    var startOffset = (first.getDay() + 6) % 7; // Senin = 0
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    var daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    var today = todayStr();

    var cells = [];
    for (var i = 0; i < startOffset; i++) {
      cells.push({ day: daysInPrev - startOffset + 1 + i, other: true, date: null });
    }
    for (var d = 1; d <= daysInMonth; d++) {
      var ds = viewYear + '-' + String(viewMonth + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      cells.push({ day: d, other: false, date: ds });
    }
    while (cells.length % 7 !== 0) cells.push({ day: cells.length, other: true, date: null, pad: true });

    cells.forEach(function (c) {
      var dayEvents = [];
      if (c.date) {
        dayEvents = events.filter(function (ev) {
          return ev.startDate <= c.date && c.date <= ev.endDate;
        });
      }
      var cls = 'cal-day';
      if (c.other) cls += ' other-month';
      if (c.date === today) cls += ' today';
      if (c.date && c.date === selectedDate) cls += ' selected';
      var attn = dayEvents.some(needsAttention);
      if (attn) cls += ' attention';
      var chips = dayEvents.slice(0, 3).map(function (ev) {
        return '<span class="day-chip chip-' + STATUS_CLASS[ev.status] + '" title="' + esc(ev.name) + '">' + esc(ev.name) + '</span>';
      }).join('');
      if (dayEvents.length > 3) chips += '<span class="day-chip chip-perencanaan">+' + (dayEvents.length - 3) + ' lagi</span>';
      html += '<button type="button" class="' + cls + '"' +
        (c.date ? ' data-date="' + c.date + '"' : ' disabled') + '>' +
        '<span class="day-num">' + (c.pad ? '' : c.day) + '</span>' +
        '<span class="day-events">' + chips + '</span></button>';
    });
    grid.innerHTML = html;
    grid.querySelectorAll('.cal-day[data-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedDate = (selectedDate === btn.dataset.date) ? null : btn.dataset.date;
        renderAll();
      });
    });
  }

  /* ---------- daftar acara ---------- */
  function renderList() {
    var f = getFilters();
    var list = $('event-list');
    var title = $('list-title');
    var monthKey = viewYear + '-' + String(viewMonth + 1).padStart(2, '0');

    var shown = events.filter(function (ev) {
      if (selectedDate) return ev.startDate <= selectedDate && selectedDate <= ev.endDate;
      return ev.startDate.slice(0, 7) <= monthKey && monthKey <= ev.endDate.slice(0, 7);
    }).filter(function (ev) { return eventMatchesFilters(ev, f); });

    shown.sort(function (a, b) {
      if (a.startDate !== b.startDate) return a.startDate < b.startDate ? -1 : 1;
      return a.name.localeCompare(b.name, 'id');
    });

    if (selectedDate) {
      title.textContent = 'Acara pada ' + fmtDate(selectedDate);
    } else if (filtersActive(f)) {
      title.textContent = 'Hasil filter — ' + MONTHS_ID[viewMonth] + ' ' + viewYear;
    } else {
      title.textContent = 'Acara bulan ' + MONTHS_ID[viewMonth] + ' ' + viewYear;
    }
    $('list-count').textContent = shown.length + ' acara';

    if (shown.length === 0) {
      list.innerHTML = '<div class="empty-state">Belum ada acara yang cocok.<br>Klik <strong>+ Tambah Acara</strong> untuk menambahkan acara baru.</div>';
      return;
    }

    list.innerHTML = shown.map(function (ev) {
      var p = progressOf(ev);
      var attn = needsAttention(ev);
      var range = fmtDate(ev.startDate) + (ev.endDate !== ev.startDate ? ' — ' + fmtDate(ev.endDate) : '');
      return '<article class="event-item" data-id="' + esc(ev.id) + '" tabindex="0">' +
        '<h3>' + esc(ev.name) + '</h3>' +
        '<p class="event-meta">' + esc(range) + ' &middot; ' + esc(ev.unit || '—') + (ev.location ? ' &middot; ' + esc(ev.location) : '') + '</p>' +
        '<p><span class="badge badge-' + STATUS_CLASS[ev.status] + '">' + esc(ev.status) + '</span>' +
        '<span class="badge badge-priority">' + esc(ev.category) + '</span>' +
        '<span class="badge badge-priority">Prioritas: ' + esc(ev.priority) + '</span>' +
        (attn ? '<span class="badge badge-attention">Perlu Perhatian</span>' : '') + '</p>' +
        '<div class="progress-label"><span>Progres</span><strong>' + p + '%</strong></div>' +
        '<div class="progress-bar"><div class="progress-fill" style="width:' + p + '%"></div></div>' +
        '</article>';
    }).join('');

    list.querySelectorAll('.event-item').forEach(function (el) {
      el.addEventListener('click', function () { openDetail(el.dataset.id); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(el.dataset.id); }
      });
    });
  }

  function renderAll() {
    renderSummary();
    refreshUnitOptions();
    renderCalendar();
    renderList();
  }

  /* ---------- form tambah / ubah ---------- */
  function stageCheckboxesHTML(stages) {
    // stages: array {label, done, used}
    return stages.map(function (s, i) {
      return '<label class="stage-check"><input type="checkbox" data-stage-idx="' + i + '"' +
        (s.used ? ' checked' : '') + '> ' + esc(s.label) + '</label>';
    }).join('');
  }

  function openForm(editId) {
    var isEdit = !!editId;
    var ev = isEdit ? events.find(function (e) { return e.id === editId; }) : null;
    $('modal-form-title').textContent = isEdit ? 'Ubah Acara' : 'Tambah Acara';
    $('f-id').value = isEdit ? ev.id : '';
    $('f-name').value = isEdit ? ev.name : '';
    $('f-category').value = isEdit ? ev.category : 'Rapat';
    $('f-status').value = isEdit ? ev.status : 'Perencanaan';
    $('f-unit').value = isEdit ? ev.unit : '';
    $('f-pic').value = isEdit ? ev.pic : '';
    $('f-start').value = isEdit ? ev.startDate : todayStr();
    $('f-end').value = isEdit ? ev.endDate : todayStr();
    $('f-location').value = isEdit ? ev.location : '';
    $('f-priority').value = isEdit ? ev.priority : 'Sedang';
    $('f-participants').value = isEdit && ev.targetParticipants != null ? ev.targetParticipants : '';
    $('f-budget').value = isEdit && ev.budget != null ? ev.budget : '';
    $('f-description').value = isEdit ? ev.description : '';

    var stageRows;
    if (isEdit) {
      var used = {};
      ev.stages.forEach(function (s) { used[s.label] = true; });
      stageRows = STAGES_DEFAULT.map(function (label) {
        return { label: label, used: !!used[label] };
      });
      // tahapan kustom (di luar standar) tetap ditampilkan
      ev.stages.forEach(function (s) {
        if (STAGES_DEFAULT.indexOf(s.label) === -1) stageRows.push({ label: s.label, used: true });
      });
    } else {
      stageRows = STAGES_DEFAULT.map(function (label) { return { label: label, used: true }; });
    }
    $('f-stages').innerHTML = stageCheckboxesHTML(stageRows);
    $('modal-form').hidden = false;
    $('f-name').focus();
  }
  function closeForm() { $('modal-form').hidden = true; }

  $('event-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('f-id').value;
    var start = $('f-start').value, end = $('f-end').value;
    if (end < start) {
      alert('Tanggal selesai tidak boleh sebelum tanggal mulai.');
      return;
    }
    var checked = Array.prototype.slice.call($('f-stages').querySelectorAll('input[type="checkbox"]'));
    var labels = checked.filter(function (c) { return c.checked; })
      .map(function (c) { return c.closest('label').textContent.trim(); });
    if (labels.length === 0) labels = STAGES_DEFAULT.slice();

    var existing = id ? events.find(function (ev) { return ev.id === id; }) : null;
    var stages = labels.map(function (label) {
      var prev = existing && existing.stages ? existing.stages.find(function (s) { return s.label === label; }) : null;
      return { label: label, done: prev ? prev.done : false };
    });

    var data = {
      name: $('f-name').value.trim(),
      category: $('f-category').value,
      status: $('f-status').value,
      unit: $('f-unit').value.trim(),
      pic: $('f-pic').value.trim(),
      startDate: start,
      endDate: end,
      location: $('f-location').value.trim(),
      priority: $('f-priority').value,
      targetParticipants: $('f-participants').value === '' ? null : parseInt($('f-participants').value, 10),
      budget: $('f-budget').value === '' ? null : parseInt($('f-budget').value, 10),
      description: $('f-description').value.trim(),
      stages: stages
    };

    if (existing) {
      var before = progressOf(existing);
      Object.assign(existing, data);
      var after = progressOf(existing);
      existing.history.push({
        ts: new Date().toISOString(),
        note: 'Acara diubah' + (before !== after ? ' (progres ' + before + '% → ' + after + '%)' : ''),
        progress: after
      });
    } else {
      var ev = Object.assign({ id: uid(), history: [] }, data);
      ev.history.push({ ts: new Date().toISOString(), note: 'Acara dibuat', progress: progressOf(ev) });
      events.push(ev);
    }
    saveEvents();
    closeForm();
    closeDetail();
    renderAll();
  });
  $('btn-cancel-form').addEventListener('click', closeForm);
  $('btn-add').addEventListener('click', function () { openForm(null); });

  /* ---------- detail acara ---------- */
  function openDetail(id) {
    var ev = events.find(function (e) { return e.id === id; });
    if (!ev) return;
    detailId = id;
    renderDetail(ev);
    $('modal-detail').hidden = false;
  }
  function closeDetail() {
    $('modal-detail').hidden = true;
    detailId = null;
  }
  function renderDetail(ev) {
    $('detail-name').textContent = ev.name;
    $('detail-meta').textContent = ev.category + ' · ' + (ev.unit || '—') +
      (ev.pic ? ' · PIC: ' + ev.pic : '');
    var rows = [
      ['Jadwal', fmtDate(ev.startDate) + (ev.endDate !== ev.startDate ? ' — ' + fmtDate(ev.endDate) : '')],
      ['Lokasi', ev.location || '—'],
      ['Status', ev.status],
      ['Prioritas', ev.priority],
      ['Target Peserta', ev.targetParticipants != null ? ev.targetParticipants + ' orang' : '—'],
      ['Anggaran', fmtRupiah(ev.budget)],
      ['Deskripsi', ev.description || '—']
    ];
    $('detail-grid').innerHTML = rows.map(function (r) {
      return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('');
    var p = progressOf(ev);
    $('detail-progress-text').textContent = p + '%';
    $('detail-progress-fill').style.width = p + '%';

    $('detail-stages').innerHTML = ev.stages.map(function (s, i) {
      return '<li><label class="stage-check"><input type="checkbox" data-stage="' + i + '"' +
        (s.done ? ' checked' : '') + '> <span class="' + (s.done ? 'done' : '') + '">' + esc(s.label) + '</span></label></li>';
    }).join('') || '<li>Belum ada tahapan.</li>';

    $('detail-stages').querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var before = progressOf(ev);
        ev.stages[+cb.dataset.stage].done = cb.checked;
        var after = progressOf(ev);
        ev.history.push({
          ts: new Date().toISOString(),
          note: 'Tahapan "' + ev.stages[+cb.dataset.stage].label + '" ' +
            (cb.checked ? 'diselesaikan' : 'dibatalkan penyelesaiannya') +
            ' (progres ' + before + '% → ' + after + '%)',
          progress: after
        });
        saveEvents();
        renderDetail(ev);
        renderAll();
      });
    });

    var hist = ev.history.slice().reverse();
    $('detail-history').innerHTML = hist.length
      ? hist.map(function (h) {
          return '<li><span class="hist-time">' + esc(fmtDateTime(h.ts)) + '</span> — ' +
            esc(h.note) + ' <em>(' + h.progress + '%)</em></li>';
        }).join('')
      : '<li>Belum ada riwayat.</li>';
  }
  $('btn-close-detail').addEventListener('click', closeDetail);
  $('btn-edit-event').addEventListener('click', function () {
    if (detailId) { closeDetail(); openForm(detailId); }
  });
  $('btn-delete-event').addEventListener('click', function () {
    if (!detailId) return;
    var ev = events.find(function (e) { return e.id === detailId; });
    if (ev && confirm('Hapus acara "' + ev.name + '"? Tindakan ini tidak bisa dibatalkan.')) {
      events = events.filter(function (e) { return e.id !== detailId; });
      saveEvents();
      closeDetail();
      renderAll();
    }
  });

  /* ---------- ekspor CSV ---------- */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  $('btn-export').addEventListener('click', function () {
    var f = getFilters();
    var rows = events.filter(function (ev) { return eventMatchesFilters(ev, f); });
    var header = ['Nama Acara', 'Kategori', 'Status', 'Unit Kerja', 'PIC', 'Tanggal Mulai',
      'Tanggal Selesai', 'Lokasi', 'Prioritas', 'Target Peserta', 'Anggaran (Rp)',
      'Progres (%)', 'Tahapan Selesai', 'Deskripsi'];
    var lines = [header.map(csvCell).join(',')];
    rows.forEach(function (ev) {
      var doneStages = ev.stages.filter(function (s) { return s.done; }).map(function (s) { return s.label; }).join('; ');
      lines.push([
        ev.name, ev.category, ev.status, ev.unit, ev.pic, ev.startDate, ev.endDate,
        ev.location, ev.priority, ev.targetParticipants, ev.budget, progressOf(ev),
        doneStages, ev.description
      ].map(csvCell).join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'event-management-' + todayStr() + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  /* ---------- navigasi & filter ---------- */
  $('cal-prev').addEventListener('click', function () {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    selectedDate = null;
    renderAll();
  });
  $('cal-next').addEventListener('click', function () {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    selectedDate = null;
    renderAll();
  });
  ['filter-q', 'filter-status', 'filter-category', 'filter-unit'].forEach(function (id) {
    $(id).addEventListener('input', renderList);
    $(id).addEventListener('change', renderList);
  });
  $('btn-clear-filters').addEventListener('click', function () {
    $('filter-q').value = '';
    $('filter-status').value = '';
    $('filter-category').value = '';
    $('filter-unit').value = '';
    selectedDate = null;
    renderAll();
  });
  document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
    bd.addEventListener('click', function (e) {
      if (e.target === bd) { bd.hidden = true; detailId = null; }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeForm(); closeDetail(); }
  });

  /* ---------- init ---------- */
  renderAll();
})();
