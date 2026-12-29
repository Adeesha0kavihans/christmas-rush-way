export function applyCharacterAppearance(character, index, materials, parts, bulbs) {
  const data = character[index];
  materials.primary.color.setHex(data[1]);
  materials.secondary.color.setHex(data[2]);
  materials.accent.color.setHex(data[3]);
  materials.skin.color.setHex(data[4]);
  parts.hat.visible = Boolean(data[5]);
  parts.beard.visible = Boolean(data[6]);
  parts.ears.visible = Boolean(data[7]);
  parts.antlers.visible = Boolean(data[8]);
  parts.visor.visible = Boolean(data[9]);
  parts.crown.visible = Boolean(data[10]);
  parts.nose.material = data[8] ? bulbs[0] : materials.skin;
}

export function createProceduralCharacter(THREE, body, bulbs) {
  const materials = {
    primary: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76 }),
    secondary: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    accent: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xf2c29b, roughness: 0.72 })
  };
  const leather = new THREE.MeshStandardMaterial({ color: 0x352218, roughness: 0.84 });
  const beltMaterial = new THREE.MeshStandardMaterial({ color: 0x292124, roughness: 0.52 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xffd83d, roughness: 0.34, metalness: 0.62 });
  const beardMaterial = new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.92 });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
  const eyeDark = new THREE.MeshStandardMaterial({ color: 0x17141c, roughness: 0.3 });

  const sphereGeometry = new THREE.SphereGeometry(0.5, 24, 18);
  const cylinderGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1);
  const coneGeometry = new THREE.ConeGeometry(0.5, 1, 16);
  const torusGeometry = new THREE.TorusGeometry(0.5, 0.12, 10, 28);
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

  const makeMesh = (parent, geometry, material, position, scale) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const sphere = (parent, material, position, scale) =>
    makeMesh(parent, sphereGeometry, material, position, scale);
  const group = (parent, position) => {
    const node = new THREE.Group();
    node.position.set(...position);
    parent.add(node);
    return node;
  };

  sphere(body, materials.primary, [0, 1.25, 0], [0.82, 0.92, 0.58]);
  sphere(body, materials.secondary, [0, 0.79, 0.015], [0.58, 0.34, 0.46]);
  makeMesh(body, cylinderGeometry, materials.skin, [0, 1.77, 0], [0.16, 0.3, 0.16]);

  const legs = [-1, 1].map((side) => {
    const pivot = group(body, [side * 0.2, 0.84, 0]);
    sphere(pivot, materials.secondary, [0, -0.07, 0], [0.32, 0.29, 0.32]);
    makeMesh(pivot, cylinderGeometry, materials.secondary, [0, -0.34, 0], [0.27, 0.56, 0.27]);
    sphere(pivot, materials.secondary, [0, -0.61, 0], [0.28, 0.25, 0.28]);
    sphere(pivot, leather, [0, -0.72, -0.1], [0.4, 0.24, 0.58]);
    makeMesh(pivot, cylinderGeometry, beltMaterial, [0, -0.82, -0.08], [0.39, 0.07, 0.55]);
    return pivot;
  });

  const arms = [-1, 1].map((side) => {
    const pivot = group(body, [side * 0.42, 1.58, 0]);
    sphere(pivot, materials.primary, [0, -0.06, 0], [0.34, 0.32, 0.34]);
    makeMesh(pivot, cylinderGeometry, materials.primary, [0, -0.3, 0], [0.28, 0.55, 0.28]);
    sphere(pivot, materials.primary, [0, -0.54, 0], [0.29, 0.24, 0.29]);
    const cuff = makeMesh(pivot, torusGeometry, materials.accent, [0, -0.55, 0], [0.25, 0.25, 0.25]);
    cuff.rotation.x = Math.PI / 2;
    sphere(pivot, materials.accent, [0, -0.68, -0.01], [0.34, 0.3, 0.33]);
    return pivot;
  });

  const belt = makeMesh(body, torusGeometry, beltMaterial, [0, 0.98, 0], [0.68, 0.58, 0.66]);
  belt.rotation.x = Math.PI / 2;
  makeMesh(body, boxGeometry, metal, [0, 0.98, -0.31], [0.18, 0.17, 0.07]);
  for (const y of [1.18, 1.38, 1.58]) {
    sphere(body, metal, [0, y, -0.28], [0.08, 0.08, 0.045]);
  }

  sphere(body, materials.skin, [0, 2.12, 0], [0.72, 0.8, 0.64]);
  const nose = sphere(body, materials.skin, [0, 2.08, -0.34], [0.13, 0.16, 0.13]);
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 1.98, -0.31),
    new THREE.Vector3(0, 1.94, -0.34),
    new THREE.Vector3(0.12, 1.98, -0.31)
  ]);
  makeMesh(body, new THREE.TubeGeometry(mouthCurve, 12, 0.014, 6, false), eyeDark, [0, 0, 0], [1, 1, 1]);
  for (const side of [-1, 1]) {
    sphere(body, eyeWhite, [side * 0.13, 2.18, -0.292], [0.12, 0.14, 0.075]);
    sphere(body, eyeDark, [side * 0.13, 2.18, -0.356], [0.054, 0.075, 0.04]);
    const brow = sphere(body, materials.secondary, [side * 0.13, 2.34, -0.3], [0.15, 0.04, 0.04]);
    brow.rotation.z = side * -0.16;
  }

  const hat = group(body, [0, 2.48, 0]);
  makeMesh(hat, cylinderGeometry, beardMaterial, [0, 0, 0], [0.78, 0.16, 0.78]);
  makeMesh(hat, coneGeometry, materials.primary, [0, 0.28, 0.03], [0.68, 0.74, 0.68]).rotation.x = 0.2;
  sphere(hat, beardMaterial, [0, 0.68, 0.08], [0.22, 0.22, 0.22]);

  const beard = group(body, [0, 1.91, -0.19]);
  sphere(beard, beardMaterial, [0, -0.11, 0], [0.5, 0.42, 0.34]);
  for (const side of [-1, 1]) {
    sphere(beard, beardMaterial, [side * 0.16, -0.28, -0.03], [0.28, 0.28, 0.28]);
  }

  const ears = group(body, [0, 0, 0]);
  for (const side of [-1, 1]) {
    sphere(ears, materials.skin, [side * 0.37, 2.12, 0], [0.18, 0.22, 0.14]);
    sphere(ears, materials.accent, [side * 0.39, 2.12, -0.075], [0.08, 0.13, 0.035]);
  }

  const antlers = group(body, [0, 0, 0]);
  for (const side of [-1, 1]) {
    const stem = makeMesh(antlers, cylinderGeometry, leather, [side * 0.2, 2.55, 0], [0.1, 0.46, 0.1]);
    stem.rotation.z = side * -0.18;
    const tine = makeMesh(antlers, cylinderGeometry, leather, [side * 0.31, 2.68, 0], [0.075, 0.28, 0.075]);
    tine.rotation.z = side * 0.68;
  }

  const visor = group(body, [0, 0, 0]);
  const visorMaterial = new THREE.MeshStandardMaterial({
    color: bulbs[3].color,
    roughness: 0.24,
    metalness: 0.34,
    transparent: true,
    opacity: 0.78
  });
  sphere(visor, visorMaterial, [0, 2.19, -0.28], [0.65, 0.2, 0.16]);
  makeMesh(visor, cylinderGeometry, metal, [0, 2.05, -0.29], [0.56, 0.04, 0.04]);

  const crown = group(body, [0, 2.47, 0]);
  const crownBand = makeMesh(crown, torusGeometry, metal, [0, 0, 0], [0.68, 0.68, 0.68]);
  crownBand.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    makeMesh(crown, coneGeometry, metal, [Math.cos(angle) * 0.22, 0.18, Math.sin(angle) * 0.22], [0.16, 0.38, 0.16]);
  }
  sphere(crown, metal, [0, 0.17, 0], [0.15, 0.15, 0.15]);

  const scarf = group(body, [0, 1.72, 0]);
  const scarfWrap = makeMesh(scarf, torusGeometry, materials.accent, [0, 0, 0], [0.62, 0.62, 0.62]);
  scarfWrap.rotation.x = Math.PI / 2;
  sphere(scarf, materials.accent, [0.22, -0.26, -0.26], [0.18, 0.47, 0.12]);
  sphere(scarf, materials.accent, [0.22, -0.52, -0.28], [0.14, 0.2, 0.1]);

  return {
    materials,
    leftLeg: legs[0],
    rightLeg: legs[1],
    leftArm: arms[0],
    rightArm: arms[1],
    scarf,
    parts: { hat, beard, ears, antlers, visor, crown, nose }
  };
}
