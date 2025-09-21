const prismaService = require('../lib/prisma');

class WeatherDataService {
  constructor() {
    this.prisma = prismaService.getClient();
  }

  async saveWeatherData(weatherData) {
    try {
      const savedData = await this.prisma.weatherData.create({
        data: weatherData,
      });
      
      console.log(`Weather data saved for ${weatherData.locationName}, ${weatherData.locationCountry}`);
      return savedData;
    } catch (error) {
      console.error('Failed to save weather data:', error);
      throw new Error(`Database save failed: ${error.message}`);
    }
  }

  async saveMultipleWeatherData(weatherDataArray) {
    try {
      const savedData = await this.prisma.weatherData.createMany({
        data: weatherDataArray,
        skipDuplicates: true,
      });
      
      console.log(`Saved ${savedData.count} weather data records`);
      return savedData;
    } catch (error) {
      console.error('Failed to save multiple weather data:', error);
      throw new Error(`Database batch save failed: ${error.message}`);
    }
  }

  async getLatestWeatherData(limit = 100) {
    try {
      return await this.prisma.weatherData.findMany({
        orderBy: {
          collectedAt: 'desc',
        },
        take: limit,
      });
    } catch (error) {
      console.error('Failed to fetch latest weather data:', error);
      throw new Error(`Database fetch failed: ${error.message}`);
    }
  }

  async getWeatherDataByLocation(lat, lng, limit = 10) {
    try {
      return await this.prisma.weatherData.findMany({
        where: {
          locationLat: lat,
          locationLng: lng,
        },
        orderBy: {
          collectedAt: 'desc',
        },
        take: limit,
      });
    } catch (error) {
      console.error('Failed to fetch weather data by location:', error);
      throw new Error(`Database fetch failed: ${error.message}`);
    }
  }

  async getWeatherDataByCountry(country, limit = 50) {
    try {
      return await this.prisma.weatherData.findMany({
        where: {
          locationCountry: country,
        },
        orderBy: {
          collectedAt: 'desc',
        },
        take: limit,
      });
    } catch (error) {
      console.error('Failed to fetch weather data by country:', error);
      throw new Error(`Database fetch failed: ${error.message}`);
    }
  }

  async cleanupOldData(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await this.prisma.weatherData.deleteMany({
        where: {
          collectedAt: {
            lt: cutoffDate,
          },
        },
      });
      
      console.log(`Cleaned up ${result.count} old weather data records`);
      return result;
    } catch (error) {
      console.error('Failed to cleanup old weather data:', error);
      throw new Error(`Database cleanup failed: ${error.message}`);
    }
  }
}

module.exports = WeatherDataService;
