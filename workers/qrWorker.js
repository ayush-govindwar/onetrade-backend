const QRService = require('../services/qrService');
const QRDataService = require('../services/qrDataService');

class QRWorker {
  constructor() {
    this.qrService = new QRService();
    this.qrDataService = new QRDataService();
    this.isProcessing = false;
  }

  async processQRCollection(job) {
    try {
      console.log(`Processing QR collection job ${job.id}`);
      this.isProcessing = true;

      const { options = {} } = job.data;
      const qrData = await this.qrService.getQuantitativeRestrictions(options);
      
      if (qrData.results && qrData.results.length > 0) {
        const savedQR = await this.qrDataService.saveMultipleQRData(qrData.results);
        
        console.log(`QR collection job ${job.id} completed: ${savedQR.length} records saved`);
        
        return {
          success: true,
          recordsProcessed: qrData.results.length,
          recordsSaved: savedQR.length,
          totalResults: qrData.totalResults
        };
      } else {
        console.log(`QR collection job ${job.id} completed: No new records found`);
        return {
          success: true,
          recordsProcessed: 0,
          recordsSaved: 0,
          message: 'No new records found'
        };
      }
    } catch (error) {
      console.error(`QR collection job ${job.id} failed:`, error.message);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  async processQRSearch(job) {
    try {
      console.log(`Processing QR search job ${job.id}`);
      this.isProcessing = true;

      const { searchTerm, options = {} } = job.data;
      const qrData = await this.qrService.getQuantitativeRestrictions(options);
      
      if (qrData.results && qrData.results.length > 0) {
        const savedQR = await this.qrDataService.saveMultipleQRData(qrData.results);
        
        console.log(`QR search job ${job.id} completed: ${savedQR.length} records saved`);
        
        return {
          success: true,
          searchTerm: searchTerm,
          recordsProcessed: qrData.results.length,
          recordsSaved: savedQR.length,
          totalResults: qrData.totalResults
        };
      } else {
        console.log(`QR search job ${job.id} completed: No records found for search`);
        return {
          success: true,
          searchTerm: searchTerm,
          recordsProcessed: 0,
          recordsSaved: 0,
          message: 'No records found for search'
        };
      }
    } catch (error) {
      console.error(`QR search job ${job.id} failed:`, error.message);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  async processQRJob(job) {
    const { type } = job.data;
    
    switch (type) {
      case 'collection':
        return await this.processQRCollection(job);
      case 'search':
        return await this.processQRSearch(job);
      default:
        throw new Error(`Unknown QR job type: ${type}`);
    }
  }

  async getStatus() {
    return {
      isProcessing: this.isProcessing,
      workerType: 'qr',
      timestamp: new Date().toISOString()
    };
  }

  async cleanup() {
    console.log('QR worker cleanup completed');
  }
}

module.exports = QRWorker;
