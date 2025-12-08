import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Global exception filter that catches all unhandled exceptions.
 * Provides consistent error response format and logging.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  /**
   * Handle all exceptions thrown in the application.
   * Logs errors and returns formatted error responses.
   * 
   * @param exception - The exception that was thrown
   * @param host - NestJS arguments host containing request/response objects
   */
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception instanceof Error
        ? exception.message
        : 'Internal server error';

    // Log the error with context
    this.logger.error(
      `Exception caught: ${JSON.stringify(message)}`,
      exception instanceof Error ? exception.stack : '',
      `${request.method} ${request.url}`,
    );

    // Special handling for endpoints that should return empty arrays on error
    // This prevents frontend errors when the service is unavailable
    if (request.url.includes('/meetings/online/my')) {
      this.logger.warn('Returning empty array for /meetings/online/my due to error');
      return response.status(200).json([]);
    }

    // Return appropriate error response
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: typeof message === 'string' ? message : (message as any).message || 'Internal server error',
    });
  }
}

