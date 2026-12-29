export const BOSS_MILESTONES = [1750, 3150];

export class BossSystem {
  static encounterDistance(index, distance) {
    return BOSS_MILESTONES[index] ?? distance + 1700;
  }

  static bossType(encounterIndex) {
    return encounterIndex % 2;
  }
}
