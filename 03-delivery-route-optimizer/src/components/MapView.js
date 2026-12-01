class MapView {
  constructor() { this.stops = []; }
  addStop(stop) { this.stops.push(stop); }
  count() { return this.stops.length; }
}
module.exports = MapView;
