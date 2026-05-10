function fmtBaht(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString('th-TH', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function daysDiff(dateStr) {
  if (!dateStr) return null;
  const ms = Date.now() - new Date(dateStr).getTime();
  return Math.floor(ms / 86400000);
}

function agingBucket(days) {
  if (days === null) return '-';
  if (days < 0) return 'ยังไม่ถึงกำหนด';
  if (days <= 30) return '0-30 วัน';
  if (days <= 60) return '31-60 วัน';
  if (days <= 90) return '61-90 วัน';
  return '>90 วัน';
}

function agingClass(days) {
  if (days === null || days < 0) return 'bucket-current';
  if (days <= 30) return 'bucket-30';
  if (days <= 60) return 'bucket-60';
  if (days <= 90) return 'bucket-90';
  return 'bucket-over';
}

function parseThai(s) {
  if (s === null || s === undefined || s === '') return 0;
  if (typeof s === 'number') return s;
  return parseFloat(String(s).replace(/,/g, '')) || 0;
}

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

function downloadCSV(rows, headers, filename) {
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${(r[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const cssType = type === 'error' ? 'danger' : type;
  const t = document.createElement('div');
  t.className = 'toast ' + cssType;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
}

function getPP30Due(year, month) {
  return new Date(year, month, 23).toISOString().slice(0, 10);
}

function getPNDDue(year, month) {
  return new Date(year, month, 15).toISOString().slice(0, 10);
}

function formatMonth(ym) {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  return `${months[parseInt(m, 10) - 1]} ${parseInt(y, 10) + 543}`;
}

function el(id) { return document.getElementById(id); }

function showLoading(show, msg) {
  const overlay = el('loading-overlay');
  if (!overlay) return;
  if (show) {
    overlay.classList.add('show');
    const msgEl = el('loading-msg');
    if (msgEl) msgEl.textContent = msg || 'กำลังโหลด…';
  } else {
    overlay.classList.remove('show');
  }
}

function setSyncStatus(status) {
  const dot = document.querySelector('.cloud-dot');
  if (!dot) return;
  dot.className = 'cloud-dot ' + (status || 'online');
}
