const cron = require('node-cron');

class CronService {
  constructor() {
    this.tasks = new Map();
  }

  // Add a new cron job
  addTask(name, schedule, taskFunction, options = {}) {
    if (this.tasks.has(name)) {
      console.warn(` Cron task "${name}" already exists. Stopping previous task.`);
      this.removeTask(name);
    }

    const task = cron.schedule(schedule, taskFunction, {
      scheduled: false,
      timezone: options.timezone || 'UTC',
      ...options,
    });

    this.tasks.set(name, task);
    console.log(` Cron task "${name}" added with schedule: ${schedule}`);
    
    return task;
  }

  // Start a specific task
  startTask(name) {
    const task = this.tasks.get(name);
    if (task) {
      task.start();
      console.log(` Cron task "${name}" started`);
    } else {
      console.warn(` Cron task "${name}" not found`);
    }
  }

  // Stop a specific task
  stopTask(name) {
    const task = this.tasks.get(name);
    if (task) {
      task.stop();
      console.log(` Cron task "${name}" stopped`);
    } else {
      console.warn(` Cron task "${name}" not found`);
    }
  }

  // Remove a specific task
  removeTask(name) {
    const task = this.tasks.get(name);
    if (task) {
      task.destroy();
      this.tasks.delete(name);
      console.log(` Cron task "${name}" removed`);
    } else {
      console.warn(` Cron task "${name}" not found`);
    }
  }

  // Start all tasks
  startAll() {
    this.tasks.forEach((task, name) => {
      task.start();
      console.log(` Cron task "${name}" started`);
    });
  }

  // Stop all tasks
  stopAll() {
    this.tasks.forEach((task, name) => {
      task.stop();
      console.log(` Cron task "${name}" stopped`);
    });
  }

  // Get all tasks
  getTasks() {
    return Array.from(this.tasks.keys());
  }

  // Check if a task exists
  hasTask(name) {
    return this.tasks.has(name);
  }
}

// Create singleton instance
const cronService = new CronService();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log(' Stopping all cron tasks...');
  cronService.stopAll();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log(' Stopping all cron tasks...');
  cronService.stopAll();
  process.exit(0);
});

module.exports = cronService;
