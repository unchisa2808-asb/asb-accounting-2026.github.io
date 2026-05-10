function saveInsurer() {
  const name = (el('ins-name') || {}).value.trim();
  const code = (el('ins-id') || {}).value.trim();
  const r1 = parseFloat((el('ins-r1') || {}).value) || 20;
  const r2 = parseFloat((el('ins-r2') || {}).value) || 15;
  const r3 = parseFloat((el('ins-r3') || {}).value) || 12;
  const r4 = parseFloat((el('ins-r4') || {}).value) || 5;
  const payment_cycle = (el('ins-cycle') || {}).value;
  const account = (el('ins-account') || {}).value.trim();

  if (!name) { showToast('กรุณากรอกชื่อบริษัทประกัน', 'error'); return; }
  storageAdd(KEYS.INSURERS, { name, code, r1, r2, r3, r4, payment_cycle, account });
  renderInsurers();
  closeModal('modal-add-insurer');
  populateInsurerDropdowns();
  showToast('บันทึกบริษัทประกันสำเร็จ');
  ['ins-id','ins-name','ins-r1','ins-r2','ins-r3','ins-r4','ins-account'].forEach(id => { if (el(id)) el(id).value = ''; });
}

function deleteInsurer(id) {
  if (!confirm('ลบบริษัทประกันนี้?')) return;
  storageDelete(KEYS.INSURERS, id);
  renderInsurers();
  populateInsurerDropdowns();
}

function renderInsurers() {
  const tbody = el('insurer-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.INSURERS);
  tbody.innerHTML = data.length ? data.map(r => `
    <tr>
      <td><code>${r.code || '-'}</code></td>
      <td>${r.name}</td>
      <td class="text-right">${r.r1}%</td>
      <td class="text-right">${r.r2}%</td>
      <td class="text-right">${r.r3}%</td>
      <td class="text-right">${r.r4}%</td>
      <td>${r.payment_cycle || '-'}</td>
      <td><code>${r.account || '-'}</code></td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteInsurer('${r.id}')">ลบ</button></td>
    </tr>`).join('') : '<tr><td colspan="9" class="empty-state">ยังไม่มีข้อมูล — คลิก "+ เพิ่ม" เพื่อเริ่มต้น</td></tr>';
}

function saveEmpMaster() {
  const name = (el('em-name') || {}).value.trim();
  const code = (el('em-id') || {}).value.trim();
  const position = (el('em-type') || {}).value;
  const commission_rate = parseFloat((el('em-rate') || {}).value) || 0;
  const conditions = (el('em-cond') || {}).value.trim();

  if (!name) { showToast('กรุณากรอกชื่อพนักงาน', 'error'); return; }
  storageAdd(KEYS.EMP_MASTER, { name, code, position, commission_rate, conditions });
  renderEmpMaster();
  closeModal('modal-add-emp-master');
  populateEmpDropdowns();
  showToast('บันทึกข้อมูลพนักงานสำเร็จ');
  ['em-id','em-name','em-rate','em-cond'].forEach(id => { if (el(id)) el(id).value = ''; });
}

function deleteEmpMaster(id) {
  if (!confirm('ลบข้อมูลพนักงานนี้?')) return;
  storageDelete(KEYS.EMP_MASTER, id);
  renderEmpMaster();
  populateEmpDropdowns();
}

function renderEmpMaster() {
  const tbody = el('emp-master-tbody');
  if (!tbody) return;
  const data = storageGet(KEYS.EMP_MASTER);
  tbody.innerHTML = data.length ? data.map(r => `
    <tr>
      <td><code>${r.code || '-'}</code></td>
      <td>${r.name}</td>
      <td>${r.position || '-'}</td>
      <td class="text-right">${r.commission_rate}%</td>
      <td>${r.conditions || '-'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteEmpMaster('${r.id}')">ลบ</button></td>
    </tr>`).join('') : '<tr><td colspan="6" class="empty-state">ยังไม่มีข้อมูลพนักงาน</td></tr>';
}

function populateInsurerDropdowns() {
  const data = storageGet(KEYS.INSURERS);
  const opts = '<option value="">-- เลือกบริษัทประกัน --</option>' + data.map(r => `<option value="${r.name}">${r.name}</option>`).join('');
  ['c-insurer','ar-insurer','doc-insurer'].forEach(id => {
    const s = el(id); if (s) s.innerHTML = opts;
  });
}

function populateEmpDropdowns() {
  const data = storageGet(KEYS.EMP_MASTER);
  const opts = '<option value="">-- เลือกพนักงาน --</option>' + data.map(r => `<option value="${r.name}" data-rate="${r.commission_rate}">${r.name}</option>`).join('');
  const s = el('emp-name'); if (s) s.innerHTML = opts;
}

function initMaster() {
  renderInsurers();
  renderEmpMaster();
}
