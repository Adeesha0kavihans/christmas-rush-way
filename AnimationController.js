const POSES = {
  idle: { bodyX: -0.035, legs: 0.025, arms: 0.08, armOffset: 0.12 },
  running: { bodyX: -0.12, legs: 0.72, arms: 0.48 },
  jumping: { bodyX: -0.16, legLeft: 0.28, legRight: -0.38, arms: -0.85 },
  falling: { bodyX: 0.18, legs: -0.2, arms: 0.95, armOffset: 0.18 },
  sliding: { bodyX: -0.48, legs: -0.55, arms: 0.22, armOffset: -0.12 },
  ridingBoard: { bodyX: -0.08, legs: -0.18, arms: 0.3, armOffset: 0.18 },
  rocketFlying: { bodyX: -0.42, legs: -0.48, arms: 0.58, armOffset: -0.18 },
  victory: { bodyX: -0.08, legLeft: 0.12, legRight: -0.12, arms: -1.55 },
  defeat: { bodyX: 0.82, legs: -0.32, arms: 0.82, armOffset: 0.18 },
  bossBattle: { bodyX: -0.04, legs: 0.04, arms: 0.25, armOffset: -0.15 },
  bossAttack: { bodyX: -0.18, legs: -0.08, armLeft: 0.1, armRight: 2.15 }
};

const approach = (current, target, amount) => current + (target - current) * amount;
const damp = (deltaTime, responsiveness = 12) => 1 - Math.exp(-responsiveness * deltaTime);

export class AnimationController {
  constructor({ body, leftLeg, rightLeg, leftArm, rightArm, scarf, root }) {
    this.body = body;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.scarf = scarf;
    this.root = root;
    this.state = 'idle';
    this.action = null;
    this.actionTime = 0;
    this.bob = 0;
  }

  trigger(state, duration = 0.32) {
    if (!POSES[state]) return;
    this.action = state;
    this.actionTime = Math.max(0, duration);
  }

  update(state, time, speed, deltaTime) {
    if (!POSES[state]) state = 'idle';

    const actionOverridesState = state !== 'defeat';
    const nextState = this.action && actionOverridesState ? this.action : state;
    if (nextState !== this.state) this.state = nextState;

    const pose = POSES[this.state];
    const stride = this.state === 'running'
      ? Math.sin(time * Math.max(speed, 1) * 0.75)
      : 0;
    const idleSway = this.state === 'idle' ? Math.sin(time * 1.5) : 0;
    const target = {
      bodyX: pose.bodyX,
      bodyY: this.state === 'running' ? Math.abs(stride) * 0.1 : 0,
      legLeft: (pose.legLeft ?? pose.legs ?? 0) * (this.state === 'running' ? stride : 1),
      legRight: (pose.legRight ?? -(pose.legs ?? 0)) * (this.state === 'running' ? stride : 1),
      armLeft: pose.armLeft ?? (pose.arms ?? 0) * (this.state === 'running' ? -stride : 1),
      armRight: pose.armRight ?? ((pose.arms ?? 0) + (pose.armOffset ?? 0)) *
        (this.state === 'running' ? stride : 1),
      scarfX: Math.sin(time * (this.state === 'running' ? 14 : 4)) *
        (this.state === 'running' ? 0.2 : 0.06),
      bodyYaw: this.state === 'idle' ? idleSway * 0.18 : 0
    };

    if (this.state === 'bossAttack' && this.actionTime > 0) {
      target.armRight = 2.15 * Math.min(1, this.actionTime / 0.12);
    }

    const amount = damp(deltaTime);
    this.body.rotation.x = approach(this.body.rotation.x, target.bodyX, amount);
    this.body.rotation.y = approach(this.body.rotation.y, target.bodyYaw, amount);
    this.leftLeg.rotation.x = approach(this.leftLeg.rotation.x, target.legLeft, amount);
    this.rightLeg.rotation.x = approach(this.rightLeg.rotation.x, target.legRight, amount);
    this.leftArm.rotation.x = approach(this.leftArm.rotation.x, target.armLeft, amount);
    this.rightArm.rotation.x = approach(this.rightArm.rotation.x, target.armRight, amount);
    this.scarf.rotation.x = approach(this.scarf.rotation.x, target.scarfX, amount);
    this.bob = approach(this.bob, target.bodyY, amount);

    if (this.root) {
      const targetYaw = this.state === 'ridingBoard' ? 0.12 : 0;
      this.root.rotation.y = approach(this.root.rotation.y, targetYaw, amount);
    }

    if (this.action) {
      this.actionTime = Math.max(0, this.actionTime - deltaTime);
      if (this.actionTime === 0) this.action = null;
    }

    return this.bob;
  }
}
