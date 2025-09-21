const Queue = require('bull');
const redis = require('./redis');

const newsQueue = new Queue('news processing', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
  },
  defaultJobOptions: {
    removeOnComplete: 50,
    removeOnFail: 20,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    priority: 2, // Higher priority than weather
  },
});

const deadLetterQueue = new Queue('news dead letter', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
  },
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

newsQueue.on('completed', (job, result) => {
  console.log(`News job ${job.id} completed for type: ${job.data.type}`);
});

newsQueue.on('failed', (job, err) => {
  console.error(`News job ${job.id} failed for type: ${job.data.type}`, err.message);
  
  if (job.attemptsMade >= job.opts.attempts) {
    console.log(`Moving news job ${job.id} to dead letter queue`);
    deadLetterQueue.add('failed-news-job', {
      originalJob: job.data,
      error: err.message,
      failedAt: new Date().toISOString(),
    });
  }
});

newsQueue.on('stalled', (job) => {
  console.warn(`News job ${job.id} stalled for type: ${job.data.type}`);
});

newsQueue.on('waiting', (jobId) => {
  console.log(`News job ${jobId} waiting in queue`);
});

newsQueue.on('active', (job) => {
  console.log(`News job ${job.id} active for type: ${job.data.type}`);
});

const addNewsJob = async (type, options = {}) => {
  try {
    const job = await newsQueue.add('news-data-collection', {
      type: type,
      options: options,
      timestamp: new Date().toISOString(),
    }, {
      priority: 2,
      delay: 0,
    });
    
    console.log(`News job added for type: ${type}, job ID: ${job.id}`);
    return job;
  } catch (error) {
    console.error(`Failed to add news job for type ${type}:`, error);
    throw error;
  }
};

const addMarineRouteNewsJob = async (options = {}) => {
  return addNewsJob('marine_route', options);
};

const addSearchNewsJob = async (query, options = {}) => {
  return addNewsJob('search', { query, ...options });
};

const getQueueStats = async () => {
  const waiting = await newsQueue.getWaiting();
  const active = await newsQueue.getActive();
  const completed = await newsQueue.getCompleted();
  const failed = await newsQueue.getFailed();
  
  return {
    waiting: waiting.length,
    active: active.length,
    completed: completed.length,
    failed: failed.length,
  };
};

const gracefulShutdown = async () => {
  console.log('Closing news queues...');
  await newsQueue.close();
  await deadLetterQueue.close();
  console.log('News queues closed');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

module.exports = {
  newsQueue,
  deadLetterQueue,
  addNewsJob,
  addMarineRouteNewsJob,
  addSearchNewsJob,
  getQueueStats,
};
