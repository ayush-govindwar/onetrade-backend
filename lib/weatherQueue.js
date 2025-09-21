const Queue = require('bull');
const redis = require('./redis');

const weatherQueue = new Queue('weather processing', {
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
    priority: 1,
  },
});

const deadLetterQueue = new Queue('weather dead letter', {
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

weatherQueue.on('completed', (job, result) => {
  console.log(`Weather job ${job.id} completed for region: ${job.data.region}`);
});

weatherQueue.on('failed', (job, err) => {
  console.error(`Weather job ${job.id} failed for region: ${job.data.region}`, err.message);
  
  if (job.attemptsMade >= job.opts.attempts) {
    console.log(`Moving job ${job.id} to dead letter queue`);
    deadLetterQueue.add('failed-weather-job', {
      originalJob: job.data,
      error: err.message,
      failedAt: new Date().toISOString(),
    });
  }
});

weatherQueue.on('stalled', (job) => {
  console.warn(`Weather job ${job.id} stalled for region: ${job.data.region}`);
});

weatherQueue.on('waiting', (jobId) => {
  console.log(`Weather job ${jobId} waiting in queue`);
});

weatherQueue.on('active', (job) => {
  console.log(`Weather job ${job.id} active for region: ${job.data.region}`);
});

const addWeatherJob = async (region) => {
  try {
    const job = await weatherQueue.add('weather-data-collection', {
      type: 'weather',
      region: region,
      timestamp: new Date().toISOString(),
    }, {
      priority: 1,
      delay: 0,
    });
    
    console.log(`Weather job added for region: ${region}, job ID: ${job.id}`);
    return job;
  } catch (error) {
    console.error(`Failed to add weather job for region ${region}:`, error);
    throw error;
  }
};

const addGlobalWeatherJob = async () => {
  return addWeatherJob('global');
};

const getQueueStats = async () => {
  const waiting = await weatherQueue.getWaiting();
  const active = await weatherQueue.getActive();
  const completed = await weatherQueue.getCompleted();
  const failed = await weatherQueue.getFailed();
  
  return {
    waiting: waiting.length,
    active: active.length,
    completed: completed.length,
    failed: failed.length,
  };
};

const gracefulShutdown = async () => {
  console.log('Closing weather queues...');
  await weatherQueue.close();
  await deadLetterQueue.close();
  console.log('Weather queues closed');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

module.exports = {
  weatherQueue,
  deadLetterQueue,
  addWeatherJob,
  addGlobalWeatherJob,
  getQueueStats,
};
