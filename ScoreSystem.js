export class ScoreSystem {
  advance(distance, movement) {
    return distance + movement * 0.6;
  }

  recordBest(distance, best) {
    const roundedDistance = distance | 0;
    return roundedDistance > best ? roundedDistance : best;
  }
}
