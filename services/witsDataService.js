const prismaService = require('../lib/prisma');

class WITSDataService {
  constructor() {
    this.prisma = prismaService.getClient();
  }

  async saveWITSData(witsData) {
    try {
      // Map the new WITS data structure to database schema
      const mappedData = {
        witsId: `${witsData.reporter}-${witsData.partner}-${witsData.product}-${witsData.year}-${Date.now()}`,
        reporterCountry: witsData.reporter,
        reporterCountryCode: this.getCountryCode(witsData.reporter),
        partnerCountry: witsData.partner,
        partnerCountryCode: this.getCountryCode(witsData.partner),
        product: witsData.product,
        productCode: this.getProductCode(witsData.product),
        productDescription: witsData.product,
        indicator: 'TAR', // Tariff data
        indicatorDescription: 'Average Tariff Rate',
        year: parseInt(witsData.year),
        value: witsData.averageTariff,
        unit: 'Percentage',
        frequency: witsData.frequency,
        flowType: 'Import', // Default assumption
        tariffRate: witsData.averageTariff,
        tariffType: witsData.tariffType,
        dataSource: 'wits-api',
        lastUpdated: new Date(),
        collectedAt: new Date()
      };

      const savedData = await this.prisma.wITSData.create({
        data: mappedData
      });
      return savedData;
    } catch (error) {
      console.error('Error saving WITS data:', error);
      throw new Error(`Failed to save WITS data: ${error.message}`);
    }
  }

  getCountryCode(countryName) {
    // Use proper lookup from country.json - India is 356, not IND
    const countryMap = {
      'India': '356',  // From country.json
      'Singapore': '702', // From country.json  
      'United States': '840',
      'China': '156',
      'World': '000'
    };
    return countryMap[countryName] || countryName;
  }

  getProductCode(productName) {
    // Use proper lookup from product.json
    const productMap = {
      'Other cereals': '100890',  // From product.json
      'Rice in the husk (paddy or rough)': '100610',  // From product.json
      'Husked (brown) rice': '100620',  // From product.json
      'Semi-milled or wholly milled rice, whether or not polished or glazed': '100630',  // From product.json
      'Broken rice': '100640',  // From product.json
      'Rice': '100610',  // Default to paddy rice
      'Wheat': '100190',
      'Petroleum': '270500'  // Petroleum product code
    };
    return productMap[productName] || '0000';
  }

  async saveMultipleWITSData(witsDataArray) {
    try {
      // Map each WITS data item to database schema
      const mappedDataArray = witsDataArray.map(witsData => ({
        witsId: `${witsData.reporter}-${witsData.partner}-${witsData.product}-${witsData.year}-${Date.now()}-${Math.random()}`,
        reporterCountry: witsData.reporter,
        reporterCountryCode: this.getCountryCode(witsData.reporter),
        partnerCountry: witsData.partner,
        partnerCountryCode: this.getCountryCode(witsData.partner),
        product: witsData.product,
        productCode: this.getProductCode(witsData.product),
        productDescription: witsData.product,
        indicator: 'TAR', // Tariff data
        indicatorDescription: 'Average Tariff Rate',
        year: parseInt(witsData.year),
        value: witsData.averageTariff,
        unit: 'Percentage',
        frequency: witsData.frequency,
        flowType: 'Import', // Default assumption
        tariffRate: witsData.averageTariff,
        tariffType: witsData.tariffType,
        dataSource: 'wits-api',
        lastUpdated: new Date(),
        collectedAt: new Date()
      }));

      const savedData = await this.prisma.wITSData.createMany({
        data: mappedDataArray,
        skipDuplicates: true
      });
      return savedData;
    } catch (error) {
      console.error('Error saving multiple WITS data:', error);
      throw new Error(`Failed to save multiple WITS data: ${error.message}`);
    }
  }

  async getLatestWITSData(limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        orderBy: {
          collectedAt: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching latest WITS data:', error);
      throw new Error(`Failed to fetch latest WITS data: ${error.message}`);
    }
  }

