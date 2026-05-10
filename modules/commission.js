const DEFAULT_RATES = { 'ชั้น 1': 20, 'ชั้น 2+': 15, 'ชั้น 3': 12, 'พ.ร.บ.': 5 };

function getInsurerRate(insurerName, type) {
  const insurers = storageGet(KEYS.INSURERS);
  const ins = insurers.find(i => i.name === insurerName);
  if (ins) {
    const map = { 'ชั้น 1': ins.r1, 'ชั้น 2+': ins.r2, 'ชั้น 3': ins.r3, 'พ.ร.บ.': ins.r4 };
    return parseFloat(map[type]) || DEFAULT_RATES[type] || 15;
  }
  return DEFAULT_RATES[type] || 15;
}

function saveCommission() {
  const month = (el('c-month') || {}).value;
  const insurer = (el('c-insurer') || {}).value;
  const type = (el('c-type') || {}).value;
  const premium = parseThai((el('c-premium') || {}).value);
  const actual = parseThai((el('c-received') || {}).value);
  const notes = (el('c-note') || {}).value.trim();

  if (!insurer || !month) { showToast('กรุณาเลือกบริษัทประกันและเดือน', 'error'); return; }

  const rate = getInsurerRate(insurer, type);
  const expected = premium * rate / 100;
  const diff = actual - expected;
  const status = Math.abs(diff) < 1 ? 'ตรงกัน' : diff > 0 ? 'ได้รับมากกว่า' : 'ยังไม่ครบ';

  storageAdd(KEYS.COMMISSION, { insurer, month, type, premium, rate, expected, actual, diff, status, notes });
  renderCommission();
  closeModal('modal-add-commission');
  showToast('บันทึกค่านายหน้าสำเร็จ');
  updateBadges();
  ['c-month','c-insurer','c-type','c-premium','c-received','c-note'].forEach(id => { if (el(id)) el(id).value = ''; });
}

function deleteCommission(id) {
  if (!confirm('ลบรายการนี้?')) return;
  storageDelete(KEYS.COMMISSION, id);
  renderCommission();
  updateBadges();
}

function renderCommission() {
  const tbody = el('commission-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.COMMISSION);

  tbody.innerHTML = data.length ? data.map(r => {
    const cls = r.status === 'ตรงกัน' ? 'badge-ok' : r.status === 'ได้รับมากกว่า' ? 'badge-info' : 'badge-warn';
    return `<tr>
      <td>${formatMonth(r.month)}</td>
      <td>${r.insurer}</td>
      <td>${r.type || '-'}</td>
      <td class="text-right">${fmtBaht(r.premium)}</td>
      <td class="text-right">${fmtBaht(r.expected)} <small class="text-muted">(${r.rate || 0}%)</small></td>
      <td class="text-right">${fmtBaht(r.actual)}</td>
      <td class="text-right ${r.diff < 0 ? 'text-danger' : 'text-success'}">${fmtBaht(r.diff)}</td>
      <td><span class="badge ${cls}">${r.status}</span></td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteCommission('${r.id}')">ลบ</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="9" class="empty-state">ยังไม่มีข้อมูลค่านายหน้า — คลิก "+ เพิ่มรายการ"</td></tr>';

  renderCommissionSummary(data);
}

function renderCommissionSummary(data) {
  const sum = el('commission-summary');
  if (!sum) return;
  if (!data.length) { sum.innerHTML = ''; return; }
  const totalExpected = data.reduce((s, r) => s + (r.expected || 0), 0);
  const totalActual = data.reduce((s, r) => s + (r.actual || 0), 0);
  const totalDiff = totalActual - totalExpected;
  const pending = data.filter(r => r.status === 'ยังไม่ครบ').length;
  sum.innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Commission คาดหวัง</div><div class="kpi-value">${fmtBaht(totalExpected)}</div></div>
    <div class="kpi-card"><div class="kpi-label">รับจริง</div><div class="kpi-value">${fmtBaht(totalActual)}</div></div>
    <div class="kpi-card"><div class="kpi-label">ผลต่างรวม</div><div class="kpi-value" style="color:${totalDiff<0?'var(--danger)':'var(--success)'}">${fmtBaht(totalDiff)}</div></div>`;
}

function exportCommissionCSV() {
  const data = storageGet(KEYS.COMMISSION);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['month','insurer','type','premium','expected','actual','diff','status','notes'], `ASB_Commission_${today()}.csv`);
}

function initCommission() {
  renderCommission();
}
