import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import { NODE_ENV } from './env';

const { combine, timestamp, printf, colorize, errors, json, splat } =
  winston.format;

// ── Custom human-readable format ─────────────────────────────────────────────
const consoleFormat = printf(({ level, message, timestamp: ts, stack, ...meta }) => {
  let log = `${ts} [${level}] ${message}`;
  if (stack) log += `\n${stack}`;
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return log + metaStr;
});

// ── Transports ────────────────────────────────────────────────────────────────
const logsDir = path.resolve(process.cwd(), 'logs');

const fileTransportOptions: any = {
  dirname: logsDir,
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
};

const errorFileTransport = new DailyRotateFile({
  ...fileTransportOptions,
  filename: 'error-%DATE%.log',
  level: 'error',
});

const combinedFileTransport = new DailyRotateFile({
  ...fileTransportOptions,
  filename: 'combined-%DATE%.log',
});

const consoleTransport = new winston.transports.Console({
  format: combine(
    colorize({ all: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    splat(),
    consoleFormat
  ),
});

// ── Logger factory ────────────────────────────────────────────────────────────
const logger = winston.createLogger({
  level: NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    splat(),
    json()
  ),
  defaultMeta: { service: 'officenexus-backend' },
  transports:
    NODE_ENV === 'production'
      ? [errorFileTransport, combinedFileTransport, consoleTransport]
      : [consoleTransport],
  exitOnError: false,
});

// ── Stream for Morgan ─────────────────────────────────────────────────────────
export const morganStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};

export default logger;
