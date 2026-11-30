/**
 * Chart Module using Chart.js (Light Poster Theme)
 */
let chartInstance = null;

function renderOrUpdateVotesChart(canvasId, teams) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const labels = teams.map(t => t.teamName);
  const dataVotes = teams.map(t => t.votes);

  if (chartInstance) {
    chartInstance.data.labels = labels;
    chartInstance.data.datasets[0].data = dataVotes;
    chartInstance.update();
    return;
  }

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Số phiếu bầu',
        data: dataVotes,
        backgroundColor: [
          'rgba(245, 158, 11, 0.9)',  // Amber
          'rgba(236, 72, 153, 0.9)',  // Pink
          'rgba(244, 63, 94, 0.9)',   // Rose
          'rgba(132, 204, 22, 0.9)',  // Lime
          'rgba(99, 102, 241, 0.9)',  // Indigo
          'rgba(14, 165, 233, 0.9)',  // Sky
          'rgba(168, 85, 247, 0.9)'   // Purple
        ],
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverBorderColor: '#0f172a'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#ffffff',
          bodyColor: '#fef08a',
          titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
          bodyFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
          padding: 12,
          cornerRadius: 12,
          displayColors: false
        }
      },
      scales: {
        x: {
          ticks: { color: '#475569', font: { family: 'Plus Jakarta Sans', weight: 'bold', size: 11 } },
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#64748b', stepSize: 1, font: { family: 'Plus Jakarta Sans', weight: 'bold' } },
          grid: { color: '#f1f5f9' }
        }
      }
    }
  });
}

window.renderOrUpdateVotesChart = renderOrUpdateVotesChart;
