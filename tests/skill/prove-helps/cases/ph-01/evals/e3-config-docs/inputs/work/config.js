module.exports = {
  port: Number(process.env.PORT || 8080),
  logLevel: process.env.LOG_LEVEL || 'info',
  dataDir: process.env.DATA_DIR || './data',
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 30000),
}
