const express = require('express');
require('dotenv').config();

const prismaService = require('./lib/prisma');
const { supabase } = require('./lib/supabase');
const weatherCronService = require('./lib/weatherCron');
const newsCronService = require('./lib/newsCron');
const qrCronService = require('./lib/qrCron');
const workerPool = require('./lib/workerPool');
const { getQueueStats } = require('./lib/weatherQueue');
const { getQueueStats: getNewsQueueStats } = require('./lib/newsQueue');
const { getQueueStats: getQRQueueStats } = require('./lib/qrQueue');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await prismaService.healthCheck();
    const weatherQueueStats = await getQueueStats();
    const newsQueueStats = await getNewsQueueStats();
    const qrQueueStats = await getQRQueueStats();
    const workerStatus = await workerPool.getStatus();
    
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: dbHealth,
      weatherQueue: weatherQueueStats,
      newsQueue: newsQueueStats,
      qrQueue: qrQueueStats,
      workers: workerStatus,
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
      error: error.message
    });
  }
});

// Basic API routes
app.get('/', (req, res) => {
  res.json({
    message: 'OneTrade Backend API',
    version: '1.0.0',
    status: 'running'
  });
});


// Weather API routes
app.get('/api/weather', async (req, res) => {
  try {
    const { limit = 100, country, lat, lng } = req.query;
    const WeatherDataService = require('./services/weatherDataService');
    const weatherDataService = new WeatherDataService();
    
    let weatherData;
    if (lat && lng) {
      weatherData = await weatherDataService.getWeatherDataByLocation(
        parseFloat(lat), 
        parseFloat(lng), 
        parseInt(limit)
      );
    } else if (country) {
      weatherData = await weatherDataService.getWeatherDataByCountry(
        country, 
        parseInt(limit)
      );
    } else {
      weatherData = await weatherDataService.getLatestWeatherData(parseInt(limit));
    }
    
    res.json(weatherData);
  } catch (error) {
    console.error('Error fetching weather data:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

app.get('/api/weather/status', async (req, res) => {
  try {
    const queueStats = await getQueueStats();
    const workerStatus = await workerPool.getStatus();
    const cronStatus = weatherCronService.getStatus();
    
    res.json({
      queue: queueStats,
      workers: workerStatus,
      cron: cronStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching weather status:', error);
    res.status(500).json({ error: 'Failed to fetch weather status' });
  }
});

// Manual trigger for testing
app.post('/api/weather/trigger', async (req, res) => {
  try {
    const { addGlobalWeatherJob } = require('./lib/weatherQueue');
    
    console.log('Manual weather collection triggered');
    await addGlobalWeatherJob();
    
    res.json({
      success: true,
      message: 'Weather collection job triggered manually',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering weather collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to trigger weather collection',
      message: error.message
    });
  }
});

// News API routes
app.get('/api/news', async (req, res) => {
  try {
    const { limit = 50, category, keywords, minRelevance, search } = req.query;
    const NewsDataService = require('./services/newsDataService');
    const newsDataService = new NewsDataService();
    
    let newsData;
    if (search) {
      newsData = await newsDataService.searchNewsData(search, parseInt(limit));
    } else if (keywords) {
      const keywordArray = keywords.split(',').map(k => k.trim());
      newsData = await newsDataService.getNewsDataByKeywords(keywordArray, parseInt(limit));
    } else if (minRelevance) {
      newsData = await newsDataService.getHighRelevanceNews(parseFloat(minRelevance), parseInt(limit));
    } else if (category) {
      newsData = await newsDataService.getNewsDataByCategory(category, parseInt(limit));
    } else {
      newsData = await newsDataService.getLatestNewsData(parseInt(limit));
    }
    
    res.json(newsData);
  } catch (error) {
    console.error('Error fetching news data:', error);
    res.status(500).json({ error: 'Failed to fetch news data' });
  }
});

app.get('/api/news/stats', async (req, res) => {
  try {
    const NewsDataService = require('./services/newsDataService');
    const newsDataService = new NewsDataService();
    const stats = await newsDataService.getNewsStats();
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching news stats:', error);
    res.status(500).json({ error: 'Failed to fetch news stats' });
  }
});

app.get('/api/news/status', async (req, res) => {
  try {
    const newsQueueStats = await getNewsQueueStats();
    const workerStatus = await workerPool.getStatus();
    const cronStatus = newsCronService.getStatus();
    
    res.json({
      queue: newsQueueStats,
      workers: workerStatus.newsWorkers,
      cron: cronStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching news status:', error);
    res.status(500).json({ error: 'Failed to fetch news status' });
  }
});

// Manual trigger for testing
app.post('/api/news/trigger', async (req, res) => {
  try {
    const { addMarineRouteNewsJob } = require('./lib/newsQueue');
    
    console.log('Manual news collection triggered');
    await addMarineRouteNewsJob({
      size: 50,
      fromDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });
    
    res.json({
      success: true,
      message: 'News collection job triggered manually',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering news collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to trigger news collection',
      message: error.message
    });
  }
});

// Search news with custom query
app.post('/api/news/search', async (req, res) => {
  try {
    const { query, options = {} } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }
    
    const { addSearchNewsJob } = require('./lib/newsQueue');
    
    console.log(`Manual news search triggered for query: ${query}`);
    await addSearchNewsJob(query, options);
    
    res.json({
      success: true,
      message: `News search job triggered for query: ${query}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering news search:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to trigger news search',
      message: error.message
    });
  }
});

// Test basic newsdata.io API connection
app.get('/api/news/test', async (req, res) => {
  try {
    const NewsService = require('./services/newsService');
    const newsService = new NewsService();
    
    console.log('Testing basic newsdata.io API connection...');
    const result = await newsService.testBasicRequest();
    
    res.json({
      success: true,
      message: 'Basic API test successful',
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Basic API test failed:', error);
    res.status(500).json({ 
      success: false,
      error: 'Basic API test failed',
      message: error.message,
      details: error.response?.data
    });
  }
});

// Test NewsAPI.org with strict marine route query and save to database
app.get('/api/news/test-newsapi', async (req, res) => {
  try {
    const NewsApiTestService = require('./services/newsApiTestService');
    const NewsDataService = require('./services/newsDataService');
    
    const newsApiTest = new NewsApiTestService();
    const newsDataService = new NewsDataService();
    
    console.log('Testing NewsAPI.org with strict marine route query...');
    const result = await newsApiTest.testMarineRouteQuery();
    
    let savedCount = 0;
    let savedArticles = [];
    
    // If the API call was successful and we have articles, save them to database
    if (result.success && result.articles && result.articles.length > 0) {
      console.log(`Transforming and saving ${result.articles.length} articles to database...`);
      
      // Transform articles to database format
      const transformedArticles = result.articles.map(article => 
        newsApiTest.transformArticleToDbFormat(article)
      );
      
      // Save articles to database
      const savedResults = await newsDataService.saveMultipleNewsData(transformedArticles);
      savedCount = savedResults.length;
      savedArticles = savedResults;
      
      console.log(`Successfully saved ${savedCount} articles to database`);
    }
    
    res.json({
      ...result,
      database: {
        articlesSaved: savedCount,
        savedArticles: savedArticles.map(article => ({
          id: article.id,
          title: article.title,
          url: article.url,
          relevanceScore: article.relevanceScore,
          keywords: article.keywords
        }))
      }
    });
  } catch (error) {
    console.error('NewsAPI.org test failed:', error);
    res.status(500).json({ 
      success: false,
      error: 'NewsAPI.org test failed',
      message: error.message
    });
  }
});

// QR API routes
app.get('/api/qr', async (req, res) => {
  try {
    const { limit = 50, country, product, status, search } = req.query;
    const QRDataService = require('./services/qrDataService');
    const qrDataService = new QRDataService();
    
    let qrData;
    if (search) {
      qrData = await qrDataService.searchQRData(search, parseInt(limit));
    } else if (country) {
      qrData = await qrDataService.getQRDataByCountry(country, parseInt(limit));
    } else if (product) {
      qrData = await qrDataService.getQRDataByProduct(product, parseInt(limit));
    } else if (status === 'active') {
      qrData = await qrDataService.getActiveRestrictions(parseInt(limit));
    } else if (status === 'expired') {
      qrData = await qrDataService.getExpiredRestrictions(parseInt(limit));
    } else {
      qrData = await qrDataService.getLatestQRData(parseInt(limit));
    }
    
    res.json(qrData);
  } catch (error) {
    console.error('Error fetching QR data:', error);
    res.status(500).json({ error: 'Failed to fetch QR data' });
  }
});

app.get('/api/qr/stats', async (req, res) => {
  try {
    const QRDataService = require('./services/qrDataService');
    const qrDataService = new QRDataService();
    const stats = await qrDataService.getQRStats();
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching QR stats:', error);
    res.status(500).json({ error: 'Failed to fetch QR stats' });
  }
});

app.get('/api/qr/status', async (req, res) => {
  try {
    const qrQueueStats = await getQRQueueStats();
    const workerStatus = await workerPool.getStatus();
    const cronStatus = qrCronService.getStatus();
    
    res.json({
      queue: qrQueueStats,
      workers: workerStatus.qrWorkers,
      cron: cronStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching QR status:', error);
    res.status(500).json({ error: 'Failed to fetch QR status' });
  }
});

// Manual trigger for testing
app.post('/api/qr/trigger', async (req, res) => {
  try {
    const { addQRCollectionJob } = require('./lib/qrQueue');
    
    console.log('Manual QR collection triggered');
    await addQRCollectionJob({
      limit: 50,
    });
    
    res.json({
      success: true,
      message: 'QR collection job triggered manually',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering QR collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to trigger QR collection',
      message: error.message
    });
  }
});

// Test basic QR API connection
app.get('/api/qr/test', async (req, res) => {
  try {
    const QRService = require('./services/qrService');
    const qrService = new QRService();
    
    console.log('Testing basic WTO QR API connection...');
    const result = await qrService.testBasicRequest();
    
    res.json({
      success: true,
      message: 'Basic QR API test successful',
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Basic QR API test failed:', error);
    res.status(500).json({ 
      success: false,
      error: 'Basic QR API test failed',
      message: error.message,
      details: error.response?.data
    });
  }
});

// Manual trigger for immediate QR collection (bypasses queue)
app.post('/api/qr/collect', async (req, res) => {
  try {
    const QRService = require('./services/qrService');
    const QRDataService = require('./services/qrDataService');
    
    const qrService = new QRService();
    const qrDataService = new QRDataService();
    
    console.log('Manual immediate QR collection triggered');
    
    // Collect QR data directly with India-Singapore focus
    const qrData = await qrService.getQuantitativeRestrictions({
      limit: 50,
      country: 'IN', // Focus on India
      status: 'active'
    });
    
    let savedCount = 0;
    if (qrData.results && qrData.results.length > 0) {
      const savedQR = await qrDataService.saveMultipleQRData(qrData.results);
      savedCount = savedQR.length;
    }
    
    res.json({
      success: true,
      message: 'Immediate QR collection completed',
      recordsFound: qrData.results ? qrData.results.length : 0,
      recordsSaved: savedCount,
      totalResults: qrData.totalResults || 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in immediate QR collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to collect QR data immediately',
      message: error.message
    });
  }
});


// Clear all QR data
app.post('/api/qr/clear-all', async (req, res) => {
  try {
    const QRDataService = require('./services/qrDataService');
    const qrDataService = new QRDataService();
    
    console.log('Clearing all QR data...');
    const deletedCount = await qrDataService.clearAllQRData();
    
    res.json({
      success: true,
      message: 'All QR data cleared successfully',
      deletedCount: deletedCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error clearing all QR data:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to clear all QR data',
      message: error.message
    });
  }
});

// WITS API routes
app.get('/api/wits', async (req, res) => {
  try {
    const { limit = 50, reporter, partner, product, year, indicator, flowType, search } = req.query;
    const WITSDataService = require('./services/witsDataService');
    const witsDataService = new WITSDataService();
    
    let witsData;
    if (search) {
      witsData = await witsDataService.searchWITSData(search, parseInt(limit));
    } else if (reporter && partner) {
      witsData = await witsDataService.getWITSTradeSummary(reporter, partner, parseInt(year) || new Date().getFullYear() - 1);
    } else if (reporter) {
      witsData = await witsDataService.getWITSDataByReporter(reporter, parseInt(limit));
    } else if (partner) {
      witsData = await witsDataService.getWITSDataByPartner(partner, parseInt(limit));
    } else if (product) {
      witsData = await witsDataService.getWITSDataByProduct(product, parseInt(limit));
    } else if (year) {
      witsData = await witsDataService.getWITSDataByYear(parseInt(year), parseInt(limit));
    } else if (indicator) {
      witsData = await witsDataService.getWITSDataByIndicator(indicator, parseInt(limit));
    } else if (flowType) {
      witsData = await witsDataService.getWITSDataByFlowType(flowType, parseInt(limit));
    } else {
      witsData = await witsDataService.getLatestWITSData(parseInt(limit));
    }
    
    res.json(witsData);
  } catch (error) {
    console.error('Error fetching WITS data:', error);
    res.status(500).json({ error: 'Failed to fetch WITS data' });
  }
});

app.get('/api/wits/stats', async (req, res) => {
  try {
    const WITSDataService = require('./services/witsDataService');
    const witsDataService = new WITSDataService();
    const stats = await witsDataService.getWITSStats();
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching WITS stats:', error);
    res.status(500).json({ error: 'Failed to fetch WITS stats' });
  }
});

app.get('/api/wits/status', async (req, res) => {
  try {
    const workerStatus = await workerPool.getStatus();
    
    res.json({
      message: 'WITS service is running in manual mode only',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching WITS status:', error);
    res.status(500).json({ error: 'Failed to fetch WITS status' });
  }
});

// Manual trigger for testing
app.post('/api/wits/trigger', async (req, res) => {
  try {
    const WITSService = require('./services/witsService');
    const WITSDataService = require('./services/witsDataService');
    
    console.log('Manual WITS collection triggered');
    const witsService = new WITSService();
    const witsDataService = new WITSDataService();
    
    // Collect WITS data directly
    const requestParams = {
      reporter: 'India',
      partner: 'Singapore',
      product: 'Other cereals',
      year: new Date().getFullYear() - 1,
      datatype: 'reported'
    };
    
    const witsData = await witsService.getTradeData(requestParams);
    
    let savedCount = 0;
    if (witsData.results && witsData.results.length > 0) {
      const savedWITS = await witsDataService.saveMultipleWITSData(witsData.results);
      savedCount = savedWITS.count || savedWITS.length;
    }
    
    res.json({
      success: true,
      message: 'WITS collection completed manually',
      recordsFound: witsData.results ? witsData.results.length : 0,
      recordsSaved: savedCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering WITS collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to trigger WITS collection',
      message: error.message
    });
  }
});

// Test basic WITS API connection
app.get('/api/wits/test', async (req, res) => {
  try {
    const WITSService = require('./services/witsService');
    const witsService = new WITSService();
    
    console.log('Testing basic WITS API connection...');
    const result = await witsService.testBasicRequest();
    
    res.json({
      success: true,
      message: 'Basic WITS API test successful',
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Basic WITS API test failed:', error);
    res.status(500).json({ 
      success: false,
      error: 'Basic WITS API test failed',
      message: error.message,
      details: error.response?.data
    });
  }
});

// Manual trigger for immediate WITS collection (bypasses queue)
app.post('/api/wits/collect', async (req, res) => {
  try {
    console.log(' /api/wits/collect endpoint called');
    const WITSService = require('./services/witsService');
    const WITSDataService = require('./services/witsDataService');
    
    console.log(' Services required successfully');
    const witsService = new WITSService();
    const witsDataService = new WITSDataService();
    
    console.log('Manual immediate WITS collection triggered');
    
    // Collect WITS data directly using the new service
    const requestParams = {
      reporter: 'India',
      partner: 'Singapore',
      product: 'Petroleum',
      year: new Date().getFullYear() - 1,
      datatype: 'reported'
    };
    
    console.log(' Request parameters:', requestParams);
    console.log(' Calling witsService.getTradeData...');
    
    const witsData = await witsService.getTradeData(requestParams);
    
    console.log(' WITS data received:', witsData);
    
    let savedCount = 0;
    if (witsData.results && witsData.results.length > 0) {
      const savedWITS = await witsDataService.saveMultipleWITSData(witsData.results);
      savedCount = savedWITS.count || savedWITS.length;
    }
    
    res.json({
      success: true,
      message: 'Immediate WITS collection completed',
      recordsFound: witsData.results ? witsData.results.length : 0,
      recordsSaved: savedCount,
      totalResults: witsData.totalResults || 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in immediate WITS collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to collect WITS data immediately',
      message: error.message
    });
  }
});


// Manual trigger for immediate news collection (bypasses queue)
app.post('/api/news/collect', async (req, res) => {
  try {
    const NewsService = require('./services/newsService');
    const NewsDataService = require('./services/newsDataService');
    
    const newsService = new NewsService();
    const newsDataService = new NewsDataService();
    
    console.log('Manual immediate news collection triggered');
    
    // Collect news directly
    const newsData = await newsService.getMarineRouteNews({
      size: 10,
    });
    
    let savedCount = 0;
    if (newsData.results && newsData.results.length > 0) {
      const savedNews = await newsDataService.saveMultipleNewsData(newsData.results);
      savedCount = savedNews.length;
    }
    
    res.json({
      success: true,
      message: 'Immediate news collection completed',
      articlesFound: newsData.results ? newsData.results.length : 0,
      articlesSaved: savedCount,
      totalResults: newsData.totalResults || 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in immediate news collection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to collect news immediately',
      message: error.message
    });
  }
});

// Example user routes (you can modify these based on your schema)
app.get('/api/users', async (req, res) => {
  try {
    const users = await prismaService.getClient().user.findMany();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { email, name } = req.body;
    const user = await prismaService.getClient().user.create({
      data: { email, name }
    });
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n Shutting down gracefully...');
  weatherCronService.stop();
  newsCronService.stop();
  qrCronService.stop();
  await workerPool.stop();
  await prismaService.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n Shutting down gracefully...');
  weatherCronService.stop();
  newsCronService.stop();
  qrCronService.stop();
  await workerPool.stop();
  await prismaService.disconnect();
  process.exit(0);
});

// Start server
async function startServer() {
  try {
    // Connect to database
    await prismaService.connect();
    
    // Start weather, news, QR, and WITS systems
    weatherCronService.start();
    newsCronService.start();
    qrCronService.start();
    await workerPool.start();
    
    // Start Express server
    app.listen(PORT, () => {
      console.log(` Server running on port ${PORT}`);
      console.log(` Health check: http://localhost:${PORT}/health`);
      console.log(` Weather API: http://localhost:${PORT}/api/weather`);
      console.log(` Weather Status: http://localhost:${PORT}/api/weather/status`);
      console.log(` News API: http://localhost:${PORT}/api/news`);
      console.log(` News Status: http://localhost:${PORT}/api/news/status`);
      console.log(` QR API: http://localhost:${PORT}/api/qr`);
      console.log(` QR Status: http://localhost:${PORT}/api/qr/status`);
      console.log(` WITS API: http://localhost:${PORT}/api/wits`);
      console.log(` WITS Status: http://localhost:${PORT}/api/wits/status`);
    });
  } catch (error) {
    console.error(' Failed to start server:', error);
    process.exit(1);
  }
}

// Start the application
startServer();
