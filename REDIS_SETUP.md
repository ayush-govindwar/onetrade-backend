# Redis + Bull + Node-Cron Setup

This project includes Redis, Bull queue system, and node-cron for background job processing and scheduled tasks.

## Prerequisites

- Docker and Docker Compose installed
- Node.js and npm installed

## Environment Variables

Add these environment variables to your `.env` file:

```env
# Redis Configuration
REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_PASSWORD=""
REDIS_DB="0"
```

## Setup Instructions

### 1. Start Redis with Docker

```bash
# Start Redis container
docker-compose up -d redis

# Check if Redis is running
docker-compose ps
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## Available Services

### Redis
- Redis server running in Docker container
- Persistent data storage
- Health checks and restart policies

### Bull Queue
- Simple task queue for background job processing
- Redis-backed queue system
- Job retry logic with exponential backoff
- Automatic job cleanup

### Node-Cron
- Scheduled task management
- Timezone support
- Task lifecycle management (start/stop/remove)

## Usage Examples

### Using Bull Queue

```javascript
const { taskQueue } = require('./lib/queue');

// Add a job to the queue
const job = await taskQueue.add('process-data', {
  data: { userId: 123, action: 'update' }
});

// Process jobs
taskQueue.process('process-data', async (job) => {
  const { data } = job.data;
  console.log('Processing:', data);
  // Your processing logic here
  return { success: true };
});
```

### Using Node-Cron

```javascript
const cronService = require('./lib/cron');

// Add a scheduled task (runs every minute)
cronService.addTask('cleanup', '* * * * *', () => {
  console.log('Running cleanup task...');
});

// Start the task
cronService.startTask('cleanup');

// Stop the task
cronService.stopTask('cleanup');
```

## Docker Commands

```bash
# Start Redis
docker-compose up -d redis

# Stop Redis
docker-compose down

# View Redis logs
docker-compose logs redis

# Access Redis CLI
docker-compose exec redis redis-cli
```

## Development Notes

- Redis data is persisted using Docker volumes
- Queue and cron services are available as modules
- Graceful shutdown handling for both services
- Simple, clean setup without unnecessary complexity
