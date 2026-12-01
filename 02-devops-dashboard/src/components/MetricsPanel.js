class MetricsPanel {
  constructor() { this.metrics = []; }
  add(metric) { this.metrics.push(metric); }
  total() { return this.metrics.reduce((s, m) => s + m.value, 0); }
}
module.exports = MetricsPanel;
