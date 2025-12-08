import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

/**
 * PrismaService provides database access using Prisma ORM with PostgreSQL adapter.
 * Manages connection pooling and lifecycle for optimal performance.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private pool: Pool;
  private adapterFactory: PrismaPg;

  constructor(private configService: ConfigService) {
    const databaseUrl = configService.get<string>('DATABASE_URL') || process.env.DATABASE_URL;
    
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }

    // Ensure DATABASE_URL is set in environment for Prisma
    if (!process.env.DATABASE_URL) {
      process.env.DATABASE_URL = databaseUrl;
    }

    // Create PostgreSQL connection pool with optimized configuration
    const pool = new Pool({
      connectionString: databaseUrl,
      max: 10, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 10000, // Timeout for connection attempts
    });

    // Handle pool errors gracefully
    pool.on('error', (err) => {
      this.logger.error('Unexpected error on idle database client', err);
    });

    // Create Prisma adapter with connection pool
    // disposeExternalPool: false means we manage the pool lifecycle ourselves
    const adapterFactory = new PrismaPg(pool, {
      disposeExternalPool: false,
    });

    // Initialize PrismaClient with the adapter
    super({
      adapter: adapterFactory,
    });

    // Store references for lifecycle management
    this.pool = pool;
    this.adapterFactory = adapterFactory;
  }

  /**
   * Initialize database connection when module starts.
   * Tests connection pool and Prisma adapter, logs connection status.
   */
  async onModuleInit() {
    try {
      // Test connection pool directly
      try {
        const client = await this.pool.connect();
        await client.query('SELECT 1');
        client.release();
        this.logger.log('Database pool connection test successful');
      } catch (poolError: any) {
        if (poolError?.code === 'ECONNREFUSED' || poolError?.code === 'ENOTFOUND') {
          this.logger.error('Database connection failed - server not accessible');
          this.logger.error(`Error code: ${poolError.code}`);
          this.logger.warn('Please ensure PostgreSQL is running and DATABASE_URL is correct');
          this.logger.warn('Application will continue, but database operations will fail');
          return;
        }
        throw poolError;
      }

      // Connect Prisma to database using the adapter
      await this.$connect();
      this.logger.log('Prisma connected to database successfully');
      
      // Test connection with a simple query
      try {
        await this.$queryRaw`SELECT 1`;
        this.logger.log('Database query test successful');
      } catch (queryError: any) {
        if (queryError?.code === 'ECONNREFUSED' || queryError?.code === 'ENOTFOUND') {
          this.logger.warn('Database query test failed - database server may not be accessible');
          this.logger.warn(`Error code: ${queryError.code}`);
          this.logger.warn('Application will continue, but database operations may fail');
        } else {
          this.logger.error(`Database query test failed: ${queryError?.message || queryError}`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Unknown error';
      const errorCode = error?.code || 'UNKNOWN';
      
      this.logger.error('Failed to connect to database');
      this.logger.error(`Error: ${errorMessage}, Code: ${errorCode}`);
      
      if (errorCode === 'ECONNREFUSED') {
        this.logger.error('Database server is not running or not accessible');
        this.logger.error('Please ensure PostgreSQL is running and DATABASE_URL is correct');
      } else if (errorCode === 'ENOTFOUND') {
        this.logger.error('Database host not found');
        this.logger.error('Please check your DATABASE_URL configuration');
      }
      
      this.logger.warn('Application will continue, but database operations will fail');
    }
  }

  /**
   * Clean up database connections when module is destroyed.
   * Disconnects Prisma and closes the connection pool.
   */
  async onModuleDestroy() {
    try {
      await this.$disconnect();
      await this.pool.end();
      this.logger.log('Prisma disconnected from database');
    } catch (error) {
      this.logger.error('Error disconnecting from database', error);
    }
  }
}

