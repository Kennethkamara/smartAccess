import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AppService } from './app.service';

/**
 * Root application controller.
 * Provides health check and system status endpoints.
 */
@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /**
   * Health check endpoint.
   * Returns API status, version, and timestamp.
   * 
   * @returns Health status object
   */
  @Get()
  @ApiOperation({ summary: 'Health check endpoint' })
  getHello(): object {
    return this.appService.getHealth();
  }
}

