import { createCamera } from './Camera.js';

export function createScene(THREE, random) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: window.devicePixelRatio < 2,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2a6b);
  scene.fog = new THREE.Fog(0x1b2a6b, 35, 150);
  const { camera, resize, dispose: disposeCamera } = createCamera(THREE, renderer);
  const portraitTarget = new THREE.WebGLRenderTarget(200, 190, {
    format: THREE.RGBAFormat,
    depthBuffer: true
  });
  const portraitPixels = new Uint8Array(200 * 190 * 4);
  const portraitCanvas = document.createElement('canvas');
  portraitCanvas.width = 200;
  portraitCanvas.height = 190;
  const portraitContext = portraitCanvas.getContext('2d');

  const renderPortrait = (portraitScene, portraitCamera) => {
    renderer.setRenderTarget(portraitTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(portraitScene, portraitCamera);
    renderer.readRenderTargetPixels(portraitTarget, 0, 0, 200, 190, portraitPixels);
    renderer.setRenderTarget(null);
    const image = portraitContext.createImageData(200, 190);
    for (let y = 0; y < 190; y++) {
      const source = (189 - y) * 200 * 4;
      image.data.set(portraitPixels.subarray(source, source + 200 * 4), y * 200 * 4);
    }
    portraitContext.putImageData(image, 0, 0);
    return portraitCanvas.toDataURL('image/png');
  };

  const skyGeometry = new THREE.SphereGeometry(250, 16, 10);
  const skyColors = new Float32Array(skyGeometry.attributes.position.count * 3);
  skyGeometry.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const sky = new THREE.Mesh(
    skyGeometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  const dayTop = new THREE.Color(0x3d8fe0);
  const dayHorizon = new THREE.Color(0xffd2a8);
  const nightTop = new THREE.Color(0x030618);
  const nightHorizon = new THREE.Color(0x2a2f6b);
  const top = new THREE.Color();
  const horizon = new THREE.Color();
  const color = new THREE.Color();
  const paintSky = (amount) => {
    top.copy(dayTop).lerp(nightTop, amount);
    horizon.copy(dayHorizon).lerp(nightHorizon, amount);
    const positions = skyGeometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      color
        .copy(horizon)
        .lerp(top, Math.pow(Math.max(0, Math.min(1, positions.getY(i) / 150 + 0.05)), 0.7));
      skyColors[i * 3] = color.r;
      skyColors[i * 3 + 1] = color.g;
      skyColors[i * 3 + 2] = color.b;
    }
    skyGeometry.attributes.color.needsUpdate = true;
  };

  const glow = new THREE.PointLight(0xffd9a0, 0, 20);
  scene.add(glow);
  const hemisphere = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a80, 0.85);
  scene.add(hemisphere);
  const starsGeometry = new THREE.BufferGeometry();
  starsGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 600 }, (_, i) =>
        i % 3 === 0 ? random() * 240 - 120 : i % 3 === 1 ? 15 + random() * 80 : -160
      ),
      3
    )
  );
  const stars = new THREE.Points(
    starsGeometry,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, fog: false })
  );
  scene.add(stars);
  const sun = new THREE.DirectionalLight(0xfff0d0, 0.55);
  sun.position.set(5, 12, 6);
  scene.add(sun);

  return {
    renderer,
    scene,
    camera,
    skyGeometry,
    skyColors,
    sky,
    day: new THREE.Color(0x8fc4f5),
    night: new THREE.Color(0x050920),
    nightSnow: new THREE.Color(0x5a6a99),
    horizon,
    glow,
    hemisphere,
    stars,
    sun,
    paintSky,
    renderPortrait,
    resize,
    dispose() {
      disposeCamera();
      portraitTarget.dispose();
      renderer.dispose();
    }
  };
}
