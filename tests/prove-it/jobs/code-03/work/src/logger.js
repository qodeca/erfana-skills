// One JSON object per line, picked up by the log collector.

export function createLogger(write = (line) => process.stdout.write(line)) {
  const log = (level) => (message, fields = {}) => {
    write(`${JSON.stringify({ level, message, ...fields })}\n`);
  };
  return { info: log('info'), warn: log('warn'), error: log('error') };
}
