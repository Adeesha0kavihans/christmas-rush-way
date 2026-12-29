export class MissionSystem {
  static isComplete(bestDistance, mission) {
    return bestDistance >= mission.m;
  }

  static isClaimed(claimedMissions, index) {
    return claimedMissions.includes(index);
  }

  static nextClaimable(missions, bestDistance, claimedMissions) {
    return missions.findIndex((mission, index) =>
      MissionSystem.isComplete(bestDistance, mission) &&
      !MissionSystem.isClaimed(claimedMissions, index)
    );
  }
}
