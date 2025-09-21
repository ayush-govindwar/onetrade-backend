const Queue = require('bull');
const redis = require('./redis');

const qrQueue = new Queue('qr processing', {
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
    priority: 3, // Lower priority than news
  },
});

const deadLetterQueue = new Queue('qr dead letter', {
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

qrQueue.on('completed', (job, result) => {
  console.log(`QR job ${job.id} completed for type: ${job.data.type}`);
});

qrQueue.on('failed', (job, err) => {
  console.error(`QR job ${job.id} failed for type: ${job.data.type}`, err.message);
  
  if (job.attemptsMade >= job.opts.attempts) {
    console.log(`Moving QR job ${job.id} to dead letter queue`);
    deadLetterQueue.add('failed-qr-job', {
      originalJob: job.data,
      error: err.message,
      failedAt: new Date().toISOString(),
    });
  }
});

qrQueue.on('stalled', (job) => {
  console.warn(`QR job ${job.id} stalled for type: ${job.data.type}`);
});

qrQueue.on('waiting', (jobId) => {
  console.log(`QR job ${jobId} waiting in queue`);
});

qrQueue.on('active', (job) => {
  console.log(`QR job ${job.id} active for type: ${job.data.type}`);
});

const addQRJob = async (type, options = {}) => {
  try {
    const job = await qrQueue.add('qr-data-collection', {
      type: type,
      options: options,
      timestamp: new Date().toISOString(),
    }, {
      priority: 3,
      delay: 0,
    });
    
    console.log(`QR job added for type: ${type}, job ID: ${job.id}`);
    return job;
  } catch (error) {
    console.error(`Failed to add QR job for type ${type}:`, error);
    throw error;
  }
};

const addQRCollectionJob = async (options = {}) => {
  return addQRJob('collection', options);
};

const addQRSearchJob = async (searchTerm, options = {}) => {
  return addQRJob('search', { searchTerm, ...options });
};

const getQueueStats = async () => {
  const waiting = await qrQueue.getWaiting();
  const active = await qrQueue.getActive();
  const completed = await qrQueue.getCompleted();
  const failed = await qrQueue.getFailed();
  
  return {
    waiting: waiting.length,
    active: active.length,
    completed: completed.length,
    failed: failed.length,
  };
};

const gracefulShutdown = async () => {
  console.log('Closing QR queues...');
  await qrQueue.close();
  await deadLetterQueue.close();
  console.log('QR queues closed');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

module.exports = {
  qrQueue,
  deadLetterQueue,
  addQRJob,
  addQRCollectionJob,
  addQRSearchJob,
  getQueueStats,
};
