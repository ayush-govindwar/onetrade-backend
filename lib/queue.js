const Queue = require('bull');
const redis = require('./redis');

// Create a simple Bull queue
const taskQueue = new Queue('task processing', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
  },
  defaultJobOptions: {
    removeOnComplete: 10,
    removeOnFail: 5,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Queue event handlers
taskQueue.on('completed', (job, result) => {
  console.log(`Task job ${job.id} completed:`, result);
});

taskQueue.on('failed', (job, err) => {
  console.error(`Task job ${job.id} failed:`, err.message);
});

taskQueue.on('stalled', (job) => {
  console.warn(`Task job ${job.id} stalled`);
});

taskQueue.on('waiting', (jobId) => {
  console.log(`Task job ${jobId} waiting`);
});

taskQueue.on('active', (job) => {
  console.log(`Task job ${job.id} active`);
});

// Graceful shutdown
const gracefulShutdown = async () => {
  console.log('Closing queue...');
  await taskQueue.close();
  console.log('Queue closed');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

module.exports = {
  taskQueue,
  redis,
};
