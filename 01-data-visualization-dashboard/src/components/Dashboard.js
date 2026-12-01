const Chart = require('./Chart');

class Dashboard {
  constructor(name) {
    this.name = name;
    this.charts = [];
  }

  addChart(chart) {
    this.charts.push(chart);
  }

  summary() {
    return { name: this.name, chartCount: this.charts.length };
  }
}

module.exports = Dashboard;
