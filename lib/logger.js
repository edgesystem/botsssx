const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');
const fs = require('fs');

const sensitiveFields = ['token', 'password', 'secret', 'apikey', 'api_key', 'authorization', 'auth'];

function sanitize(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitize(item));
  }

  const sanitized = {};
  for (const key in obj) {
    const lowerKey = key.toLowerCase();
    if (sensitiveFields.some(field => lowerKey.includes(field))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitized[key] = sanitize(obj[key]);
    } else {
      sanitized[key] = obj[key];
    }
  }
  return sanitized;
}

function createLogger(options = {}) {
  const {
    serviceName = 'discord-bot',
    logsDir = path.join(process.cwd(), 'logs'),
    level = process.env.LOG_LEVEL || 'info',
    maxSize = '20m',
    maxFiles = '14d',
    enableConsole = true,
    enableFile = true
  } = options;

  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const isDevelopment = process.env.NODE_ENV !== 'production';

  const formats = [];
  formats.push(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }));
  formats.push(winston.format.errors({ stack: true }));
  
  formats.push(winston.format((info) => {
    if (info.meta) {
      info.meta = sanitize(info.meta);
    }
    if (info.error) {
      info.error = sanitize(info.error);
    }
    return info;
  })());

  const transports = [];

  if (enableConsole) {
    transports.push(
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
            let log = `${timestamp} [${level}]`;
            if (service) log += ` [${service}]`;
            log += `: ${message}`;
            
            const metaKeys = Object.keys(meta);
            if (metaKeys.length > 0 && metaKeys[0] !== 'stack') {
              log += ` ${JSON.stringify(sanitize(meta))}`;
            }
            
            return log;
          })
        )
      })
    );
  }

  if (enableFile) {
    transports.push(
      new DailyRotateFile({
        filename: path.join(logsDir, 'error-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        level: 'error',
        maxSize,
        maxFiles,
        format: winston.format.combine(
          winston.format.json()
        )
      })
    );

    transports.push(
      new DailyRotateFile({
        filename: path.join(logsDir, 'combined-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        maxSize,
        maxFiles,
        format: winston.format.combine(
          winston.format.json()
        )
      })
    );

    transports.push(
      new DailyRotateFile({
        filename: path.join(logsDir, 'debug-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        level: 'debug',
        maxSize,
        maxFiles: '7d',
        format: winston.format.combine(
          winston.format.json()
        )
      })
    );
  }

  const logger = winston.createLogger({
    level,
    format: winston.format.combine(...formats),
    defaultMeta: { service: serviceName },
    transports,
    exitOnError: false
  });

  logger.sanitize = sanitize;

  return logger;
}

module.exports = createLogger;
