const axios = require('axios');

class QRService {
  constructor() {
    // WTO's trade statistics API endpoints
    this.baseUrl = 'https://api.wto.org/v1/trade_statistics';
    this.qrEndpoint = 'https://api.wto.org/v1/quantitative_restrictions';
    this.timeout = 30000; // 30 seconds timeout
  }

  async getQuantitativeRestrictions(options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        country = null,
        product = null,
        measureType = null,
        status = 'active'
      } = options;

      console.log('QR API request params:', { limit, offset, country, product, measureType, status });

      // Call WTO API directly
      const wtoData = await this.getWTOQRData({ limit, offset, country, product, measureType, status });
      return wtoData;

    } catch (error) {
      console.error('QR API error:', error.message);
      throw new Error(`QR API request failed: ${error.message}`);
    }
  }

  async getWTOQRData(options) {
    const { limit, offset, country, product, measureType, status } = options;
    
    // Build query parameters
    const queryParams = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
      status: status
    });

    if (country) queryParams.append('country', country);
    if (product) queryParams.append('product', product);
    if (measureType) queryParams.append('measure_type', measureType);

    const url = `${this.qrEndpoint}?${queryParams.toString()}`;
    console.log('WTO QR API URL:', url);

    try {
      const response = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'WTO-QR-API-Client/1.0'
        }
      });

      const data = response.data;
      
      if (!data || !data.results) {
        throw new Error('Invalid WTO API response format - no results found');
      }

      // Transform the API response to our expected format
      const transformedData = this.transformQRData(data.results);
      
      return {
        status: 'success',
        totalResults: data.totalResults || transformedData.length,
        results: transformedData,
        collectedAt: new Date().toISOString(),
        dataSource: 'wto-qr-api'
      };
    } catch (error) {
      if (error.response) {
        // API responded with error status
        throw new Error(`WTO API error: ${error.response.status} - ${error.response.statusText}`);
      } else if (error.request) {
        // Request was made but no response received
        throw new Error('WTO API request timeout - no response received');
      } else {
        // Something else happened
        throw new Error(`WTO API request failed: ${error.message}`);
      }
    }
  }

  transformQRData(qrData) {
    return qrData.map(item => ({
      wtoId: item.wtoId || item.id || `WTO-QR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      country: item.country,
      countryCode: item.countryCode || item.country_code,
      product: item.product,
      productCode: item.productCode || item.product_code,
      measureType: item.measureType || item.measure_type,
      measureDescription: item.measureDescription || item.measure_description,
      wtoJustification: item.wtoJustification || item.wto_justification,
      nationalLegalBasis: item.nationalLegalBasis || item.national_legal_basis,
      administrativeMechanism: item.administrativeMechanism || item.administrative_mechanism,
      status: item.status,
      effectiveDate: item.effectiveDate || item.effective_date,
      expiryDate: item.expiryDate || item.expiry_date,
      lastUpdated: item.lastUpdated || item.last_updated,
      dataSource: item.dataSource || 'wto-qr-api',
      collectedAt: new Date(),
    }));
  }

  async getQRByCountry(countryCode, options = {}) {
    return this.getQuantitativeRestrictions({
      ...options,
      country: countryCode
    });
  }

  async getQRByProduct(productCode, options = {}) {
    return this.getQuantitativeRestrictions({
      ...options,
      product: productCode
    });
  }

  async getActiveRestrictions(options = {}) {
    return this.getQuantitativeRestrictions({
      ...options,
      status: 'active'
    });
  }

  async getExpiredRestrictions(options = {}) {
    return this.getQuantitativeRestrictions({
      ...options,
      status: 'expired'
    });
  }

  // Test method with real API
  async testBasicRequest() {
    try {
      console.log('Testing QR service with real API...');
      
      const result = await this.getQuantitativeRestrictions({ limit: 5 });
      console.log('Basic QR request successful:', result);
      return result;
    } catch (error) {
      console.error('Basic QR request failed:', error.message);
      throw error;
    }
  }
}

module.exports = QRService;
