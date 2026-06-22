const timeUnitInMilliseconds = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
} as const;

export function addDurationToDate(duration: string, fromDate: Date = new Date()): Date {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());

  if (!match) {
    throw new Error(`Duracao invalida: ${duration}`);
  }

  const amount = Number.parseInt(match[1] ?? "0", 10);
  const unit = match[2] as keyof typeof timeUnitInMilliseconds;

  return new Date(fromDate.getTime() + amount * timeUnitInMilliseconds[unit]);
}
