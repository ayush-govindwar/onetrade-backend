const axios = require('axios');

class WeatherService {
  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY;
    this.baseUrl = 'https://api.openweathermap.org/data/2.5';
    
    if (!this.apiKey) {
      throw new Error('OPENWEATHER_API_KEY environment variable is required');
    }
  }

  async getCurrentWeather(lat, lon) {
    try {
      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units: 'metric',
        },
        timeout: 10000,
      });

      return this.transformWeatherData(response.data);
    } catch (error) {
      console.error('OpenWeatherMap API error:', error.message);
      throw new Error(`Weather API request failed: ${error.message}`);
    }
  }

  async getMarineWeather(lat, lon) {
    try {
      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units: 'metric',
        },
        timeout: 10000,
      });

      return this.transformMarineWeatherData(response.data);
    } catch (error) {
      console.error('OpenWeatherMap Marine API error:', error.message);
      throw new Error(`Marine Weather API request failed: ${error.message}`);
    }
  }

  async getWeatherByCity(cityName, countryCode = '') {
    try {
      const query = countryCode ? `${cityName},${countryCode}` : cityName;
      
      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          q: query,
          appid: this.apiKey,
          units: 'metric',
        },
        timeout: 10000,
      });

      return this.transformWeatherData(response.data);
    } catch (error) {
      console.error('OpenWeatherMap API error:', error.message);
      throw new Error(`Weather API request failed: ${error.message}`);
    }
  }

  transformWeatherData(data) {
    const now = new Date();
    
    return {
      locationName: data.name,
      locationRegion: data.sys.country,
      locationCountry: data.sys.country,
      locationLat: data.coord.lat,
      locationLng: data.coord.lon,
      timezoneId: data.timezone ? `UTC${data.timezone >= 0 ? '+' : ''}${data.timezone / 3600}` : 'UTC+0',
      localtime: new Date(now.getTime() + (data.timezone * 1000)).toISOString(),
      lastUpdated: new Date(data.dt * 1000).toISOString(),
      tempC: data.main.temp,
      feelslikeC: data.main.feels_like,
      conditionText: data.weather[0].description,
      windKph: data.wind.speed * 3.6,
      gustKph: data.wind.gust ? data.wind.gust * 3.6 : 0,
      windDegree: data.wind.deg || 0,
      pressureMb: data.main.pressure,
      precipMm: data.rain ? data.rain['1h'] || 0 : 0,
      humidity: data.main.humidity,
      cloud: data.clouds.all,
      uv: 0,
      dataSource: 'openweathermap',
      collectedAt: now,
    };
  }

  transformMarineWeatherData(data) {
    const now = new Date();
    
    return {
      locationName: data.name,
      locationRegion: data.sys.country,
      locationCountry: data.sys.country,
      locationLat: data.coord.lat,
      locationLng: data.coord.lon,
      timezoneId: data.timezone ? `UTC${data.timezone >= 0 ? '+' : ''}${data.timezone / 3600}` : 'UTC+0',
      localtime: new Date(now.getTime() + (data.timezone * 1000)).toISOString(),
      lastUpdated: new Date(data.dt * 1000).toISOString(),
      tempC: data.main.temp,
      feelslikeC: data.main.feels_like,
      conditionText: data.weather[0].description,
      windKph: data.wind.speed * 3.6,
      gustKph: data.wind.gust ? data.wind.gust * 3.6 : 0,
      windDegree: data.wind.deg || 0,
      pressureMb: data.main.pressure,
      precipMm: data.rain ? data.rain['1h'] || 0 : 0,
      humidity: data.main.humidity,
      cloud: data.clouds.all,
      uv: 0,
      dataSource: 'openweathermap-marine',
      collectedAt: now,
    };
  }

  async getMultipleCitiesWeather(cities) {
    const promises = cities.map(city => 
      this.getWeatherByCity(city.name, city.country)
        .catch(error => {
          console.error(`Failed to get weather for ${city.name}:`, error.message);
          return null;
        })
    );

    const results = await Promise.all(promises);
    return results.filter(result => result !== null);
  }
}

module.exports = WeatherService;
