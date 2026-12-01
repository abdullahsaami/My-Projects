class Alerts {
  constructor() { this.items = []; }
  push(alert) { this.items.push(alert); }
  count() { return this.items.length; }
}
module.exports = Alerts;
