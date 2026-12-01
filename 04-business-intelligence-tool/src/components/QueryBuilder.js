class QueryBuilder {
  constructor() { this.filters = []; }
  addFilter(f) { this.filters.push(f); }
  build() { return this.filters.join(' AND '); }
}
module.exports = QueryBuilder;
