export class ProgressionSystem {
  static purchase(state, price, applyPurchase) {
    if (!Number.isFinite(price) || price < 0) {
      throw new RangeError('Purchase price must be a non-negative number.');
    }
    if (state.coins < price) return false;
    state.coins -= price;
    applyPurchase();
    return true;
  }
}
