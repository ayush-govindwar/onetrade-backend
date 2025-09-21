const Redis = require('ioredis');

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: process.env.REDIS_DB || 0,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
  lazyConnect: true,
};

// Create Redis connection
const redis = new Redis(redisConfig);

// Handle Redis connection events
redis.on('connect', () => {
  console.log(' Redis connected successfully');
});

redis.on('error', (err) => {
  console.error(' Redis connection error:', err);
});

redis.on('close', () => {
  console.log(' Redis connection closed');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log(' Closing Redis connection...');
  await redis.quit();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log(' Closing Redis connection...');
  await redis.quit();
  process.exit(0);
});

module.exports = redis;
