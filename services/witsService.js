const axios = require('axios');
const Country = require('../json/country.json');
const Product = require('../json/product.json');

class WITSService {
  constructor() {
    console.log(' WITSService constructor called');
    this.baseUrl = 'https://wits.worldbank.org/API/V1/SDMX/V21/datasource/TRN';
    this.format = 'JSON';
    this.Country = Country;
    this.Product = Product;
    console.log(' WITSService initialized with methods:', Object.getOwnPropertyNames(WITSService.prototype));
  }

  async fetchWITSData({
    reporter,
    partner,
    product,
    year,
    datatype = 'reported',
    format = 'JSON',
  }) {
    const reporterCode = this.Country.find(
      c => c.name.toLowerCase() === reporter?.toLowerCase() || c.iso3Code.toLowerCase() === reporter?.toLowerCase()
    )?.countryCode;

    const partnerCode = this.Country.find(
      c => c.name.toLowerCase() === partner?.toLowerCase() || c.iso3Code.toLowerCase() === partner?.toLowerCase()
    )?.countryCode;

    const productcode = this.Product.find(
      p => p.name.toLowerCase() === decodeURIComponent(product || '').toLowerCase()
    )?.productCode;

    if (!reporterCode || !partnerCode || !productcode || !year || !datatype || !format) {
      throw {
        status: 400,
        message: 'Missing or invalid query parameters',
        reporterCode,
        partnerCode,
        productcode,
        year,
        datatype,
        format
      };
    }

    const url = `${this.baseUrl}/reporter/${reporterCode}/partner/${partnerCode}/product/${productcode}/year/${year}/datatype/${datatype}?format=${format}`;

    console.log(' WITS API URL:', url);
    console.log(' Parameters:', {
      reporter,
      partner,
      product,
      year,
      datatype,
      format,
      reporterCode,
      partnerCode,
      productcode
    });

    const response = await axios.get(url, {
      timeout: 60000, // Increased timeout for slow API
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'WITS-API-Client/1.0'
      }
    });
    
    const data = response.data;

    if (!data || !data.dataSets || !data.dataSets.length || Object.keys(data.dataSets[0].series || {}).length === 0) {
      throw { status: 404, message: 'NoRecordsFound' };
    }

    const seriesKey = Object.keys(data.dataSets[0].series)[0];
    const observation = data.dataSets[0].series[seriesKey].observations;
    const value = observation["0"]?.[0] ?? null;

    const seriesDims = data.structure.dimensions.series;
    const getDimValue = (dimIndex) => {
      const keyParts = seriesKey.split(':');
      const valueIndex = parseInt(keyParts[dimIndex]);
      return seriesDims[dimIndex]?.values?.[valueIndex]?.name ?? 'Unknown';
    };

    const timePeriod = data.structure.dimensions.observation[0]?.values?.[0]?.id ?? 'Unknown';

    const attributes = data.structure.attributes.observation;
    const getAttribute = (id) =>
      attributes.find((attr) => attr.id === id)?.values?.[0]?.name ?? null;

    return {
      reporter: getDimValue(1),
      partner: getDimValue(2),
      product: getDimValue(3),
      year: timePeriod,
      frequency: getDimValue(0),
      tariffType: getAttribute("TARIFFTYPE"),
      averageTariff: value,
      maxRate: getAttribute("MAX_RATE"),
      minRate: getAttribute("MIN_RATE"),
      numberOfMFNLines: getAttribute("NBR_MFN_LINES"),
      numberOfPrefLines: getAttribute("NBR_PREF_LINES"),
      nomenclature: getAttribute("NOMENCODE")
    };
  }

  async getTradeData(options = {}) {
    console.log(' getTradeData method called with options:', options);
    try {
      const {
        reporter = 'India',
        partner = 'Singapore',
        product = 'Other cereals',
        year = new Date().getFullYear() - 1,
        datatype = 'reported',
        format = 'JSON'
      } = options;

      console.log(' Processed options:', {
        reporter,
        partner,
        product,
        year,
        datatype,
        format
      });

      const data = await this.fetchWITSData({
        reporter,
        partner,
        product,
        year,
        datatype,
        format,
      });

      return {
        status: 'success',
        totalResults: 1,
        results: [data],
        dataSource: 'WITS_API_REAL',
        collectedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('WITS API error:', error.message);
      
      if (error?.status && error?.message) {
        throw new Error(`${error.message} (Status: ${error.status})`);
      }
      
      throw new Error(`WITS API failed: ${error.message}`);
    }
  }

  async testBasicRequest() {
    try {
      console.log('Testing basic WITS API request...');
      
      const testData = await this.getTradeData({
        reporter: 'India',
        partner: 'Singapore',
        product: 'Other cereals',
        year: 2022,
        datatype: 'reported'
      });
      
      console.log('WITS API test successful');
      return {
        success: true,
        message: 'WITS API is operational',
        testData: testData
      };
    } catch (error) {
      console.error('WITS API test failed:', error.message);
      throw new Error(`WITS API test failed: ${error.message}`);
    }
  }
}

module.exports = WITSService;