# Marine Weather Integration System

This document describes the OpenWeatherMap API integration with a robust queue-based system for collecting and storing marine weather data along the India-Singapore shipping route.

## Architecture Overview

```
Weather Cron (Every 10 minutes)
├── Creates job: {type: "weather", regions: ["global"]}
├── Adds to high-priority queue
└── Exits immediately

Redis Queues:
├── high_priority_queue (weather)
└── dead_letter_queue (failed jobs)

Worker Pool (3-5 workers running simultaneously):
├── Weather Worker: Processes only weather jobs
└── Handles retry logic and error management
```

## Components

### 1. Weather Cron (`lib/weatherCron.js`)
- Runs every 10 minutes
- Creates marine weather collection jobs
- Adds jobs to high-priority queue
- No API calling or data processing

### 2. Weather Queue (`lib/weatherQueue.js`)
- High-priority Bull queue for weather jobs
- Retry logic with exponential backoff
- Dead letter queue for failed jobs
- Queue statistics and monitoring

### 3. Weather Service (`services/weatherService.js`)
- OpenWeatherMap API integration
- Marine weather data transformation to match Prisma schema
- Error handling and timeout management
- Support for coastal cities along shipping routes

### 4. Weather Data Service (`services/weatherDataService.js`)
- Database operations for weather data
- Batch saving for efficiency
- Query methods for different use cases
- Data cleanup utilities

### 5. Weather Worker (`workers/weatherWorker.js`)
- Processes marine weather jobs from queue
- Collects weather data for coastal cities along India-Singapore route
- Handles API rate limiting
- Health check functionality

### 6. Worker Pool (`lib/workerPool.js`)
- Manages multiple workers (3-5 by default)
- Job distribution and load balancing
- Worker health monitoring
- Graceful shutdown handling

## API Endpoints

### Weather Data
- `GET /api/weather` - Get weather data
  - Query params: `limit`, `country`, `lat`, `lng`
- `GET /api/weather/status` - Get system status

### Health Check
- `GET /health` - Overall system health including weather system

## Environment Variables

```env
# OpenWeatherMap API
OPENWEATHER_API_KEY=your_api_key_here

# Worker Configuration
WORKER_COUNT=3

# Redis (existing)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
# Add to your .env file
OPENWEATHER_API_KEY=your_openweathermap_api_key_here
WORKER_COUNT=3
```

3. Start Redis:
```bash
npm run redis:up
```

4. Start the application:
```bash
npm start
```

## Data Flow

1. **Cron Trigger**: Every 10 minutes, weather cron creates a job
2. **Job Creation**: Job added to high-priority queue with region data
3. **Worker Pickup**: Available worker picks up job from queue
4. **Data Collection**: Worker calls OpenWeatherMap API for major cities
5. **Data Processing**: Weather data transformed to match database schema
6. **Database Storage**: Processed data saved to PostgreSQL
7. **Job Completion**: Job marked as completed or failed

## Error Handling

- **API Failures**: Jobs retry with exponential backoff (3 attempts)
- **Database Errors**: Logged and job marked as failed
- **Worker Failures**: Jobs moved to dead letter queue after max attempts
- **Rate Limiting**: Built-in delays between API calls

## Monitoring

- Queue statistics via `/api/weather/status`
- Worker health checks
- Job completion/failure logging
- Dead letter queue for failed jobs

## Major Cities Covered

The system collects marine weather data for 15 coastal cities along the India-Singapore shipping route:

**India (3 cities):**
- Mumbai (major port)
- Chennai (major port) 
- Kochi (major port)

**Sri Lanka (2 cities):**
- Colombo (major port)
- Galle (port city)

**Maldives (2 cities):**
- Male (capital/port)
- Addu City (southern port)

**Indonesia (4 cities):**
- Jakarta (major port)
- Medan (Sumatra port)
- Surabaya (Java port)
- Banda Aceh (northern Sumatra)

**Malaysia (3 cities):**
- Kuala Lumpur (capital)
- Penang (major port)
- Johor Bahru (near Singapore)

**Singapore (1 city):**
- Singapore (destination port)

## Performance Considerations

- **Rate Limiting**: 1-second delay between API calls
- **Batch Processing**: Multiple weather records saved in single transaction
- **Queue Priority**: Weather jobs have high priority
- **Worker Pool**: 3-5 workers running simultaneously
- **Data Cleanup**: Old data can be cleaned up automatically

## Production Notes

- Ensure Redis is running and accessible
- Monitor queue depth and worker health
- Set up proper logging and alerting
- Consider data retention policies
- Monitor API rate limits and costs
