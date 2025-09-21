const axios = require('axios');

class NewsApiTestService {
  constructor() {
    this.apiKey = process.env.NEWSAPI_API_KEY;
    this.baseUrl = 'https://newsapi.org/v2/everything';
    
    if (!this.apiKey) {
      throw new Error('NEWSAPI_API_KEY environment variable is required');
    }
  }

  // South Asian region focus: India, Sri Lanka, Singapore + War content
  getRegionCountries() {
    return ['India', 'Sri Lanka', 'Singapore'];
  }

  // Transform NewsAPI.org article to database format - South Asia + War focus
  transformArticleToDbFormat(article) {
    const titleLower = article.title?.toLowerCase() || '';
    const descriptionLower = article.description?.toLowerCase() || '';
    const contentLower = article.content?.toLowerCase() || '';
    const combinedText = `${titleLower} ${descriptionLower} ${contentLower}`;

    // Region countries
    const regionCountries = this.getRegionCountries().map(c => c.toLowerCase());
    
    // War keywords
    const warKeywords = [
      'war', 'conflict', 'attack', 'bombing', 'military', 'army', 'navy', 'air force',
      'terrorism', 'terrorist', 'bomb', 'explosion', 'violence', 'fighting', 'battle',
      'invasion', 'defense', 'security', 'threat', 'crisis', 'emergency', 'alert',
      'combat', 'weapons', 'missile', 'strike', 'raid', 'operation', 'campaign',
      'hostilities', 'aggression', 'military exercise', 'drill'
    ];
    
    // Maritime keywords
    const maritimeKeywords = [
      'shipping', 'port', 'harbor', 'vessel', 'ship', 'maritime', 'naval',
      'ocean', 'sea', 'coast', 'coastal', 'fleet', 'cargo', 'container',
      'trade', 'commerce', 'logistics', 'supply chain'
    ];

    // Count matches for each category
    const countryMatches = regionCountries.filter(keyword => 
      combinedText.includes(keyword)
    ).length;
    
    const warMatches = warKeywords.filter(keyword => 
      combinedText.includes(keyword)
    ).length;
    
    const maritimeMatches = maritimeKeywords.filter(keyword => 
      combinedText.includes(keyword)
    ).length;

    // Calculate relevance score
    let relevanceScore = 0;
    
    // Must have at least one country from our region
    if (countryMatches > 0) {
      relevanceScore += 0.3; // Base score for regional relevance
      
      // Add points for war content (higher weight)
      relevanceScore += Math.min(warMatches * 0.15, 0.5); // Up to 0.5 for war content
      
      // Add points for maritime content
      relevanceScore += Math.min(maritimeMatches * 0.1, 0.2); // Up to 0.2 for maritime
    }
    
    // Cap at 1.0
    relevanceScore = Math.min(relevanceScore, 1.0);

    // Extract matched keywords
    const matchedKeywords = [
      ...regionCountries.filter(keyword => combinedText.includes(keyword)),
      ...warKeywords.filter(keyword => combinedText.includes(keyword)),
      ...maritimeKeywords.filter(keyword => combinedText.includes(keyword))
    ];

    return {
      title: article.title || 'No title',
      description: article.description || null,
      content: article.content || null,
      url: article.url || '',
      imageUrl: article.urlToImage || null,
      publishedAt: new Date(article.publishedAt || new Date()),
      sourceName: article.source?.name || 'Unknown',
      sourceUrl: article.source?.url || null,
      language: 'en',
      keywords: matchedKeywords,
      relevanceScore: relevanceScore,
      category: 'south_asia_war_maritime',
      dataSource: 'newsapi.org',
      collectedAt: new Date()
    };
  }

  // Fetch articles for South Asia region + War content
  async fetchArticlesWithKeywords() {
    const allArticles = [];
    const seenUrls = new Set();
    
    // Base region countries - ALWAYS present
    const baseRegion = '("India" OR "Sri Lanka" OR "Singapore")';
    
    // Different combinations with the 3 countries ALWAYS included
    const queries = [
      // War content
      `${baseRegion} AND (war OR conflict OR attack OR military OR terrorism)`,
      
      // Military exercises
      `${baseRegion} AND (navy OR naval OR military exercise OR defense OR army OR air force)`,
      
      // Security threats
      `${baseRegion} AND (security OR threat OR crisis OR emergency OR alert)`,
      
      // Maritime + War
      `${baseRegion} AND (shipping OR port OR maritime OR naval) AND (war OR conflict OR attack)`,
      
      // Terrorism
      `${baseRegion} AND (terrorism OR terrorist OR bomb OR explosion OR violence)`,
      
      // Military operations
      `${baseRegion} AND (operation OR campaign OR strike OR raid OR combat)`,
      
      // Defense/weapons
      `${baseRegion} AND (weapons OR missile OR defense OR military equipment)`,
      
      // Trade disruptions due to conflict
      `${baseRegion} AND (trade OR commerce OR logistics) AND (disruption OR crisis OR war)`,
      
      // Naval conflicts
      `${baseRegion} AND (navy OR naval OR ship OR vessel) AND (conflict OR attack OR war)`,
      
      // Border/territorial issues
      `${baseRegion} AND (border OR territory OR territorial) AND (dispute OR conflict OR tension)`
    ];
    
    console.log(`Fetching articles with ${queries.length} South Asia + War queries...`);
    
    for (let i = 0; i < queries.length; i++) {
      const query = queries[i];
      
      try {
        console.log(`\n--- Query ${i + 1}: ${query} ---`);
        
        const response = await axios.get(this.baseUrl, {
          params: {
            apiKey: this.apiKey,
            q: query,
            language: 'en',
            sortBy: 'publishedAt',
            pageSize: 5,
            from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 7 days
          },
          timeout: 10000,
        });
        
        if (response.data.articles && response.data.articles.length > 0) {
          console.log(`Found ${response.data.articles.length} articles`);
          
          // Add unique articles only
          response.data.articles.forEach(article => {
            if (article.url && !seenUrls.has(article.url)) {
              seenUrls.add(article.url);
              allArticles.push(article);
            }
          });
        } else {
          console.log('No articles found');
        }
        
        // Small delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Error with query ${i + 1}:`, error.message);
        // Continue with next query
      }
    }
    
    console.log(`\nTotal unique articles collected: ${allArticles.length}`);
    return allArticles;
  }

  async testMarineRouteQuery() {
    try {
      console.log('Testing NewsAPI.org with South Asia + War content...');
      
      // Use simple South Asia + War approach
      const articles = await this.fetchArticlesWithKeywords();
      
      if (articles.length > 0) {
        console.log('\n--- Sample Articles ---');
        articles.slice(0, 3).forEach((article, index) => {
          console.log(`\n${index + 1}. ${article.title}`);
          console.log(`   Source: ${article.source.name}`);
          console.log(`   Published: ${article.publishedAt}`);
          console.log(`   URL: ${article.url}`);
        });
      }

      return {
        success: true,
        totalResults: articles.length,
        articlesFound: articles.length,
        articles: articles,
        query: 'South Asia + War content',
        region: 'India, Sri Lanka, Singapore',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('NewsAPI.org test failed:', error.message);
      
      if (error.response) {
        console.error('Error status:', error.response.status);
        console.error('Error data:', error.response.data);
      }

      return {
        success: false,
        error: error.message,
        details: error.response?.data,
        query: 'South Asia + War content',
        timestamp: new Date().toISOString()
      };
    }
  }

}

module.exports = NewsApiTestService;
