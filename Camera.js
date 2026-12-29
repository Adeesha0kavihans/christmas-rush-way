export function createCamera(THREE, renderer) {
  const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 300);
  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = camera.aspect < 0.8 ? 78 : 62;
    camera.updateProjectionMatrix();
  };

  window.addEventListener('resize', resize);
  resize();

  return {
    camera,
    resize,
    dispose() {
      window.removeEventListener('resize', resize);
    }
  };
}
