function initDashboard() {
  initCharts();
  renderDashboard();
}

function renderDashboard() {
  const now = new Date();
  const dateEl = el('today-date');
  if (dateEl) dateEl.textContent = now.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

  renderKPIGrid();
  renderTaxCalendar('tax-calendar');
  updateCommissionChart();
  updateARChartDash();
}

function renderKPIGrid() {
  const grid = el('kpi-grid');
  if (!grid) return;

  const arData = storageGet(KEYS.AR).filter(r => r.status === 'ค้างชำระ');
  const totalAR = arData.reduce((s, r) => s + r.amount, 0);
  const arOver30 = arData.filter(r => daysDiff(r.due_date) > 30).reduce((s, r) => s + r.amount, 0);

  const commData = storageGet(KEYS.COMMISSION);
  const pendingComm = commData.filter(r => r.status === 'ยังไม่ครบ');
  const pendingCommAmount = pendingComm.reduce((s, r) => s + Math.abs(r.diff || 0), 0);

  const trustData = storageGet(KEYS.TRUST).sort((a, b) => new Date(a.date) - new Date(b.date));
  let trustBal = 0;
  trustData.forEach(r => { trustBal += r.in_amount - r.out_amount; });
  const lastTrust = trustData.length ? trustData[trustData.length - 1] : null;
  const trustCompany = lastTrust ? (lastTrust.company_bal || 0) : 0;
  const trustDiff = Math.abs(trustBal - (lastTrust && lastTrust.company_bal ? trustCompany : trustBal));
  const trustOk = trustDiff < 1 || !lastTrust || !lastTrust.company_bal;

  const docsData = storageGet(KEYS.DOCS);
  const docsIncomplete = docsData.filter(r => !r.complete).length;

  const meData = storageGet(KEYS.MONTHEND);
  const meDone = meData.filter(r => r.done).length;
  const mePct = Math.round(meDone / CHECKLIST_TASKS.length * 100);

  const tbData = storageGet(KEYS.TB);
  const tbProblem = tbData.filter(r => !r.check_ok).length;

  const kpis = [
    { icon: '📋', label: 'AR ค้างชำระ', value: fmtBaht(totalAR), sub: `ค้างเกิน 30 วัน: ${fmtBaht(arOver30)}`, color: arOver30 > 0 ? 'var(--danger)' : 'var(--success)' },
    { icon: '💰', label: 'Commission รอรับ', value: fmtBaht(pendingCommAmount), sub: `${pendingComm.length} รายการยังไม่ครบ`, color: pendingComm.length > 0 ? 'var(--warning)' : 'var(--success)' },
    { icon: '🏦', label: 'Trust Account', value: fmtBaht(trustBal), sub: trustOk ? '✓ สมดุล' : `⚠️ ผลต่าง ${fmtBaht(trustDiff)}`, color: trustOk ? 'var(--success)' : 'var(--danger)' },
    { icon: '📁', label: 'เอกสารไม่ครบ', value: docsIncomplete + ' รายการ', sub: `จากทั้งหมด ${docsData.length} รายการ`, color: docsIncomplete > 0 ? 'var(--danger)' : 'var(--success)' },
    { icon: '✅', label: 'Month-End Close', value: mePct + '%', sub: `${meDone}/${CHECKLIST_TASKS.length} งาน`, color: mePct === 100 ? 'var(--success)' : 'var(--primary)' },
    { icon: '📥', label: 'งบทดลอง', value: tbData.length + ' บัญชี', sub: tbProblem > 0 ? `⚠️ ${tbProblem} บัญชีผิดปกติ` : '✓ ทุกบัญชีสมดุล', color: tbProblem > 0 ? 'var(--warning)' : 'var(--success)' },
  ];

  grid.innerHTML = kpis.map(k => `
    <div class="kpi-card" style="cursor:default;">
      <div class="kpi-icon">${k.icon}</div>
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value" style="color:${k.color}">${k.value}</div>
      <div class="kpi-sub text-muted" style="font-size:12px;margin-top:4px;">${k.sub}</div>
    </div>`).join('');
}

function initCharts() {
  const commCanvas = el('chart-commission');
  if (commCanvas && !window.commissionChart) {
    window.commissionChart = new Chart(commCanvas, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Commission คาดหวัง', data: [], backgroundColor: 'rgba(31,78,121,0.7)', borderColor: '#1F4E79', borderWidth: 1 },
          { label: 'รับจริง', data: [], backgroundColor: 'rgba(197,90,17,0.7)', borderColor: '#C55A11', borderWidth: 1 },
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top' } },
        scales: { y: { ticks: { callback: v => fmtBaht(v) } } }
      }
    });
  }

  const arCanvas = el('chart-ar');
  if (arCanvas && !window.arChart) {
    window.arChart = new Chart(arCanvas, {
      type: 'doughnut',
      data: {
        labels: ['ยังไม่ถึงกำหนด', '0-30 วัน', '31-60 วัน', '61-90 วัน', '>90 วัน'],
        datasets: [{ data: [0, 0, 0, 0, 0], backgroundColor: ['#27ae60', '#3498db', '#f39c12', '#e67e22', '#e74c3c'] }]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }

  updateCommissionChart();
  updateARChartDash();
}

function updateCommissionChart() {
  if (!window.commissionChart) return;
  const data = storageGet(KEYS.COMMISSION);
  const byMonth = {};
  data.forEach(r => {
    if (!byMonth[r.month]) byMonth[r.month] = { expected: 0, actual: 0 };
    byMonth[r.month].expected += r.expected || 0;
    byMonth[r.month].actual += r.actual || 0;
  });
  const months = Object.keys(byMonth).sort();
  window.commissionChart.data.labels = months.map(formatMonth);
  window.commissionChart.data.datasets[0].data = months.map(m => byMonth[m].expected);
  window.commissionChart.data.datasets[1].data = months.map(m => byMonth[m].actual);
  window.commissionChart.update();
}

function updateARChartDash() {
  if (!window.arChart) return;
  const data = storageGet(KEYS.AR).filter(r => r.status === 'ค้างชำระ');
  const buckets = [0, 0, 0, 0, 0];
  data.forEach(r => {
    const days = daysDiff(r.due_date);
    if (days === null || days < 0) buckets[0] += r.amount;
    else if (days <= 30) buckets[1] += r.amount;
    else if (days <= 60) buckets[2] += r.amount;
    else if (days <= 90) buckets[3] += r.amount;
    else buckets[4] += r.amount;
  });
  window.arChart.data.datasets[0].data = buckets;
  window.arChart.update();
}
