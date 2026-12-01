const regionFilter = document.getElementById('regionFilter');
const yearFilter = document.getElementById('yearFilter');
let barChart, lineChart, pieChart;

async function loadSummary() {
  const res = await fetch('/api/summary');
  const s = await res.json();
  document.getElementById('summaryCards').innerHTML = `
    <div class="card"><h3>Total Revenue</h3><div class="value">$${s.totalRevenue.toLocaleString()}</div></div>
    <div class="card"><h3>Total Units</h3><div class="value">${s.totalUnits.toLocaleString()}</div></div>
    <div class="card"><h3>Regions</h3><div class="value">${s.regions.length}</div></div>
    <div class="card"><h3>Records</h3><div class="value">${s.recordCount}</div></div>
  `;
}

async function loadCharts() {
  const params = new URLSearchParams();
  if (regionFilter.value) params.set('region', regionFilter.value);
  if (yearFilter.value) params.set('year', yearFilter.value);
  const res = await fetch('/api/sales?' + params);
  const data = await res.json();

  const labels = data.map((d) => d.region + ' ' + d.year);
  const revenues = data.map((d) => d.revenue);
  const units = data.map((d) => d.units);

  if (barChart) barChart.destroy();
  barChart = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Revenue', data: revenues, backgroundColor: '#3b82f6' }] },
    options: { responsive: true, plugins: { legend: { display: false } } },
  });

  if (lineChart) lineChart.destroy();
  lineChart = new Chart(document.getElementById('lineChart'), {
    type: 'line',
    data: { labels, datasets: [{ label: 'Revenue', data: revenues, borderColor: '#10b981', fill: false, tension: 0.3 }] },
    options: { responsive: true },
  });

  const regionTotals = {};
  data.forEach((d) => { regionTotals[d.region] = (regionTotals[d.region] || 0) + d.units; });
  if (pieChart) pieChart.destroy();
  pieChart = new Chart(document.getElementById('pieChart'), {
    type: 'pie',
    data: { labels: Object.keys(regionTotals), datasets: [{ data: Object.values(regionTotals), backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'] }] },
    options: { responsive: true },
  });
}

regionFilter.addEventListener('change', loadCharts);
yearFilter.addEventListener('change', loadCharts);

loadSummary();
loadCharts();
