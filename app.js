function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  const titleMap = {
    dashboard: 'Dashboard — ภาพรวม',
    tb: 'งบทดลอง (Trial Balance)',
    commission: 'กระทบยอดค่านายหน้า',
    ar: 'ลูกหนี้ (AR Aging)',
    trust: 'Trust Account',
    employee: 'Commission พนักงาน',
    vat: 'VAT / WHT',
    docs: 'บันทึกเอกสาร',
    monthend: 'ปิดบัญชีสิ้นเดือน',
    master: 'Master Data',
  };
  const titleEl = el('page-title');
  if (titleEl) titleEl.textContent = titleMap[page] || page;

  if (page === 'dashboard') renderDashboard();
  else if (page === 'tb') renderTB();
  else if (page === 'commission') renderCommission();
  else if (page === 'ar') renderAR();
  else if (page === 'trust') renderTrust();
  else if (page === 'vat') { renderVAT(); renderWHT(); renderTaxCalendar('vat-calendar'); }
  else if (page === 'employee') renderEmployee();
  else if (page === 'docs') renderDocs();
  else if (page === 'monthend') renderChecklist();
  else if (page === 'master') { renderInsurers(); renderEmpMaster(); }

  if (window.innerWidth < 768) {
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
  }
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'flex';
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.toggle('open');
}

function exportAllData() {
  downloadJSON(exportAll(), `ASB_Backup_${today()}.json`);
  showToast('Export สำเร็จ');
}

function importAllData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const obj = JSON.parse(ev.target.result);
        if (importAll(obj)) {
          showToast('Import สำเร็จ' + (USE_CLOUD ? ' — กำลัง sync ขึ้น Google Sheets…' : ''));
          refreshAllViews();
        } else { showToast('ไฟล์ไม่ถูกต้อง', 'error'); }
      } catch { showToast('ไม่สามารถอ่านไฟล์ได้', 'error'); }
    };
    reader.readAsText(file);
  };
  input.click();
}

function refreshAllViews() {
  renderDashboard();
  updateBadges();
  // Refresh current page
  const activePage = document.querySelector('.nav-item.active');
  if (activePage) navigateTo(activePage.dataset.page);
}

function updateBadges() {
  const arPending = storageGet(KEYS.AR).filter(r => r.status === 'ค้างชำระ' && daysDiff(r.due_date) > 30).length;
  const commPending = storageGet(KEYS.COMMISSION).filter(r => r.status === 'ยังไม่ครบ').length;
  const docsMissing = storageGet(KEYS.DOCS).filter(r => !r.complete).length;

  const arBadge = el('badge-ar');
  const commBadge = el('badge-commission');
  const docsBadge = el('badge-docs');

  if (arBadge) { arBadge.textContent = arPending || ''; arBadge.style.display = arPending ? '' : 'none'; }
  if (commBadge) { commBadge.textContent = commPending || ''; commBadge.style.display = commPending ? '' : 'none'; }
  if (docsBadge) { docsBadge.textContent = docsMissing || ''; docsBadge.style.display = docsMissing ? '' : 'none'; }
}

// Sync button
function manualSync() {
  syncFromCloud().then(() => refreshAllViews());
}

// Cloud status indicator
function updateCloudStatus() {
  const indicator = el('cloud-status');
  if (!indicator) return;
  if (USE_CLOUD) {
    indicator.innerHTML = `<span class="cloud-dot online"></span> Google Sheets`;
    indicator.title = 'เชื่อมต่อ Google Sheets';
  } else {
    indicator.innerHTML = `<span class="cloud-dot offline"></span> Offline (localStorage)`;
    indicator.title = 'ตั้งค่า GAS_URL ใน config.js เพื่อใช้ Cloud';
  }
}

// Sheets shortcut
function openSheets() {
  if (SPREADSHEET_URL) window.open(SPREADSHEET_URL, '_blank');
  else showToast('ตั้งค่า SPREADSHEET_URL ใน config.js ก่อน', 'warning');
}

document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) e.target.style.display = 'none';
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay').forEach(m => { m.style.display = 'none'; });
});

// Main async init
document.addEventListener('DOMContentLoaded', async () => {
  const menuBtn = el('menu-toggle');
  if (menuBtn) menuBtn.addEventListener('click', toggleSidebar);

  // Wire nav clicks first (so sidebar works during loading)
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => navigateTo(item.dataset.page));
  });

  // Load data (from GAS or localStorage)
  await initStorage();

  // Init all modules
  initMaster();
  initTB();
  initCommission();
  initAR();
  initTrust();
  initVAT();
  initEmployee();
  initDocs();
  initMonthend();
  initDashboard();

  populateInsurerDropdowns();
  populateEmpDropdowns();
  updateBadges();
  updateCloudStatus();

  navigateTo('dashboard');
});
