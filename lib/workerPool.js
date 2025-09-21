const { weatherQueue } = require('./weatherQueue');
const { newsQueue } = require('./newsQueue');
const { qrQueue } = require('./qrQueue');
const WeatherWorker = require('../workers/weatherWorker');
const NewsWorker = require('../workers/newsWorker');
const QRWorker = require('../workers/qrWorker');

class WorkerPool {
  constructor(workerCount = 3) {
    this.workerCount = Math.floor(workerCount);
    this.weatherWorkers = [];
    this.newsWorkers = [];
    this.qrWorkers = [];
    this.isRunning = false;
  }

  async start() {
    if (this.isRunning) {
      console.log('Worker pool is already running');
      return;
    }

    console.log(`Starting worker pool with ${this.workerCount} workers`);

    // Create weather workers
    for (let i = 0; i < this.workerCount; i++) {
      const worker = new WeatherWorker();
      this.weatherWorkers.push(worker);
    }

    // Create news workers (fewer since news collection is less frequent)
    const newsWorkerCount = Math.max(1, Math.floor(this.workerCount / 2));
    for (let i = 0; i < newsWorkerCount; i++) {
      const worker = new NewsWorker();
      this.newsWorkers.push(worker);
    }

    // Create QR workers (even fewer since QR collection is less frequent)
    const qrWorkerCount = Math.max(1, Math.floor(this.workerCount / 3));
    for (let i = 0; i < qrWorkerCount; i++) {
      const worker = new QRWorker();
      this.qrWorkers.push(worker);
    }


    // Set up queue processors
    this.setupWeatherQueueProcessor();
    this.setupNewsQueueProcessor();
    this.setupQRQueueProcessor();

    this.isRunning = true;
    console.log(`Worker pool started with ${this.weatherWorkers.length} weather workers, ${this.newsWorkers.length} news workers, and ${this.qrWorkers.length} QR workers`);
  }

  async stop() {
    if (!this.isRunning) {
      console.log('Worker pool is not running');
      return;
    }

    console.log('Stopping worker pool...');
    this.isRunning = false;
    
    await weatherQueue.close();
    await newsQueue.close();
    await qrQueue.close();
    console.log('Worker pool stopped');
  }

  setupWeatherQueueProcessor() {
    console.log('Setting up queue processor for weather-data-collection jobs');
    
    weatherQueue.process('weather-data-collection', Math.floor(this.workerCount), async (job) => {
      // Find an available worker (simple round-robin)
      const workerIndex = job.id % this.weatherWorkers.length;
      const worker = this.weatherWorkers[workerIndex];
      const workerId = workerIndex + 1;
      
      console.log(`Weather Worker ${workerId} picked up job ${job.id} for region: ${job.data.region}`);
      
      try {
        const result = await worker.processWeatherJob(job);
        console.log(`Weather Worker ${workerId} completed job ${job.id}`);
        return result;
      } catch (error) {
        console.error(`Weather Worker ${workerId} failed job ${job.id}:`, error.message);
        throw error;
      }
    });
  }

  setupNewsQueueProcessor() {
    console.log('Setting up queue processor for news-data-collection jobs');
    
    newsQueue.process('news-data-collection', Math.floor(this.newsWorkers.length), async (job) => {
      // Find an available worker (simple round-robin)
      const workerIndex = job.id % this.newsWorkers.length;
      const worker = this.newsWorkers[workerIndex];
      const workerId = workerIndex + 1;
      
      console.log(`News Worker ${workerId} picked up job ${job.id} for type: ${job.data.type}`);
      
      try {
        const result = await worker.processNewsJob(job);
        console.log(`News Worker ${workerId} completed job ${job.id}`);
        return result;
      } catch (error) {
        console.error(`News Worker ${workerId} failed job ${job.id}:`, error.message);
        throw error;
      }
    });
  }

  setupQRQueueProcessor() {
    console.log('Setting up queue processor for qr-data-collection jobs');
    
    qrQueue.process('qr-data-collection', Math.floor(this.qrWorkers.length), async (job) => {
      // Find an available worker (simple round-robin)
      const workerIndex = job.id % this.qrWorkers.length;
      const worker = this.qrWorkers[workerIndex];
      const workerId = workerIndex + 1;
      
      console.log(`QR Worker ${workerId} picked up job ${job.id} for type: ${job.data.type}`);
      
      try {
        const result = await worker.processQRJob(job);
        console.log(`QR Worker ${workerId} completed job ${job.id}`);
        return result;
      } catch (error) {
        console.error(`QR Worker ${workerId} failed job ${job.id}:`, error.message);
        throw error;
      }
    });
  }


  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getStatus() {
    const weatherHealthChecks = await Promise.all(
      this.weatherWorkers.map(worker => worker.healthCheck())
    );

    const newsHealthChecks = await Promise.all(
      this.newsWorkers.map(worker => worker.getStatus())
    );

    const qrHealthChecks = await Promise.all(
      this.qrWorkers.map(worker => worker.getStatus())
    );


    return {
      isRunning: this.isRunning,
      weatherWorkers: {
        count: this.weatherWorkers.length,
        status: weatherHealthChecks,
      },
      newsWorkers: {
        count: this.newsWorkers.length,
        status: newsHealthChecks,
      },
      qrWorkers: {
        count: this.qrWorkers.length,
        status: qrHealthChecks,
      },
    };
  }

  async restart() {
    await this.stop();
    await this.delay(2000);
    await this.start();
  }
}

const workerPool = new WorkerPool(process.env.WORKER_COUNT || 3);

module.exports = workerPool;
