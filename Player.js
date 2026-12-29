export class Player {
  constructor(group) {
    this.group = group;
  }

  moveTowardLane(lane, laneWidth, dt, responsiveness = 14) {
    this.group.position.x +=
      (lane * laneWidth - this.group.position.x) * Math.min(1, dt * responsiveness);
  }

  setHeight(height) {
    this.group.position.y = height;
  }
}
