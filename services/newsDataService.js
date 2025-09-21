const prismaService = require('../lib/prisma');

class NewsDataService {
  constructor() {
    this.prisma = prismaService.getClient();
  }

  async saveNewsData(newsData) {
    try {
      const savedNews = await this.prisma.newsData.create({
        data: newsData
      });
      
      console.log(`News article saved: ${savedNews.title.substring(0, 50)}...`);
      return savedNews;
    } catch (error) {
      if (error.code === 'P2002') {
        // Unique constraint violation (URL already exists)
        console.log(`News article already exists: ${newsData.url}`);
        return null;
      }
      console.error('Error saving news data:', error);
      throw error;
    }
  }

  async saveMultipleNewsData(newsArray) {
    try {
      const results = [];
      
      for (const newsItem of newsArray) {
        try {
          const saved = await this.saveNewsData(newsItem);
          if (saved) {
            results.push(saved);
          }
        } catch (error) {
          console.error(`Failed to save news item: ${newsItem.title}`, error.message);
        }
      }
      
      console.log(`Saved ${results.length} out of ${newsArray.length} news articles`);
      return results;
    } catch (error) {
      console.error('Error saving multiple news data:', error);
      throw error;
    }
  }

  async getLatestNewsData(limit = 50) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        orderBy: [
          { publishedAt: 'desc' },
          { relevanceScore: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error fetching latest news data:', error);
      throw error;
    }
  }

  async getNewsDataByCategory(category = 'marine_route', limit = 50) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        where: {
          category: category
        },
        orderBy: [
          { publishedAt: 'desc' },
          { relevanceScore: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error fetching news data by category:', error);
      throw error;
    }
  }

  async getNewsDataByKeywords(keywords, limit = 50) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        where: {
          keywords: {
            hasSome: keywords
          }
        },
        orderBy: [
          { publishedAt: 'desc' },
          { relevanceScore: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error fetching news data by keywords:', error);
      throw error;
    }
  }

  async getNewsDataByDateRange(startDate, endDate, limit = 100) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        where: {
          publishedAt: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        },
        orderBy: [
          { publishedAt: 'desc' },
          { relevanceScore: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error fetching news data by date range:', error);
      throw error;
    }
  }

  async getHighRelevanceNews(minRelevanceScore = 0.7, limit = 20) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        where: {
          relevanceScore: {
            gte: minRelevanceScore
          }
        },
        orderBy: [
          { relevanceScore: 'desc' },
          { publishedAt: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error fetching high relevance news:', error);
      throw error;
    }
  }

  async searchNewsData(searchTerm, limit = 50) {
    try {
      const newsData = await this.prisma.newsData.findMany({
        where: {
          OR: [
            { title: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
            { content: { contains: searchTerm, mode: 'insensitive' } }
          ]
        },
        orderBy: [
          { publishedAt: 'desc' },
          { relevanceScore: 'desc' }
        ],
        take: limit,
      });
      
      return newsData;
    } catch (error) {
      console.error('Error searching news data:', error);
      throw error;
    }
  }

  async getNewsStats() {
    try {
      const totalCount = await this.prisma.newsData.count();
      const marineRouteCount = await this.prisma.newsData.count({
        where: { category: 'marine_route' }
      });
      const highRelevanceCount = await this.prisma.newsData.count({
        where: { relevanceScore: { gte: 0.7 } }
      });
      
      const latestNews = await this.prisma.newsData.findFirst({
        orderBy: { publishedAt: 'desc' }
      });
      
      const oldestNews = await this.prisma.newsData.findFirst({
        orderBy: { publishedAt: 'asc' }
      });
      
      return {
        totalArticles: totalCount,
        marineRouteArticles: marineRouteCount,
        highRelevanceArticles: highRelevanceCount,
        latestArticleDate: latestNews?.publishedAt,
        oldestArticleDate: oldestNews?.publishedAt,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching news stats:', error);
      throw error;
    }
  }

  async deleteOldNews(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await this.prisma.newsData.deleteMany({
        where: {
          publishedAt: {
            lt: cutoffDate
          }
        }
      });
      
      console.log(`Deleted ${result.count} old news articles`);
      return result.count;
    } catch (error) {
      console.error('Error deleting old news:', error);
      throw error;
    }
  }
}

module.exports = NewsDataService;
