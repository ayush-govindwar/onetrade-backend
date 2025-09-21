const cron = require('node-cron');
const { addQRCollectionJob } = require('./qrQueue');

class QRCronService {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) {
      console.log('QR cron service is already running');
      return;
    }

    console.log('Starting QR cron service...');

    // Collect QR data every 6 hours (less frequent than news)
    const qrCollectionJob = cron.schedule('0 */6 * * *', async () => {
      try {
        console.log('Triggering QR data collection for India-Singapore...');
        await addQRCollectionJob({
          limit: 50, // Collect up to 50 records per run
          country: 'IN', // Focus on India
          status: 'active'
        });
      } catch (error) {
        console.error('Error triggering QR data collection:', error);
      }
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Cleanup old QR data every week at 3 AM UTC
    const cleanupJob = cron.schedule('0 3 * * 0', async () => {
      try {
        console.log('Triggering QR data cleanup...');
        const QRDataService = require('../services/qrDataService');
        const qrDataService = new QRDataService();
        await qrDataService.deleteOldQRData(365); // Delete QR data older than 1 year
      } catch (error) {
        console.error('Error during QR data cleanup:', error);
      }
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Store job references
    this.jobs.set('qrCollection', qrCollectionJob);
    this.jobs.set('cleanup', cleanupJob);

    // Start the jobs
    qrCollectionJob.start();
    cleanupJob.start();

    this.isRunning = true;
    console.log('QR cron service started successfully');
    console.log('- QR data collection: Every 6 hours');
    console.log('- QR data cleanup: Weekly at 3 AM UTC');
  }

  stop() {
    if (!this.isRunning) {
      console.log('QR cron service is not running');
      return;
    }

    console.log('Stopping QR cron service...');

    // Stop all jobs
    for (const [name, job] of this.jobs) {
      job.stop();
      console.log(`Stopped ${name} job`);
    }

    this.jobs.clear();
    this.isRunning = false;
    console.log('QR cron service stopped');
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
  async triggerQRCollection() {
    try {
      console.log('Manually triggering QR data collection for India-Singapore...');
      await addQRCollectionJob({
        limit: 50,
        country: 'IN', // Focus on India
        status: 'active'
      });
      return { success: true, message: 'QR data collection triggered for India-Singapore' };
    } catch (error) {
      console.error('Error manually triggering QR collection:', error);
      return { success: false, error: error.message };
    }
  }

  async triggerQRCleanup() {
    try {
      console.log('Manually triggering QR data cleanup...');
      const QRDataService = require('../services/qrDataService');
      const qrDataService = new QRDataService();
      const deletedCount = await qrDataService.deleteOldQRData(365);
      return { success: true, message: `Cleaned up ${deletedCount} old QR records` };
    } catch (error) {
      console.error('Error manually triggering QR cleanup:', error);
      return { success: false, error: error.message };
    }
  }
}

// Create singleton instance
const qrCronService = new QRCronService();

module.exports = qrCronService;
