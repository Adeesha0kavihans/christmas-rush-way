export function getDayPhase(distance) {
  const progress = distance % 1500;
  return progress < 850
    ? 0
    : progress < 1000
      ? (progress - 850) / 150
      : progress < 1150
        ? 1
        : 1 - (progress - 1150) / 350;
}

export function getEnvironmentPhase(distance, fairActive) {
  return Math.max(getDayPhase(distance), fairActive);
}
