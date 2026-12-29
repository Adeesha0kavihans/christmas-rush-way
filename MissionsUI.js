export function presentMissionReward({
  dialog,
  titleElement,
  prizeElement,
  mission,
  onClaim
}) {
  titleElement.textContent = `${mission.t} ✔`;
  prizeElement.textContent = `Prize: ${mission.p}`;
  dialog.style.display = 'block';
  document.getElementById('mdg').onclick = onClaim;
}

export function hideMissionReward(dialog) {
  dialog.style.display = 'none';
}
