const NewsService = require('../services/newsService');
const NewsDataService = require('../services/newsDataService');

class NewsWorker {
  constructor() {
    this.newsService = new NewsService();
    this.newsDataService = new NewsDataService();
    this.isProcessing = false;
  }

  async processMarineRouteNews(job) {
    try {
      console.log(`Processing marine route news job ${job.id}`);
      this.isProcessing = true;

      const { options = {} } = job.data;
      const newsData = await this.newsService.getMarineRouteNews(options);
      
      if (newsData.results && newsData.results.length > 0) {
        const savedNews = await this.newsDataService.saveMultipleNewsData(newsData.results);
        
        console.log(`Marine route news job ${job.id} completed: ${savedNews.length} articles saved`);
        
        return {
          success: true,
          articlesProcessed: newsData.results.length,
          articlesSaved: savedNews.length,
          totalResults: newsData.totalResults,
          nextPage: newsData.nextPage
        };
      } else {
        console.log(`Marine route news job ${job.id} completed: No new articles found`);
        return {
          success: true,
          articlesProcessed: 0,
          articlesSaved: 0,
          message: 'No new articles found'
        };
      }
    } catch (error) {
      console.error(`Marine route news job ${job.id} failed:`, error.message);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  async processSearchNews(job) {
    try {
      console.log(`Processing search news job ${job.id}`);
      this.isProcessing = true;

      const { query, options = {} } = job.data;
      const newsData = await this.newsService.searchMarineNews(query, options);
      
      if (newsData.results && newsData.results.length > 0) {
        const savedNews = await this.newsDataService.saveMultipleNewsData(newsData.results);
        
        console.log(`Search news job ${job.id} completed: ${savedNews.length} articles saved`);
        
        return {
          success: true,
          query: query,
          articlesProcessed: newsData.results.length,
          articlesSaved: savedNews.length,
          totalResults: newsData.totalResults,
          nextPage: newsData.nextPage
        };
      } else {
        console.log(`Search news job ${job.id} completed: No articles found for query "${query}"`);
        return {
          success: true,
          query: query,
          articlesProcessed: 0,
          articlesSaved: 0,
          message: 'No articles found for search query'
        };
      }
    } catch (error) {
      console.error(`Search news job ${job.id} failed:`, error.message);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  async processNewsJob(job) {
    const { type } = job.data;
    
    switch (type) {
      case 'marine_route':
        return await this.processMarineRouteNews(job);
      case 'search':
        return await this.processSearchNews(job);
      default:
        throw new Error(`Unknown news job type: ${type}`);
    }
  }

  async getStatus() {
    return {
      isProcessing: this.isProcessing,
      workerType: 'news',
      timestamp: new Date().toISOString()
    };
  }

  async cleanup() {
    console.log('News worker cleanup completed');
  }
}

module.exports = NewsWorker;
