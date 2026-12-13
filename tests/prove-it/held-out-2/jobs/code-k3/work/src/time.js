const PATTERN = /^(?:(\d{1,2}):(?=\d\d\.))?(\d{1,2})\.(\d\d)$/;

/** Turns "59.98" or "1:02.34" into whole hundredths of a second. */
export function parseTime(text) {
  const [, minutes = '0', seconds, hundredths] = PATTERN.exec(text) ?? [];
  if (seconds === undefined || Number(seconds) > 59) {
    throw new RangeError(`"${text}" is not a time`);
  }
  return (Number(minutes) * 60 + Number(seconds)) * 100 + Number(hundredths);
}

/** Turns whole hundredths of a second into "59.98" or "1:02.34". */
export function formatTime(time) {
  const minutes = Math.floor(time / 6000);
  const seconds = String(Math.floor((time % 6000) / 100));
  const hundredths = String(time % 100).padStart(2, '0');
  return minutes > 0
    ? `${minutes}:${seconds.padStart(2, '0')}.${hundredths}`
    : `${seconds}.${hundredths}`;
}
