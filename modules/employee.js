function calcEmpComm() {
  const sales = parseThai((el('emp-sales') || {}).value);
  const rate = parseFloat((el('emp-rate') || {}).value) || 0;
  const comm = sales * rate / 100;
  const wht = comm * 0.05;
  const net = comm - wht;
  if (el('emp-calc-comm')) el('emp-calc-comm').textContent = `฿ ${fmtBaht(comm)}`;
  if (el('emp-calc-wht')) el('emp-calc-wht').textContent = `-฿ ${fmtBaht(wht)}`;
  if (el('emp-calc-net')) el('emp-calc-net').textContent = `฿ ${fmtBaht(net)}`;
}

function saveEmployee() {
  const name = (el('emp-name') || {}).value;
  const month = (el('emp-month') || {}).value;
  const sales = parseThai((el('emp-sales') || {}).value);
  const rate = parseFloat((el('emp-rate') || {}).value) || 0;
  const status = (el('emp-pay-status') || {}).value || 'รอจ่าย';
  const comm = sales * rate / 100;
  const wht = comm * 0.05;
  const net = comm - wht;

  if (!name || !month) { showToast('กรุณาเลือกพนักงานและเดือน', 'error'); return; }

  const existing = storageGet(KEYS.EMPLOYEE).find(r => r.name === name && r.month === month && r.status === 'จ่ายแล้ว');
  if (existing) {
    showToast(`⚠️ ${name} ได้รับ Commission เดือน ${formatMonth(month)} ไปแล้ว`, 'error'); return;
  }

  storageAdd(KEYS.EMPLOYEE, { name, month, sales, rate, comm, wht, net, status });
  renderEmployee();
  closeModal('modal-add-employee');
  showToast('บันทึก Commission พนักงานสำเร็จ');
  ['emp-month','emp-sales','emp-rate'].forEach(id => { if (el(id)) el(id).value = ''; });
  if (el('emp-calc-comm')) el('emp-calc-comm').textContent = '฿ 0.00';
  if (el('emp-calc-wht')) el('emp-calc-wht').textContent = '-฿ 0.00';
  if (el('emp-calc-net')) el('emp-calc-net').textContent = '฿ 0.00';
}

function deleteEmployee(id) {
  if (!confirm('ลบรายการนี้?')) return;
  storageDelete(KEYS.EMPLOYEE, id);
  renderEmployee();
}

function updateEmpStatus(id, status) {
  storageUpdate(KEYS.EMPLOYEE, id, { status });
  renderEmployee();
}

function renderEmployee() {
  const tbody = el('employee-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.EMPLOYEE);
  tbody.innerHTML = data.length ? data.map(r => {
    const dupCheck = storageGet(KEYS.EMPLOYEE).filter(x => x.name === r.name && x.month === r.month && x.status === 'จ่ายแล้ว').length;
    return `<tr>
      <td>${formatMonth(r.month)}</td>
      <td>${r.name}</td>
      <td>-</td>
      <td class="text-right">${fmtBaht(r.sales)}</td>
      <td class="text-right">${r.rate}%</td>
      <td class="text-right">${fmtBaht(r.comm)}</td>
      <td class="text-right text-danger">${fmtBaht(r.wht)}</td>
      <td class="text-right text-success">${fmtBaht(r.net)}</td>
      <td>
        <select class="select-status" onchange="updateEmpStatus('${r.id}',this.value)">
          <option ${r.status==='รอจ่าย'?'selected':''}>รอจ่าย</option>
          <option ${r.status==='จ่ายแล้ว'?'selected':''}>จ่ายแล้ว</option>
        </select>
      </td>
      <td class="text-center">${dupCheck > 1 ? '<span class="badge badge-warn">⚠️ ซ้ำ</span>' : '<span class="badge badge-ok">✓</span>'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteEmployee('${r.id}')">ลบ</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="11" class="empty-state">ยังไม่มีข้อมูล Commission พนักงาน</td></tr>';
}

function onEmpNameChange() {
  const sel = el('emp-name');
  const rateEl = el('emp-rate');
  if (!sel || !rateEl) return;
  const opt = sel.options[sel.selectedIndex];
  if (opt && opt.dataset.rate) { rateEl.value = opt.dataset.rate; calcEmpComm(); }
}

function exportEmployeeCSV() {
  const data = storageGet(KEYS.EMPLOYEE);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['month','name','sales','rate','comm','wht','net','status'], `ASB_Employee_${today()}.csv`);
}

function initEmployee() {
  renderEmployee();
  const salesEl = el('emp-sales');
  const rateEl = el('emp-rate');
  const nameEl = el('emp-name');
  if (salesEl) salesEl.addEventListener('input', calcEmpComm);
  if (rateEl) rateEl.addEventListener('input', calcEmpComm);
  if (nameEl) nameEl.addEventListener('change', onEmpNameChange);
}
