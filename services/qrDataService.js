const prismaService = require('../lib/prisma');

class QRDataService {
  constructor() {
    this.prisma = prismaService.getClient();
  }

  async saveQRData(qrData) {
    try {
      const savedQR = await this.prisma.qRData.create({
        data: qrData
      });
      
      console.log(`QR data saved: ${savedQR.country} - ${savedQR.product}`);
      return savedQR;
    } catch (error) {
      if (error.code === 'P2002') {
        // Unique constraint violation (ID already exists)
        console.log(`QR data already exists: ${qrData.id}`);
        return null;
      }
      console.error('Error saving QR data:', error);
      throw error;
    }
  }

  async saveMultipleQRData(qrArray) {
    try {
      const results = [];
      
      for (const qrItem of qrArray) {
        try {
          const saved = await this.saveQRData(qrItem);
          if (saved) {
            results.push(saved);
          }
        } catch (error) {
          console.error(`Failed to save QR item: ${qrItem.id}`, error.message);
        }
      }
      
      console.log(`Saved ${results.length} out of ${qrArray.length} QR records`);
      return results;
    } catch (error) {
      console.error('Error saving multiple QR data:', error);
      throw error;
    }
  }

  async getLatestQRData(limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        orderBy: [
          { lastUpdated: 'desc' },
          { effectiveDate: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error fetching latest QR data:', error);
      throw error;
    }
  }

  async getQRDataByCountry(countryCode, limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        where: {
          countryCode: countryCode
        },
        orderBy: [
          { lastUpdated: 'desc' },
          { effectiveDate: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error fetching QR data by country:', error);
      throw error;
    }
  }

  async getQRDataByProduct(productCode, limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        where: {
          productCode: productCode
        },
        orderBy: [
          { lastUpdated: 'desc' },
          { effectiveDate: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error fetching QR data by product:', error);
      throw error;
    }
  }

  async getActiveRestrictions(limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        where: {
          status: 'active'
        },
        orderBy: [
          { lastUpdated: 'desc' },
          { effectiveDate: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error fetching active restrictions:', error);
      throw error;
    }
  }

  async getExpiredRestrictions(limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        where: {
          status: 'expired'
        },
        orderBy: [
          { expiryDate: 'desc' },
          { lastUpdated: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error fetching expired restrictions:', error);
      throw error;
    }
  }

  async searchQRData(searchTerm, limit = 50) {
    try {
      const qrData = await this.prisma.qRData.findMany({
        where: {
          OR: [
            { country: { contains: searchTerm, mode: 'insensitive' } },
            { product: { contains: searchTerm, mode: 'insensitive' } },
            { measureDescription: { contains: searchTerm, mode: 'insensitive' } },
            { wtoJustification: { contains: searchTerm, mode: 'insensitive' } }
          ]
        },
        orderBy: [
          { lastUpdated: 'desc' },
          { effectiveDate: 'desc' }
        ],
        take: limit,
      });
      
      return qrData;
    } catch (error) {
      console.error('Error searching QR data:', error);
      throw error;
    }
  }

  async getQRStats() {
    try {
      const totalCount = await this.prisma.qRData.count();
      const activeCount = await this.prisma.qRData.count({
        where: { status: 'active' }
      });
      const expiredCount = await this.prisma.qRData.count({
        where: { status: 'expired' }
      });
      
      const latestQR = await this.prisma.qRData.findFirst({
        orderBy: { lastUpdated: 'desc' }
      });
      
      const oldestQR = await this.prisma.qRData.findFirst({
        orderBy: { effectiveDate: 'asc' }
      });
      
      return {
        totalRestrictions: totalCount,
        activeRestrictions: activeCount,
        expiredRestrictions: expiredCount,
        latestUpdate: latestQR?.lastUpdated,
        oldestRestriction: oldestQR?.effectiveDate,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching QR stats:', error);
      throw error;
    }
  }

  async deleteOldQRData(daysOld = 365) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await this.prisma.qRData.deleteMany({
        where: {
          lastUpdated: {
            lt: cutoffDate
          }
        }
      });
      
      console.log(`Deleted ${result.count} old QR records`);
      return result.count;
    } catch (error) {
      console.error('Error deleting old QR data:', error);
      throw error;
    }
  }


  async clearAllQRData() {
    try {
      console.log('Clearing all QR data from database...');
      
      const result = await this.prisma.qRData.deleteMany({});
      
      console.log(`Deleted ${result.count} QR records`);
      return result.count;
    } catch (error) {
      console.error('Error clearing all QR data:', error);
      throw error;
    }
  }
}

module.exports = QRDataService;
