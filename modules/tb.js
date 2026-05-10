function handleTBFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const wb = XLSX.read(e.target.result, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const rows = parseTBRows(raw);
      if (!rows.length) { showToast('ไม่พบข้อมูลงบทดลอง — ตรวจสอบรูปแบบไฟล์', 'error'); return; }
      storageSet(KEYS.TB, rows);
      renderTB(rows);
      showToast(`นำเข้าสำเร็จ ${rows.length} บัญชี`);
      updateBadges();
    } catch (err) {
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
}

function parseTBRows(raw) {
  const ACCT_RE = /^\d{4}-\d{2}$/;
  const rows = [];
  for (const row of raw) {
    const code = String(row[0] || '').trim();
    if (!ACCT_RE.test(code)) continue;
    const r = {
      account_code: code,
      account_name: String(row[1] || '').trim(),
      open_dr: toNum(row[2]),
      open_cr: toNum(row[3]),
      period_dr: toNum(row[4]),
      period_cr: toNum(row[5]),
      close_dr: toNum(row[6]),
      close_cr: toNum(row[7]),
    };
    r.close_balance = r.close_dr - r.close_cr;
    const openNet = r.open_dr - r.open_cr;
    const periodNet = r.period_dr - r.period_cr;
    const closeNet = r.close_dr - r.close_cr;
    r.check_ok = Math.abs(openNet + periodNet - closeNet) <= 0.10;
    r.category = accountCategory(code);
    rows.push(r);
  }
  return rows;
}

function toNum(v) {
  if (v === '' || v === '-' || v === null || v === undefined) return 0;
  return parseFloat(String(v).replace(/,/g, '')) || 0;
}

function accountCategory(code) {
  return { '1': 'สินทรัพย์', '2': 'หนี้สิน', '3': 'ทุน', '4': 'รายได้', '5': 'ค่าใช้จ่าย' }[code[0]] || '-';
}

function renderTB(rows) {
  if (!rows) rows = storageGet(KEYS.TB);
  const tbody = el('tb-tbody');
  if (!tbody) return;

  const card = el('tb-summary-card');
  if (card) card.style.display = rows.length ? 'block' : 'none';

  const totalDr = rows.reduce((s, r) => s + r.close_dr, 0);
  const totalCr = rows.reduce((s, r) => s + r.close_cr, 0);
  const balanced = Math.abs(totalDr - totalCr) < 1;
  const problems = rows.filter(r => !r.check_ok).length;

  const kpi = el('tb-summary-kpi');
  if (kpi) {
    kpi.innerHTML = `
      <div class="kpi-card"><div class="kpi-label">จำนวนบัญชี</div><div class="kpi-value">${rows.length.toLocaleString()}</div></div>
      <div class="kpi-card"><div class="kpi-label">รวม Closing Dr</div><div class="kpi-value">${fmtBaht(totalDr)}</div></div>
      <div class="kpi-card"><div class="kpi-label">รวม Closing Cr</div><div class="kpi-value">${fmtBaht(totalCr)}</div></div>
      <div class="kpi-card"><div class="kpi-label">สถานะ</div><div class="kpi-value" style="color:${balanced?'var(--success)':'var(--danger)'}">${balanced?'✓ สมดุล':'⚠️ ไม่สมดุล'}${problems?' — '+problems+' บัญชีผิดปกติ':''}</div></div>`;
  }

  tbody.innerHTML = rows.map(r => `
    <tr style="${!r.check_ok?'background:#fff5f5':''}">
      <td><code>${r.account_code}</code></td>
      <td>${r.account_name}</td>
      <td>${r.category}</td>
      <td class="text-right">${fmtBaht(r.open_dr)}</td>
      <td class="text-right">${fmtBaht(r.open_cr)}</td>
      <td class="text-right">${fmtBaht(r.period_dr)}</td>
      <td class="text-right">${fmtBaht(r.period_cr)}</td>
      <td class="text-right">${fmtBaht(r.close_dr)}</td>
      <td class="text-right">${fmtBaht(r.close_cr)}</td>
      <td class="text-right ${r.close_balance < 0 ? 'text-danger' : ''}">${fmtBaht(r.close_balance)}</td>
      <td class="text-center">${r.check_ok ? '<span class="badge badge-ok">✓</span>' : '<span class="badge badge-warn">⚠️</span>'}</td>
    </tr>`).join('');
}

function clearTBData() {
  if (!confirm('ล้างข้อมูลงบทดลองทั้งหมด?')) return;
  storageSet(KEYS.TB, []);
  renderTB([]);
  showToast('ล้างข้อมูลแล้ว');
}

function exportTBData() {
  const rows = storageGet(KEYS.TB);
  if (!rows.length) { showToast('ยังไม่มีข้อมูล', 'error'); return; }
  downloadCSV(rows, ['account_code','account_name','category','open_dr','open_cr','period_dr','period_cr','close_dr','close_cr','close_balance'], `ASB_TB_${today()}.csv`);
}

function downloadTBTemplate() {
  showToast('Template ดาวน์โหลดจากโปรแกรม Express ได้โดยตรง (Export งบทดลอง)');
}

function initTB() {
  const rows = storageGet(KEYS.TB);
  if (rows.length) renderTB(rows);

  const zone = el('tb-upload-zone');
  const fileInput = el('tb-file');
  if (zone && fileInput) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.style.borderColor = 'var(--primary)'; });
    zone.addEventListener('dragleave', () => { zone.style.borderColor = ''; });
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.style.borderColor = '';
      const f = e.dataTransfer.files[0];
      if (f) { fileInput.files = e.dataTransfer.files; handleTBFile(fileInput); }
    });
  }
}
