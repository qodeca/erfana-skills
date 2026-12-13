// Times are whole hundredths of a second.

const TIME = /^(?:(\d{1,2}):)?(\d{1,2})\.(\d{2})\d?$/;

// Returns undefined when the text is not a time.
export function parseTime(text) {
  const match = TIME.exec(text);
  if (!match) return undefined;
  const [, minutes, seconds, hundredths] = match;
  if (minutes !== undefined && (seconds.length < 2 || Number(seconds) > 59)) return undefined;
  const time = (Number(minutes ?? 0) * 60 + Number(seconds)) * 100 + Number(hundredths);
  return time > 0 ? time : undefined;
}

export function formatTime(time) {
  const minutes = Math.floor(time / 6000);
  const rest = time % 6000;
  const seconds = Math.floor(rest / 100);
  const hundredths = String(rest % 100).padStart(2, '0');
  return minutes > 0
    ? `${minutes}:${String(seconds).padStart(2, '0')}.${hundredths}`
    : `${seconds}.${hundredths}`;
}
