const cron = require('node-cron');
const { addMarineRouteNewsJob } = require('./newsQueue');

class NewsCronService {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) {
      console.log('News cron service is already running');
      return;
    }

    console.log('Starting news cron service...');

    // Collect marine route news every 2 hours
    const marineNewsJob = cron.schedule('0 */2 * * *', async () => {
    // const marineNewsJob = cron.schedule('*/5 * * * *', async () => {
      try {
        console.log('Triggering marine route news collection...');
        await addMarineRouteNewsJob({
          size: 50, // Collect up to 50 articles per run
        });
      } catch (error) {
        console.error('Error triggering marine route news collection:', error);
      }
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Cleanup old news every day at 2 AM UTC
    const cleanupJob = cron.schedule('0 2 * * *', async () => {
      try {
        console.log('Triggering news cleanup...');
        const NewsDataService = require('../services/newsDataService');
        const newsDataService = new NewsDataService();
        await newsDataService.deleteOldNews(30); // Delete news older than 30 days
      } catch (error) {
        console.error('Error during news cleanup:', error);
      }
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Store job references
    this.jobs.set('marineNews', marineNewsJob);
    this.jobs.set('cleanup', cleanupJob);

    // Start the jobs
    marineNewsJob.start();
    cleanupJob.start();

    this.isRunning = true;
    console.log('News cron service started successfully');
    console.log('- Marine route news collection: Every 2 hours');
    console.log('- News cleanup: Daily at 2 AM UTC');
  }

  stop() {
    if (!this.isRunning) {
      console.log('News cron service is not running');
      return;
    }

    console.log('Stopping news cron service...');

    // Stop all jobs
    for (const [name, job] of this.jobs) {
      job.stop();
      console.log(`Stopped ${name} job`);
    }

    this.jobs.clear();
    this.isRunning = false;
    console.log('News cron service stopped');
  }

  getStatus() {
    const jobStatuses = {};
    
    for (const [name, job] of this.jobs) {
      jobStatuses[name] = {
        running: job.running,
        lastDate: job.lastDate,
        nextDate: job.nextDate
      };
    }

    return {
      isRunning: this.isRunning,
      jobs: jobStatuses,
      timestamp: new Date().toISOString()
    };
  }

  // Manual trigger methods for testing
  async triggerMarineNewsCollection() {
    try {
      console.log('Manually triggering marine route news collection...');
      await addMarineRouteNewsJob({
        size: 50,
      });
      return { success: true, message: 'Marine news collection triggered' };
    } catch (error) {
      console.error('Error manually triggering marine news collection:', error);
      return { success: false, error: error.message };
    }
  }

  async triggerNewsCleanup() {
    try {
      console.log('Manually triggering news cleanup...');
      const NewsDataService = require('../services/newsDataService');
      const newsDataService = new NewsDataService();
      const deletedCount = await newsDataService.deleteOldNews(30);
      return { success: true, message: `Cleaned up ${deletedCount} old news articles` };
    } catch (error) {
      console.error('Error manually triggering news cleanup:', error);
      return { success: false, error: error.message };
    }
  }
}

// Create singleton instance
const newsCronService = new NewsCronService();

module.exports = newsCronService;
