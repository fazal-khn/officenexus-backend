import Redis from 'ioredis';
import { REDIS_URL } from './env';
import logger from './logger';

const createRedisClient = (): Redis => {
  const client = new Redis(REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 3,
    retryStrategy(times: number) {
      if (times > 10) {
        logger.error('Redis: max retries reached, giving up');
        return null; // stop retrying
      }
      const delay = Math.min(times * 200, 3000);
      logger.warn(`Redis: retrying connection in ${delay}ms (attempt ${times})`);
      return delay;
    },
    reconnectOnError(err: Error) {
      const targetErrors = ['READONLY', 'ECONNRESET', 'ETIMEDOUT'];
      if (targetErrors.some((e) => err.message.includes(e))) {
        logger.warn(`Redis: reconnecting due to error: ${err.message}`);
        return true;
      }
      return false;
    },
  });

  client.on('connect', () => {
    logger.info('Redis: connected successfully');
  });

  client.on('ready', () => {
    logger.info('Redis: client is ready');
  });

  client.on('error', (err: Error) => {
    logger.error(`Redis error: ${err.message}`);
  });

  client.on('close', () => {
    logger.warn('Redis: connection closed');
  });

  client.on('reconnecting', () => {
    logger.warn('Redis: reconnecting…');
  });

  client.on('end', () => {
    logger.warn('Redis: connection ended (no more reconnects)');
  });

  // Initiate connection
  client.connect().catch((err: Error) => {
    logger.error(`Redis: initial connect failed – ${err.message}`);
  });

  return client;
};

const redisClient = createRedisClient();

// ── Graceful shutdown helper ──────────────────────────────────────────────────
export const disconnectRedis = async (): Promise<void> => {
  try {
    await redisClient.quit();
    logger.info('Redis: disconnected gracefully');
  } catch (err) {
    logger.error('Redis: error during disconnect', err);
  }
};

export default redisClient;
