export function createCoinLine(createItem, createCoin, lane, z, count = 6) {
  const coins = [];
  for (let i = 0; i < count; i++) {
    const coin = createItem('star', lane, z - i * 2, 1);
    createCoin(coin);
    coins.push(coin);
  }
  return coins;
}

export function magnetize(item, playerX, playerY, dt) {
  const amount = Math.min(1, dt * 12);
  item.position.x += (playerX - item.position.x) * amount;
  item.position.y += (playerY - item.position.y) * amount;
  item.position.z -= item.position.z * amount;
}
