export function bindSettings(settings, apply) {
  const disposers = [];
  for (const [key, value] of Object.entries(settings)) {
    const input = document.getElementById(key);
    const property = input.type === 'checkbox' ? 'checked' : 'value';
    input[property] = value;
    const onInput = () => {
      settings[key] = property === 'value' ? Number(input.value) : input.checked;
      apply();
    };
    input.addEventListener('input', onInput);
    disposers.push(() => input.removeEventListener('input', onInput));
  }
  return () => disposers.forEach((dispose) => dispose());
}
