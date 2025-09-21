# News Integration - Marine Route News

This document describes the newsdata.io API integration for collecting marine route news with aggressive filtering.

## Overview

The news integration automatically collects and filters news articles related to marine routes, shipping, and maritime disruptions. It uses aggressive keyword filtering to ensure only relevant news is stored.

## Features

- **Aggressive Filtering**: Uses specific marine route keywords combined with disruption terms
- **Automatic Collection**: Runs every 2 hours to collect latest news
- **Relevance Scoring**: Articles are scored based on keyword matches (0-1 scale)
- **Duplicate Prevention**: Prevents storing duplicate articles by URL
- **Auto Cleanup**: Removes articles older than 30 days

## Environment Variables

Add to your `.env` file:

```env
NEWSDATA_API_KEY=your_newsdata_io_api_key_here
```

## API Endpoints

### Get News Articles
```
GET /api/news
```

Query Parameters:
- `limit` (optional): Number of articles to return (default: 50)
- `category` (optional): Filter by category (default: marine_route)
- `keywords` (optional): Comma-separated keywords to filter by
- `minRelevance` (optional): Minimum relevance score (0-1)
- `search` (optional): Search term in title, description, or content

Examples:
- `GET /api/news?limit=20` - Get latest 20 articles
- `GET /api/news?minRelevance=0.8` - Get high-relevance articles only
- `GET /api/news?keywords=maersk,msc` - Get articles mentioning Maersk or MSC
- `GET /api/news?search=suez` - Search for articles containing "suez"

### Get News Statistics
```
GET /api/news/stats
```

Returns:
- Total articles count
- Marine route articles count
- High relevance articles count
- Date range of articles

### Get News System Status
```
GET /api/news/status
```

Returns:
- Queue status (waiting, active, completed, failed jobs)
- Worker status
- Cron job status

### Manual Triggers

#### Trigger News Collection
```
POST /api/news/trigger
```

Manually triggers collection of marine route news from the last 24 hours.

#### Search News
```
POST /api/news/search
```

Body:
```json
{
  "query": "your search term",
  "options": {
    "size": 20,
    "fromDate": "2024-01-01",
    "toDate": "2024-01-31"
  }
}
```

## Filtering Keywords

### Marine Route Keywords (Must Match At Least One)
- Suez Canal
- Panama Canal
- Strait of Malacca
- Strait of Hormuz
- Bab el-Mandeb
- Cape of Good Hope
- Houthi
- Maersk
- MSC
- Hapag-Lloyd
- CMA CGM
- container ship
- tanker ship
- port congestion
- bunker fuel
- freight rates

### Disruption Keywords (Must Match At Least One)
- attack
- delay
- disruption
- crisis
- drought
- strike
- sanction
- blockade
- seizure
- piracy

### Exclusion Keywords (Automatically Filtered Out)
- amazon, fire, firestick, tv, xbox, playstation, nintendo
- netflix, youtube, video game
- home delivery, food delivery, doordash, ubereats
- usps, ups, fedex, dhl, package

## Data Model

Each news article includes:
- `title`: Article title
- `description`: Article description
- `content`: Full article content
- `url`: Original article URL
- `imageUrl`: Article image URL
- `publishedAt`: Publication date
- `sourceName`: News source name
- `sourceUrl`: News source URL
- `language`: Article language
- `keywords`: Array of matched keywords
- `relevanceScore`: Relevance score (0-1)
- `category`: Article category (marine_route)
- `dataSource`: Data source (newsdata.io)
- `collectedAt`: When the article was collected
- `createdAt`: When the article was stored

## Scheduling

- **News Collection**: Every 2 hours
- **Cleanup**: Daily at 2 AM UTC (removes articles older than 30 days)

## Error Handling

- Failed jobs are retried up to 3 times with exponential backoff
- Failed jobs are moved to a dead letter queue after max retries
- Duplicate articles are automatically skipped
- API rate limits are handled gracefully

## Monitoring

Check the health endpoint for overall system status:
```
GET /health
```

This includes:
- Database connectivity
- Weather queue status
- News queue status
- Worker status
- Environment information
