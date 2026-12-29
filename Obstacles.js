export function createObstacleFactory({ item, vehicle, mesh, snowman, random, bulbs }) {
  return function createObstacle(chunk, road, lane, z, kind, velocity) {
    if (kind === 'full') {
      vehicle(chunk, road, lane, z, velocity);
      return;
    }

    if (kind === 'jump') {
      const obstacle = item(chunk, 'jump', lane, z);
      if (road && random() < 0.5) {
        snowman(obstacle, 0, 0).scale.setScalar(0.6);
      } else {
        mesh(obstacle, 'box', 0xc0392b, 1.8, 0.8, 0.8, 0, 0.5, 0);
        mesh(obstacle, 'box', 0xffd83d, 0.25, 0.84, 0.84, 0, 0.5, 0);
        mesh(obstacle, 'ring', 0xffd83d, 0.5, 0.5, 0.5, 0, 1.05, 0);
      }
      return;
    }

    const obstacle = item(chunk, 'slide', lane, z);
    for (const x of [-1.05, 1.05]) {
      for (let i = 0; i < 6; i++) {
        mesh(obstacle, 'cyl', i % 2 ? 0xffffff : 0xe0203f, 0.2, 0.45, 0.2, x, 0.22 + i * 0.45, 0);
      }
    }
    mesh(obstacle, 'box', 0x1f9d55, 2.3, 0.9, 0.3, 0, 2.05, 0);
    for (let i = 0; i < 4; i++) {
      mesh(obstacle, 'ball', bulbs[i], 0.25, 0.25, 0.25, -0.8 + i * 0.55, 1.75, 0.2);
    }
  };
}
