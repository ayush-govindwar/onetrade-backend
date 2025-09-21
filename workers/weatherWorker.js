const WeatherService = require('../services/weatherService');
const WeatherDataService = require('../services/weatherDataService');

class WeatherWorker {
  constructor() {
    this.weatherService = new WeatherService();
    this.weatherDataService = new WeatherDataService();
    this.isProcessing = false;
  }

  async processWeatherJob(job) {
    if (this.isProcessing) {
      console.log('Worker already processing, skipping job');
      return;
    }

    this.isProcessing = true;
    
    try {
      console.log(`Processing weather job ${job.id} for region: ${job.data.region}`);
      
      const weatherData = await this.collectWeatherData(job.data.region);
      
      if (weatherData && weatherData.length > 0) {
        await this.weatherDataService.saveMultipleWeatherData(weatherData);
        console.log(`Successfully processed ${weatherData.length} weather records for job ${job.id}`);
      } else {
        console.log(`No weather data collected for job ${job.id}`);
      }
      
      return { success: true, recordsProcessed: weatherData.length };
    } catch (error) {
      console.error(`Weather job ${job.id} failed:`, error.message);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  async collectWeatherData(region) {
    const majorCities = this.getMajorCities(region);
    const weatherData = [];

    console.log(`Collecting marine weather data for ${majorCities.length} coastal cities along India-Singapore route`);

    for (const city of majorCities) {
      try {
        const data = await this.weatherService.getWeatherByCity(city.name, city.country);
        if (data) {
          weatherData.push(data);
          console.log(`Marine weather collected for ${city.name}, ${city.country}`);
        }
        
        await this.delay(1000);
      } catch (error) {
        console.error(`Failed to collect marine weather for ${city.name}, ${city.country}:`, error.message);
      }
    }

    return weatherData;
  }

  getMajorCities(region) {
    const cities = {
      global: [
        // India - Major ports
        { name: 'Mumbai', country: 'IN' },
        { name: 'Chennai', country: 'IN' },
        { name: 'Kochi', country: 'IN' },
        
        // Sri Lanka - Port cities
        { name: 'Colombo', country: 'LK' },
        { name: 'Galle', country: 'LK' },
        
        // Maldives - Port cities
        { name: 'Male', country: 'MV' },
        { name: 'Addu City', country: 'MV' },
        
        // Indonesia - Major ports along route
        { name: 'Jakarta', country: 'ID' },
        { name: 'Medan', country: 'ID' },
        { name: 'Surabaya', country: 'ID' },
        { name: 'Banda Aceh', country: 'ID' },
        
        // Malaysia - Port cities
        { name: 'Kuala Lumpur', country: 'MY' },
        { name: 'Penang', country: 'MY' },
        { name: 'Johor Bahru', country: 'MY' },
        
        // Singapore - Destination
        { name: 'Singapore', country: 'SG' },
      ],
    };

    return cities[region] || cities.global;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async healthCheck() {
    try {
      await this.weatherService.getWeatherByCity('London', 'GB');
      return { status: 'healthy', timestamp: new Date().toISOString() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() };
    }
  }
}

module.exports = WeatherWorker;
