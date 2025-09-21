const { PrismaClient } = require('@prisma/client');

// Create a singleton instance of PrismaClient
class PrismaService {
  constructor() {
    if (!PrismaService.instance) {
      this.prisma = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
        errorFormat: 'pretty',
      });
      PrismaService.instance = this;
    }
    return PrismaService.instance;
  }

  getClient() {
    return this.prisma;
  }

  async connect() {
    try {
      await this.prisma.$connect();
      console.log(' Database connected successfully');
    } catch (error) {
      console.error(' Database connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    try {
      await this.prisma.$disconnect();
      console.log(' Database disconnected successfully');
    } catch (error) {
      console.error(' Database disconnection failed:', error);
      throw error;
    }
  }

  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', timestamp: new Date().toISOString() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() };
    }
  }
}

// Export singleton instance
const prismaService = new PrismaService();
module.exports = prismaService;