  async getWITSDataByReporter(reporterCode, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          reporterCountryCode: reporterCode
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by reporter:', error);
      throw new Error(`Failed to fetch WITS data by reporter: ${error.message}`);
    }
  }

  async getWITSDataByPartner(partnerCode, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          partnerCountryCode: partnerCode
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by partner:', error);
      throw new Error(`Failed to fetch WITS data by partner: ${error.message}`);
    }
  }

  async getWITSDataByProduct(productCode, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          productCode: productCode
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by product:', error);
      throw new Error(`Failed to fetch WITS data by product: ${error.message}`);
    }
  }

  async getWITSDataByIndicator(indicator, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          indicator: indicator
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by indicator:', error);
      throw new Error(`Failed to fetch WITS data by indicator: ${error.message}`);
    }
  }

  async getWITSDataByYear(year, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          year: year
        },
        orderBy: {
          collectedAt: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by year:', error);
      throw new Error(`Failed to fetch WITS data by year: ${error.message}`);
    }
  }

  async getWITSDataByTradeFlow(reporterCode, partnerCode, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          reporterCountryCode: reporterCode,
          partnerCountryCode: partnerCode
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by trade flow:', error);
      throw new Error(`Failed to fetch WITS data by trade flow: ${error.message}`);
    }
  }

  async getWITSDataByFlowType(flowType, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          flowType: flowType
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error fetching WITS data by flow type:', error);
      throw new Error(`Failed to fetch WITS data by flow type: ${error.message}`);
    }
  }

  async searchWITSData(searchTerm, limit = 50) {
    try {
      const witsData = await this.prisma.wITSData.findMany({
        where: {
          OR: [
            { reporterCountry: { contains: searchTerm, mode: 'insensitive' } },
            { partnerCountry: { contains: searchTerm, mode: 'insensitive' } },
            { product: { contains: searchTerm, mode: 'insensitive' } },
            { productDescription: { contains: searchTerm, mode: 'insensitive' } },
            { indicatorDescription: { contains: searchTerm, mode: 'insensitive' } }
          ]
        },
        orderBy: {
          year: 'desc'
        },
        take: limit
      });
      return witsData;
    } catch (error) {
      console.error('Error searching WITS data:', error);
      throw new Error(`Failed to search WITS data: ${error.message}`);
    }
  }

  async getWITSStats() {
    try {
      const totalRecords = await this.prisma.wITSData.count();
      
      const byReporter = await this.prisma.wITSData.groupBy({
        by: ['reporterCountryCode'],
        _count: {
          reporterCountryCode: true
        },
        orderBy: {
          _count: {
            reporterCountryCode: 'desc'
          }
        },
        take: 10
      });

      const byIndicator = await this.prisma.wITSData.groupBy({
        by: ['indicator'],
        _count: {
          indicator: true
        },
        orderBy: {
          _count: {
            indicator: 'desc'
          }
        }
      });

      const byYear = await this.prisma.wITSData.groupBy({
        by: ['year'],
        _count: {
          year: true
        },
        orderBy: {
          year: 'desc'
        }
      });

      const byFlowType = await this.prisma.wITSData.groupBy({
        by: ['flowType'],
        _count: {
          flowType: true
        },
        where: {
          flowType: {
            not: null
          }
        }
      });

      const latestData = await this.prisma.wITSData.findFirst({
        orderBy: {
          collectedAt: 'desc'
        }
      });

      return {
        totalRecords,
        byReporter: byReporter.map(item => ({
          countryCode: item.reporterCountryCode,
          count: item._count.reporterCountryCode
        })),
        byIndicator: byIndicator.map(item => ({
          indicator: item.indicator,
          count: item._count.indicator
        })),
        byYear: byYear.map(item => ({
          year: item.year,
          count: item._count.year
        })),
        byFlowType: byFlowType.map(item => ({
          flowType: item.flowType,
          count: item._count.flowType
        })),
        latestData: latestData ? {
          collectedAt: latestData.collectedAt,
          year: latestData.year,
          reporter: latestData.reporterCountry,
          partner: latestData.partnerCountry,
          product: latestData.product
        } : null,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching WITS stats:', error);
      throw new Error(`Failed to fetch WITS stats: ${error.message}`);
    }
  }

  async getWITSTradeSummary(reporterCode, partnerCode, year) {
    try {
      const tradeData = await this.prisma.wITSData.findMany({
        where: {
          reporterCountryCode: reporterCode,
          partnerCountryCode: partnerCode,
          year: year
        }
      });

      const summary = {
        reporter: reporterCode,
        partner: partnerCode,
        year: year,
        totalRecords: tradeData.length,
        totalTradeValue: 0,
        averageTariffRate: 0,
        products: new Set(),
        indicators: new Set(),
        flowTypes: new Set()
      };

      let totalTariffRate = 0;
      let tariffCount = 0;

      tradeData.forEach(record => {
        if (record.tradeValue) {
          summary.totalTradeValue += record.tradeValue;
        }
        if (record.tariffRate) {
          totalTariffRate += record.tariffRate;
          tariffCount++;
        }
        summary.products.add(record.product);
        summary.indicators.add(record.indicator);
        if (record.flowType) {
          summary.flowTypes.add(record.flowType);
        }
      });

      summary.averageTariffRate = tariffCount > 0 ? totalTariffRate / tariffCount : 0;
      summary.products = Array.from(summary.products);
      summary.indicators = Array.from(summary.indicators);
      summary.flowTypes = Array.from(summary.flowTypes);

      return summary;
    } catch (error) {
      console.error('Error fetching WITS trade summary:', error);
      throw new Error(`Failed to fetch WITS trade summary: ${error.message}`);
    }
  }
}

module.exports = WITSDataService;
