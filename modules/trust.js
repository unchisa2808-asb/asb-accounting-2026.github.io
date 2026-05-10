function saveTrust() {
  const date = (el('t-date') || {}).value;
  const description = (el('t-desc') || {}).value.trim();
  const in_amount = parseThai((el('t-dr') || {}).value);
  const out_amount = parseThai((el('t-cr') || {}).value);
  const company_bal = parseThai((el('t-co-balance') || {}).value);
  const approved_by = (el('t-approver') || {}).value.trim();

  if (!date || !description) {
    showToast('กรุณากรอกวันที่และรายการ', 'error'); return;
  }
  if (out_amount > 100000 && !approved_by) {
    showToast('การโอนออกมากกว่า 100,000 บาท ต้องระบุผู้อนุมัติ', 'error'); return;
  }
  storageAdd(KEYS.TRUST, { date, description, in_amount, out_amount, company_bal, approved_by });
  renderTrust();
  closeModal('modal-add-trust');
  showToast('บันทึก Trust Account สำเร็จ');
  ['t-date','t-desc','t-dr','t-cr','t-co-balance','t-approver','t-voucher'].forEach(id => { if (el(id)) el(id).value = ''; });
  if (el('trust-approval-warn')) el('trust-approval-warn').style.display = 'none';
}

function deleteTrust(id) {
  if (!confirm('ลบรายการนี้?')) return;
  storageDelete(KEYS.TRUST, id);
  renderTrust();
}

function checkTrustApproval() {
  const warn = el('trust-approval-warn');
  const crEl = el('t-cr');
  if (!warn || !crEl) return;
  warn.style.display = parseThai(crEl.value) > 100000 ? 'block' : 'none';
}

function renderTrust() {
  const tbody = el('trust-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.TRUST).sort((a, b) => new Date(a.date) - new Date(b.date));

  let running = 0;
  tbody.innerHTML = data.length ? data.map(r => {
    running += r.in_amount - r.out_amount;
    const needsApproval = r.out_amount > 100000;
    const trustBal = running;
    const diff = r.company_bal ? Math.abs(trustBal - r.company_bal) : 0;
    const balanced = diff < 1;
    return `<tr class="${!balanced && r.company_bal ? 'row-warn' : ''}">
      <td>${fmtDate(r.date)}</td>
      <td>${r.description}</td>
      <td class="text-right text-success">${r.in_amount ? fmtBaht(r.in_amount) : '-'}</td>
      <td class="text-right text-danger">${r.out_amount ? fmtBaht(r.out_amount) : '-'}</td>
      <td class="text-right">${fmtBaht(running)}</td>
      <td class="text-right">${r.company_bal ? fmtBaht(r.company_bal) : '-'}</td>
      <td class="text-center ${r.company_bal && !balanced ? 'text-danger' : 'text-success'}">${r.company_bal ? (balanced ? '✓' : '⚠️') : '-'}</td>
      <td>${needsApproval ? `<small class="badge badge-warn">⚠️ ${r.approved_by || '?'}</small>` : '-'}</td>
      <td class="text-center"><span class="badge ${balanced || !r.company_bal ? 'badge-ok' : 'badge-warn'}">${balanced || !r.company_bal ? '✓' : 'ตรวจสอบ'}</span></td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteTrust('${r.id}')">ลบ</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="10" class="empty-state">ยังไม่มีข้อมูล Trust Account</td></tr>';

  const sumEl = el('trust-kpis');
  if (sumEl) {
    const totalIn = data.reduce((s, r) => s + r.in_amount, 0);
    const totalOut = data.reduce((s, r) => s + r.out_amount, 0);
    sumEl.innerHTML = `
      <div class="kpi-card"><div class="kpi-label">รวมรับเข้า</div><div class="kpi-value text-success">${fmtBaht(totalIn)}</div></div>
      <div class="kpi-card"><div class="kpi-label">รวมจ่ายออก</div><div class="kpi-value text-danger">${fmtBaht(totalOut)}</div></div>
      <div class="kpi-card"><div class="kpi-label">ยอด Trust สุทธิ</div><div class="kpi-value" style="color:${totalIn-totalOut>=0?'var(--success)':'var(--danger)'}">${fmtBaht(totalIn-totalOut)}</div></div>`;
  }
}

function exportTrustCSV() {
  const data = storageGet(KEYS.TRUST);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['date','description','in_amount','out_amount','company_bal','approved_by'], `ASB_Trust_${today()}.csv`);
}

function initTrust() {
  renderTrust();
  const crEl = el('t-cr');
  if (crEl) crEl.addEventListener('input', checkTrustApproval);
}
