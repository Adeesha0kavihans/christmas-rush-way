export class CollisionSystem {
  static touchesCollectible(z, playerX, itemX, itemY, playerY) {
    return Math.abs(z) < 1 &&
      Math.abs(itemX - playerX) < 1.1 &&
      Math.abs(itemY - playerY - 1) < 1.3;
  }

  static sharesLane(itemLane, laneWidth, playerX) {
    return Math.abs(itemLane * laneWidth - playerX) < 1.3;
  }

  static overlapsObstacle(z, length, itemLane, laneWidth, playerX) {
    return Math.abs(z) < length / 2 + 0.3 &&
      CollisionSystem.sharesLane(itemLane, laneWidth, playerX);
  }
}
