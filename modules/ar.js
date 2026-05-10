function saveAR() {
  const customer = (el('ar-name') || {}).value.trim();
  const policy = (el('ar-policy') || {}).value.trim();
  const insurer = (el('ar-insurer') || {}).value;
  const amount = parseThai((el('ar-amount') || {}).value);
  const due_date = (el('ar-due') || {}).value;
  const owner = (el('ar-owner') || {}).value.trim();
  const status = (el('ar-status') || {}).value || 'ค้างชำระ';

  if (!customer || !due_date || !amount) {
    showToast('กรุณากรอกชื่อลูกค้า วันครบกำหนด และจำนวนเงิน', 'error'); return;
  }
  storageAdd(KEYS.AR, { customer, policy, insurer, amount, due_date, owner, status });
  renderAR();
  closeModal('modal-add-ar');
  showToast('บันทึก AR สำเร็จ');
  updateBadges();
  ['ar-name','ar-policy','ar-insurer','ar-amount','ar-due','ar-owner'].forEach(id => { if (el(id)) el(id).value = ''; });
}

function deleteAR(id) {
  if (!confirm('ลบรายการนี้?')) return;
  storageDelete(KEYS.AR, id);
  renderAR();
  updateBadges();
}

function updateARStatus(id, status) {
  storageUpdate(KEYS.AR, id, { status });
  renderAR();
  updateBadges();
}

function renderAR() {
  const tbody = el('ar-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.AR);

  tbody.innerHTML = data.length ? data.map(r => {
    const days = daysDiff(r.due_date);
    const bucket = agingBucket(days);
    const cls = agingClass(days);
    return `<tr>
      <td>${r.customer}</td>
      <td><code>${r.policy || '-'}</code></td>
      <td>${r.insurer || '-'}</td>
      <td class="text-right">${fmtBaht(r.amount)}</td>
      <td>${fmtDate(r.due_date)}</td>
      <td class="text-right">${days !== null ? days : '-'}</td>
      <td><span class="badge ${cls}">${bucket}</span></td>
      <td>
        <select class="select-status" onchange="updateARStatus('${r.id}',this.value)">
          <option ${r.status==='ค้างชำระ'?'selected':''}>ค้างชำระ</option>
          <option ${r.status==='ชำระแล้ว'?'selected':''}>ชำระแล้ว</option>
          <option ${r.status==='ผ่อนชำระ'?'selected':''}>ผ่อนชำระ</option>
        </select>
      </td>
      <td>${r.owner || '-'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteAR('${r.id}')">ลบ</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="10" class="empty-state">ยังไม่มีข้อมูล AR</td></tr>';

  renderARSummary(data);
}

function renderARSummary(data) {
  const sum = el('aging-summary');
  if (!sum) return;
  const buckets = { 'ยังไม่ถึงกำหนด': 0, '0-30 วัน': 0, '31-60 วัน': 0, '61-90 วัน': 0, '>90 วัน': 0 };
  const pending = data.filter(r => r.status === 'ค้างชำระ');
  pending.forEach(r => {
    const b = agingBucket(daysDiff(r.due_date));
    if (buckets[b] !== undefined) buckets[b] += r.amount;
  });
  const totalPending = pending.reduce((s, r) => s + r.amount, 0);

  const clsMap = { 'ยังไม่ถึงกำหนด': 'bucket-current', '0-30 วัน': 'bucket-30', '31-60 วัน': 'bucket-60', '61-90 วัน': 'bucket-90', '>90 วัน': 'bucket-over' };
  sum.innerHTML = Object.entries(buckets).map(([k, v]) =>
    `<div class="aging-card ${clsMap[k]}"><div class="aging-label">${k}</div><div class="aging-amount">${fmtBaht(v)}</div></div>`
  ).join('') + `<div class="aging-card" style="border:2px solid var(--primary)">
    <div class="aging-label fw-bold">รวมค้างชำระ</div>
    <div class="aging-amount" style="color:var(--primary)">${fmtBaht(totalPending)}</div>
  </div>`;

  if (window.arChart) {
    window.arChart.data.datasets[0].data = Object.values(buckets);
    window.arChart.update();
  }
}

function exportARCSV() {
  const data = storageGet(KEYS.AR);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['customer','policy','insurer','amount','due_date','status','owner'], `ASB_AR_${today()}.csv`);
}

function initAR() {
  renderAR();
}
