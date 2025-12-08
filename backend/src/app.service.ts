import { Injectable } from '@nestjs/common';

/**
 * Application service providing system-level operations.
 */
@Injectable()
export class AppService {
  /**
   * Get application health status.
   * Returns system information including status, message, timestamp, and version.
   * 
   * @returns Health status object
   */
  getHealth(): object {
    return {
      status: 'ok',
      message: 'Sierra Leone Smart Facility Access & Scheduling System API',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }
}

