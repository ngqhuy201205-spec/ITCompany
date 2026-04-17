const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Simple stream to a security.log file
const securityLogStream = fs.createWriteStream(path.join(logDir, 'security.log'), { flags: 'a' });

const formatMessage = (level, context, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  return JSON.stringify({
    timestamp,
    level,
    context,
    message,
    ...meta
  });
};

const logger = {
  info: (context, message, meta = {}) => {
    const formatted = formatMessage('INFO', context, message, meta);
    console.log(formatted);
  },
  warn: (context, message, meta = {}) => {
    const formatted = formatMessage('WARN', context, message, meta);
    console.warn(formatted);
  },
  error: (context, message, meta = {}) => {
    const formatted = formatMessage('ERROR', context, message, meta);
    console.error(formatted);
  },
  security: {
    alert: (event, message, meta = {}) => {
      const formatted = formatMessage('SECURITY_ALERT', event, message, meta);
      console.error(`🚨 ${formatted}`);
      securityLogStream.write(formatted + '\n');
    },
    info: (event, message, meta = {}) => {
      const formatted = formatMessage('SECURITY_INFO', event, message, meta);
      console.log(`🛡️ ${formatted}`);
      securityLogStream.write(formatted + '\n');
    }
  }
};

module.exports = logger;
