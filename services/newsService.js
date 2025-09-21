const axios = require('axios');

class NewsService {
  constructor() {
    this.apiKey = process.env.NEWSDATA_API_KEY;
    this.baseUrl = 'https://newsdata.io/api/1/latest'; 
    
    if (!this.apiKey) {
      throw new Error('NEWSDATA_API_KEY environment variable is required');
    }
  }

  // Simple query to get latest news - filtering will be done programmatically
  getMarineRouteQuery() {
    return 'shipping OR maritime OR logistics'; // 35 characters
  }

  async getMarineRouteNews(options = {}) {
    try {
      const {
        size = 10, // Default to 10 for free users, can be up to 50 for paid
        language = 'en'
      } = options;

      // Start with minimal parameters to test
      const queryParams = {
        apikey: this.apiKey,
        q: this.getMarineRouteQuery(),
        language: language,
        size: size,
      };

      console.log('NewsData API request params:', { ...queryParams, apikey: '***' });
      console.log('Full URL:', `${this.baseUrl}?${new URLSearchParams(queryParams).toString()}`);

      const response = await axios.get(this.baseUrl, {
        params: queryParams,
        timeout: 15000,
      });

      if (response.data.status !== 'success') {
        throw new Error(`NewsData API error: ${response.data.message || 'Unknown error'}`);
      }

      // Filter and transform the results
      const filteredNews = this.filterAndTransformNews(response.data.results || []);
      
      return {
        status: 'success',
        totalResults: response.data.totalResults || 0,
        nextPage: response.data.nextPage || null,
        results: filteredNews,
        collectedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('NewsData API error:', error.message);
      
      // Log the full error response for debugging
      if (error.response) {
        console.error('Error response status:', error.response.status);
        console.error('Error response data:', error.response.data);
      }
      
      // More specific error handling
      if (error.response?.status === 422) {
        const errorMsg = error.response.data?.message || 'Unknown validation error';
        throw new Error(`News API validation error: ${errorMsg}. Status: ${error.response.status}`);
      } else if (error.response?.status === 403) {
        throw new Error(`News API authentication error: Check your API key. Status: ${error.response.status}`);
      } else if (error.response?.status === 429) {
        throw new Error(`News API rate limit exceeded. Status: ${error.response.status}`);
      }
      
      throw new Error(`News API request failed: ${error.message}`);
    }
  }

  filterAndTransformNews(articles) {
    // Your strict marine route keywords
    const marineKeywords = [
      'suez canal', 'panama canal', 'strait of malacca', 'strait of hormuz',
      'bab el-mandeb', 'cape of good hope', 'houthi', 'maersk', 'msc',
      'hapag-lloyd', 'cma cgm', 'container ship', 'tanker ship',
      'port congestion', 'bunker fuel', 'freight rates'
    ];

    // Your strict disruption keywords
    const disruptionKeywords = [
      'attack', 'delay', 'disruption', 'crisis', 'drought', 'strike',
      'sanction', 'blockade', 'seizure', 'piracy'
    ];

    // Your strict exclusion keywords
    const excludeKeywords = [
      'amazon', 'fire', 'firestick', 'tv', 'xbox', 'playstation', 'nintendo',
      'netflix', 'youtube', 'video game', 'home delivery', 'food delivery',
      'doordash', 'ubereats', 'usps', 'ups', 'fedex', 'dhl', 'package',
      'amazon fire', 'amazon prime', 'amazon delivery', 'amazon package',
      'fire tv', 'fire stick', 'fire tablet', 'fire phone',
      'xbox game', 'playstation game', 'nintendo switch', 'nintendo game',
      'netflix show', 'netflix movie', 'youtube video', 'youtube channel',
      'video game console', 'gaming console', 'home delivery service',
      'food delivery app', 'package delivery', 'shipping package'
    ];

    return articles
      .map(article => this.transformNewsArticle(article, marineKeywords, disruptionKeywords, excludeKeywords))
      .filter(article => article !== null)
      .sort((a, b) => b.relevanceScore - a.relevanceScore); // Sort by relevance
  }

  transformNewsArticle(article, marineKeywords, disruptionKeywords, excludeKeywords) {
    const title = article.title || '';
    const description = article.description || '';
    const content = article.content || '';
    const fullText = `${title} ${description} ${content}`.toLowerCase();

    // Check for exclusion keywords first - more thorough checking
    const hasExclusionKeywords = excludeKeywords.some(keyword => {
      const lowerKeyword = keyword.toLowerCase();
      // Check for exact phrase matches and word boundaries
      const regex = new RegExp(`\\b${lowerKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      return regex.test(fullText);
    });

    if (hasExclusionKeywords) {
      console.log(`Excluding article due to exclusion keywords: ${title.substring(0, 50)}...`);
      return null; // Exclude this article
    }

    // Count marine keyword matches
    const marineMatches = marineKeywords.filter(keyword => 
      fullText.includes(keyword.toLowerCase())
    );

    // Count disruption keyword matches
    const disruptionMatches = disruptionKeywords.filter(keyword => 
      fullText.includes(keyword.toLowerCase())
    );

    // STRICT FILTERING: Must have BOTH marine keywords AND disruption keywords
    if (marineMatches.length === 0 || disruptionMatches.length === 0) {
      console.log(`Excluding article - Marine matches: ${marineMatches.length}, Disruption matches: ${disruptionMatches.length} - ${title.substring(0, 50)}...`);
      return null;
    }

    // Calculate relevance score (0-1) based on total matches
    const totalMatches = marineMatches.length + disruptionMatches.length;
    const relevanceScore = Math.min(totalMatches / 8, 1); // Cap at 1, normalize by 8

    return {
      title: article.title,
      description: article.description,
      content: article.content,
      url: article.link,
      imageUrl: article.image_url,
      publishedAt: new Date(article.pubDate),
      sourceName: article.source_id || 'Unknown',
      sourceUrl: article.source_url,
      language: article.language || 'en',
      keywords: [...marineMatches, ...disruptionMatches],
      relevanceScore: relevanceScore,
      category: 'marine_route',
      dataSource: 'newsdata.io',
      collectedAt: new Date(),
    };
  }

  async getLatestMarineNews(limit = 10) {
    // Ensure limit doesn't exceed API constraints
    const maxLimit = limit > 50 ? 50 : limit;
    return this.getMarineRouteNews({ size: maxLimit });
  }

  async searchMarineNews(query, options = {}) {
    try {
      const {
        size = 10,
        language = 'en'
      } = options;

      // Keep the query simple to avoid character limit issues
      const response = await axios.get(this.baseUrl, {
        params: {
          apikey: this.apiKey,
          q: query,
          language: language,
          size: size,
        },
        timeout: 15000,
      });

      if (response.data.status !== 'success') {
        throw new Error(`NewsData API error: ${response.data.message || 'Unknown error'}`);
      }

      const filteredNews = this.filterAndTransformNews(response.data.results || []);
      
      return {
        status: 'success',
        totalResults: response.data.totalResults || 0,
        nextPage: response.data.nextPage || null,
        results: filteredNews,
        collectedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('NewsData search error:', error.message);
      throw new Error(`News search failed: ${error.message}`);
    }
  }

  // Helper method to get news with different limits
  async getMarineNewsWithLimit(limit = 10) {
    return this.getMarineRouteNews({ 
      size: limit 
    });
  }

  // Test method with absolute minimal parameters
  async testBasicRequest() {
    try {
      console.log('Testing basic newsdata.io API request...');
      
      const response = await axios.get(this.baseUrl, {
        params: {
          apikey: this.apiKey,
          q: 'news', // Simplest possible query
        },
        timeout: 15000,
      });

      console.log('Basic request successful:', response.data);
      return response.data;
    } catch (error) {
      console.error('Basic request failed:', error.response?.data || error.message);
      throw error;
    }
  }

  // Helper method to navigate to next page using nextPage string
  async getNextPageNews(nextPageString) {
    try {
      const response = await axios.get(`${this.baseUrl}?apikey=${this.apiKey}&page=${nextPageString}`, {
        timeout: 15000,
      });

      if (response.data.status !== 'success') {
        throw new Error(`NewsData API error: ${response.data.message || 'Unknown error'}`);
      }

      const filteredNews = this.filterAndTransformNews(response.data.results || []);
      
      return {
        status: 'success',
        totalResults: response.data.totalResults || 0,
        nextPage: response.data.nextPage || null,
        results: filteredNews,
        collectedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('NewsData next page error:', error.message);
      throw new Error(`News next page request failed: ${error.message}`);
    }
  }
}

module.exports = NewsService;