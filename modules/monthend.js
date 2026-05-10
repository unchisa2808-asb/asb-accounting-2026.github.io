const CHECKLIST_TASKS = [
  { id: 'me_01', label: 'Import งบทดลองจาก Express', owner: 'Accounting', due_day: 2 },
  { id: 'me_02', label: 'กระทบยอด Trust Account', owner: 'Accounting', due_day: 2 },
  { id: 'me_03', label: 'Commission Reconciliation ทุกบริษัท', owner: 'Accounting', due_day: 3 },
  { id: 'me_04', label: 'กระทบยอด AR ลูกหนี้', owner: 'Accounting', due_day: 3 },
  { id: 'me_05', label: 'ตรวจสอบเอกสารขาด', owner: 'Officer', due_day: 4 },
  { id: 'me_06', label: 'คำนวณ Commission พนักงาน / AO', owner: 'Accounting', due_day: 4 },
  { id: 'me_07', label: 'ยื่น ภ.ง.ด.1 (พนักงาน)', owner: 'Accounting', due_day: 15 },
  { id: 'me_08', label: 'ยื่น ภ.ง.ด.3 (Sub-Agent WHT 3%)', owner: 'Accounting', due_day: 15 },
  { id: 'me_09', label: 'ยื่น ภ.ง.ด.53 (บริษัทประกัน WHT 1%)', owner: 'Accounting', due_day: 15 },
  { id: 'me_10', label: 'ยื่น ภ.พ.30 (VAT)', owner: 'Accounting', due_day: 23 },
  { id: 'me_11', label: 'ปิดงบการเงินและส่งผู้บริหาร', owner: 'Manager', due_day: 5 },
];

function toggleTask(taskId) {
  const data = storageGet(KEYS.MONTHEND);
  const existing = data.find(r => r.task_id === taskId);
  if (existing) {
    storageUpdate(KEYS.MONTHEND, existing.id, { done: !existing.done, done_at: !existing.done ? today() : null });
  } else {
    storageAdd(KEYS.MONTHEND, { task_id: taskId, done: true, done_at: today() });
  }
  renderChecklist();
}

function resetChecklist() {
  if (!confirm('รีเซ็ต Checklist ทั้งหมดสำหรับเดือนใหม่?')) return;
  storageSet(KEYS.MONTHEND, []);
  renderChecklist();
  showToast('รีเซ็ต Checklist แล้ว');
}

function renderChecklist() {
  const list = el('monthend-list');
  if (!list) return;

  const data = storageGet(KEYS.MONTHEND);
  const getState = id => data.find(r => r.task_id === id) || { done: false };

  const doneCount = CHECKLIST_TASKS.filter(t => getState(t.id).done).length;
  const pct = Math.round(doneCount / CHECKLIST_TASKS.length * 100);

  const progLabel = el('monthend-progress-label');
  const progPct = el('monthend-pct');
  const progBar = el('monthend-bar');
  if (progLabel) progLabel.textContent = `${doneCount}/${CHECKLIST_TASKS.length} งาน`;
  if (progPct) progPct.textContent = `${pct}%`;
  if (progBar) progBar.style.width = pct + '%';

  const now = new Date();
  const period = el('monthend-period');
  if (period) period.textContent = `เดือน ${now.toLocaleDateString('th-TH', { year: 'numeric', month: 'long' })}`;

  list.innerHTML = CHECKLIST_TASKS.map(t => {
    const state = getState(t.id);
    return `<li class="checklist-item ${state.done ? 'done' : ''}">
      <input type="checkbox" ${state.done ? 'checked' : ''} onchange="toggleTask('${t.id}')" style="width:16px;height:16px;flex-shrink:0;cursor:pointer;accent-color:var(--success);">
      <div style="flex:1;">
        <div class="task-name">${t.label}</div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:3px;">
          <span class="badge badge-info" style="font-size:10px;">${t.owner}</span>
          <span class="text-muted">ภายในวันที่ ${t.due_day}</span>
          ${state.done ? `<span class="badge badge-ok">✓ ${fmtDate(state.done_at)}</span>` : ''}
        </div>
      </div>
    </li>`;
  }).join('');
}

function initMonthend() {
  renderChecklist();
}
