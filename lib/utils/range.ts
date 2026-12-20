export const range = (end: number) =>
  !Number.isFinite(end) || end <= 0
    ? []
    : Array.from({ length: Math.floor(end) }, (_, i) => i)
