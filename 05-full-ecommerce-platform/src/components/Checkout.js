class Checkout {
  process(cart) {
    return { orderId: 'ORD-' + Date.now(), status: 'confirmed', total: cart.total() };
  }
}
module.exports = Checkout;
