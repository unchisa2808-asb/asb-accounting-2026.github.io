function calcVAT() {
  const sales = parseThai((el('vat-sales') || {}).value);
  const purchase = parseThai((el('vat-purchase') || {}).value);
  const outputVAT = sales * 0.07;
  const inputVAT = purchase * 0.07;
  const vatDue = outputVAT - inputVAT;
  if (el('vat-calc')) el('vat-calc').textContent = `฿ ${fmtBaht(vatDue)} บาท`;

  const month = (el('vat-month') || {}).value;
  if (month) {
    const [y, m] = month.split('-').map(Number);
    const due = getPP30Due(y, m);
    if (el('vat-due-label')) el('vat-due-label').textContent = `Due PP30: ${fmtDate(due)} (${formatMonth(month)})`;
  }
}

function saveVAT() {
  const month = (el('vat-month') || {}).value;
  const sales_base = parseThai((el('vat-sales') || {}).value);
  const purchase_base = parseThai((el('vat-purchase') || {}).value);
  const output_vat = sales_base * 0.07;
  const input_vat = purchase_base * 0.07;
  const vat_due = output_vat - input_vat;
  const filed_date = (el('vat-filed') || {}).value;
  const receipt_no = (el('vat-receipt') || {}).value.trim();

  if (!month) { showToast('กรุณาเลือกเดือน', 'error'); return; }

  const [y, m] = month.split('-').map(Number);
  const due_date = getPP30Due(y, m);
  const late = filed_date && filed_date > due_date;

  storageAdd(KEYS.VAT, { month, sales_base, purchase_base, output_vat, input_vat, vat_due, due_date, filed_date, receipt_no, late });
  renderVAT();
  closeModal('modal-add-vat');
  showToast('บันทึก VAT สำเร็จ');
  ['vat-month','vat-sales','vat-purchase','vat-filed','vat-receipt'].forEach(id => { if (el(id)) el(id).value = ''; });
  if (el('vat-calc')) el('vat-calc').textContent = '฿ 0.00';
  if (el('vat-due-label')) el('vat-due-label').textContent = '';
}

function deleteVAT(id) {
  storageDelete(KEYS.VAT, id);
  renderVAT();
}

function saveWHT() {
  const month = (el('wht-month') || {}).value;
  const form_type = (el('wht-type') || {}).value;
  const wht_amount = parseThai((el('wht-amount') || {}).value);
  const description = (el('wht-desc') || {}).value.trim();
  const filed_date = (el('wht-filed') || {}).value;

  if (!month || !form_type) { showToast('กรุณากรอกข้อมูลให้ครบ', 'error'); return; }
  const [y, m] = month.split('-').map(Number);
  const due_date = getPNDDue(y, m);
  const late = filed_date && filed_date > due_date;

  storageAdd(KEYS.WHT, { month, form_type, wht_amount, description, due_date, filed_date, late });
  renderWHT();
  closeModal('modal-add-wht');
  showToast('บันทึก WHT สำเร็จ');
  ['wht-month','wht-type','wht-amount','wht-desc','wht-filed'].forEach(id => { if (el(id)) el(id).value = ''; });
}

function deleteWHT(id) {
  storageDelete(KEYS.WHT, id);
  renderWHT();
}

function renderVAT() {
  const tbody = el('vat-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.VAT);
  tbody.innerHTML = data.length ? data.map(r => `
    <tr class="${r.late ? 'row-warn' : ''}">
      <td>${formatMonth(r.month)}</td>
      <td class="text-right">${fmtBaht(r.sales_base)}</td>
      <td class="text-right">${fmtBaht(r.output_vat)}</td>
      <td class="text-right">${fmtBaht(r.purchase_base)}</td>
      <td class="text-right">${fmtBaht(r.input_vat)}</td>
      <td class="text-right fw-bold">${fmtBaht(r.vat_due)}</td>
      <td>${fmtDate(r.due_date)}</td>
      <td>${r.filed_date ? fmtDate(r.filed_date) : '<span class="text-danger">ยังไม่ยื่น</span>'}</td>
      <td>${r.receipt_no || '-'}</td>
      <td>${r.late ? '<span class="badge badge-warn">ยื่นล่าช้า</span>' : !r.filed_date ? '<span class="badge badge-warn">รอยื่น</span>' : '<span class="badge badge-ok">✓ ยื่นแล้ว</span>'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteVAT('${r.id}')">ลบ</button></td>
    </tr>`).join('') : '<tr><td colspan="11" class="empty-state">ยังไม่มีข้อมูล VAT</td></tr>';
}

function renderWHT() {
  const tbody = el('wht-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.WHT);
  tbody.innerHTML = data.length ? data.map(r => `
    <tr class="${r.late ? 'row-warn' : ''}">
      <td>${formatMonth(r.month)}</td>
      <td><span class="badge badge-info">${r.form_type}</span></td>
      <td>${r.description || '-'}</td>
      <td class="text-right">${fmtBaht(r.wht_amount)}</td>
      <td>${fmtDate(r.due_date)}</td>
      <td>${r.filed_date ? fmtDate(r.filed_date) : '<span class="text-danger">ยังไม่ยื่น</span>'}</td>
      <td>${r.late ? '<span class="badge badge-warn">ล่าช้า</span>' : !r.filed_date ? '<span class="badge badge-warn">รอ</span>' : '<span class="badge badge-ok">✓</span>'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteWHT('${r.id}')">ลบ</button></td>
    </tr>`).join('') : '<tr><td colspan="8" class="empty-state">ยังไม่มีข้อมูล WHT</td></tr>';
}

function renderTaxCalendar(containerId) {
  const cal = el(containerId || 'vat-calendar');
  if (!cal) return;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const months = [];
  for (let i = -1; i <= 2; i++) {
    const d = new Date(y, m + i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() });
  }
  cal.innerHTML = months.map(({ year, month }) => {
    const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
    const pp30 = getPP30Due(year, month);
    const pnd = getPNDDue(year, month);
    const vatFiled = storageGet(KEYS.VAT).some(r => r.month === ym && r.filed_date);
    const whtFiled = storageGet(KEYS.WHT).some(r => r.month === ym && r.filed_date);
    return `<div class="tax-cal-item">
      <div class="tax-cal-month">${formatMonth(ym)}</div>
      <div class="tax-cal-row"><span>ภ.พ.30:</span><span>${fmtDate(pp30)}</span>
        <span class="badge ${vatFiled ? 'badge-ok' : 'badge-warn'}">${vatFiled ? 'ยื่นแล้ว' : 'รอยื่น'}</span>
      </div>
      <div class="tax-cal-row"><span>ภ.ง.ด.:</span><span>${fmtDate(pnd)}</span>
        <span class="badge ${whtFiled ? 'badge-ok' : 'badge-warn'}">${whtFiled ? 'ยื่นแล้ว' : 'รอยื่น'}</span>
      </div>
    </div>`;
  }).join('');
}

function exportVATCSV() {
  const data = storageGet(KEYS.VAT);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['month','sales_base','output_vat','purchase_base','input_vat','vat_due','due_date','filed_date','receipt_no'], `ASB_VAT_${today()}.csv`);
}

function initVAT() {
  renderVAT();
  renderWHT();
  renderTaxCalendar('vat-calendar');
  ['vat-sales','vat-purchase','vat-month'].forEach(id => {
    const e = el(id);
    if (e) e.addEventListener('input', calcVAT);
    if (e) e.addEventListener('change', calcVAT);
  });
}
