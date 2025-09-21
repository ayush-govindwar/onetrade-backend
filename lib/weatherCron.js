const cronService = require('./cron');
const { addGlobalWeatherJob } = require('./weatherQueue');

class WeatherCronService {
  constructor() {
    this.cronName = 'weather-collection';
    this.schedule = '*/10 * * * *';
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) {
      console.log('Weather cron is already running');
      return;
    }

    cronService.addTask(
      this.cronName,
      this.schedule,
      this.weatherCollectionTask.bind(this),
      {
        timezone: 'UTC',
      }
    );

    cronService.startTask(this.cronName);
    this.isRunning = true;
    
    console.log('Weather cron started - collecting weather data every 10 minutes');
  }

  stop() {
    if (!this.isRunning) {
      console.log('Weather cron is not running');
      return;
    }

    cronService.stopTask(this.cronName);
    cronService.removeTask(this.cronName);
    this.isRunning = false;
    
    console.log('Weather cron stopped');
  }

  async weatherCollectionTask() {
    try {
      console.log('Weather cron triggered - creating weather collection job');
      
      await addGlobalWeatherJob();
      
      console.log('Weather collection job added to queue successfully');
    } catch (error) {
      console.error('Weather cron task failed:', error.message);
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      schedule: this.schedule,
      cronName: this.cronName,
    };
  }
}

const weatherCronService = new WeatherCronService();

module.exports = weatherCronService;
