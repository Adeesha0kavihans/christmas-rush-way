import { bindSettings } from './Settings.js';

export function createAudioSystem({ renderer, resize, saveSystem, setResolutionScale }) {
  const settings = { mv: 10, sv: 1.5, snow: true, hd: true };
  Object.assign(settings, saveSystem.readJSON('xr_set', {}));

  if (saveSystem.readNumber('xr_setv', 0) !== 2) {
    settings.mv = 10;
    settings.sv = 1.5;
    saveSystem.writeJSON('xr_setv', 2);
    saveSystem.writeJSON('xr_set', settings);
  }

  const apply = () => {
    const resolutionScale = settings.hd ? Math.min(window.devicePixelRatio, 1.5) : 1;
    setResolutionScale(resolutionScale);
    renderer.setPixelRatio(resolutionScale);
    resize();
    saveSystem.writeJSON('xr_set', settings);
  };

  const unbindSettings = bindSettings(settings, apply);
  apply();

  return {
    settings,
    dispose: unbindSettings
  };
}
