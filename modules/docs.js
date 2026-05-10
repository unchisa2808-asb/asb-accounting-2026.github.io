function saveDoc() {
  const policy = (el('doc-policy') || {}).value.trim();
  const insurer = (el('doc-insurer') || {}).value.trim();
  const has_invoice = el('doc-invoice') ? el('doc-invoice').checked : false;
  const has_receipt = el('doc-receipt') ? el('doc-receipt').checked : false;
  const has_ao = el('doc-ao') ? el('doc-ao').checked : false;
  const has_other = el('doc-other') ? el('doc-other').checked : false;
  const notes = (el('doc-note') || {}).value.trim();

  if (!policy) { showToast('กรุณากรอกเลขกรมธรรม์', 'error'); return; }
  const complete = has_invoice && has_receipt && has_ao;

  storageAdd(KEYS.DOCS, { policy, insurer, has_invoice, has_receipt, has_ao, has_other, notes, complete, created: today() });
  renderDocs();
  closeModal('modal-add-doc');
  showToast('บันทึกเอกสารสำเร็จ');
  updateBadges();
  ['doc-policy','doc-note'].forEach(id => { if (el(id)) el(id).value = ''; });
  ['doc-invoice','doc-receipt','doc-ao','doc-other'].forEach(id => { if (el(id)) el(id).checked = false; });
}

function deleteDoc(id) {
  if (!confirm('ลบรายการนี้?')) return;
  storageDelete(KEYS.DOCS, id);
  renderDocs();
  updateBadges();
}

function filterDocs(filter) {
  document.querySelectorAll('#docs-filter .btn').forEach(b => b.classList.remove('active-filter'));
  const btn = document.querySelector(`#docs-filter .btn[onclick="filterDocs('${filter}')"]`);
  if (btn) btn.classList.add('active-filter');
  renderDocs(filter);
}

function renderDocs(filter) {
  const tbody = el('docs-tbody');
  if (!tbody) return;
  let data = storageGet(KEYS.DOCS);
  if (filter === 'incomplete') data = data.filter(r => !r.complete);
  else if (filter === 'complete') data = data.filter(r => r.complete);

  const chk = v => v ? '<span class="text-success">✓</span>' : '<span class="text-danger">✗</span>';
  tbody.innerHTML = data.length ? data.map(r => `
    <tr class="${!r.complete ? 'row-warn' : ''}">
      <td><code>${r.policy}</code></td>
      <td>${r.insurer || '-'}</td>
      <td class="text-center">${chk(r.has_invoice)}</td>
      <td class="text-center">${chk(r.has_receipt)}</td>
      <td class="text-center">${chk(r.has_ao)}</td>
      <td class="text-center">${chk(r.has_other)}</td>
      <td><span class="badge ${r.complete ? 'badge-ok' : 'badge-warn'}">${r.complete ? '✓ ครบ' : '⚠️ ไม่ครบ'}</span></td>
      <td>${r.notes || '-'}</td>
      <td><button class="btn btn-sm btn-danger" onclick="deleteDoc('${r.id}')">ลบ</button></td>
    </tr>`).join('') : '<tr><td colspan="9" class="empty-state">ไม่มีรายการที่ตรงเงื่อนไข</td></tr>';
}

function exportDocsCSV() {
  const data = storageGet(KEYS.DOCS);
  if (!data.length) { showToast('ไม่มีข้อมูล', 'error'); return; }
  downloadCSV(data, ['policy','insurer','has_invoice','has_receipt','has_ao','has_other','complete','notes'], `ASB_Docs_${today()}.csv`);
}

function initDocs() {
  renderDocs();
}
