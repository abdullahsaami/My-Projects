class ProductList {
  constructor() { this.products = []; }
  add(p) { this.products.push(p); }
  count() { return this.products.length; }
}
module.exports = ProductList;
