import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  sendAndConfirmTransaction,
  TransactionInstruction,
} from '@solana/web3.js';
import * as bs58 from 'bs58';
import { createHash } from 'crypto';

@Injectable()
export class BlockchainService {
  private readonly logger = new Logger(BlockchainService.name);
  private connection: Connection | null = null;
  private keypair: Keypair | null = null;
  private programId: PublicKey | null = null;

  constructor(private configService: ConfigService) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL');
    const privateKey = this.configService.get<string>('SOLANA_PRIVATE_KEY');
    const programIdString = this.configService.get<string>('SOLANA_PROGRAM_ID');

    if (rpcUrl) {
      this.connection = new Connection(rpcUrl, 'confirmed');
      this.logger.log(`Connected to Solana at ${rpcUrl}`);

      if (privateKey) {
        try {
          // Support both base58 encoded private key and JSON array format
          let secretKey: Uint8Array;
          
          if (privateKey.startsWith('[')) {
            // JSON array format
            secretKey = new Uint8Array(JSON.parse(privateKey));
          } else {
            // Base58 encoded format
            secretKey = bs58.decode(privateKey);
          }
          
          this.keypair = Keypair.fromSecretKey(secretKey);
          this.logger.log(`Solana wallet initialized: ${this.keypair.publicKey.toBase58()}`);
        } catch (error) {
          this.logger.error(`Failed to initialize Solana keypair: ${error.message}`);
        }
      }

      if (programIdString) {
        try {
          this.programId = new PublicKey(programIdString);
          this.logger.log(`Solana program ID: ${this.programId.toBase58()}`);
        } catch (error) {
          this.logger.error(`Invalid Solana program ID: ${error.message}`);
        }
      }
    } else {
      this.logger.warn('Solana RPC URL not configured - running in mock mode');
    }
  }

  async logEvent(eventData: {
    eventType: string;
    entityType: string;
    entityId: string;
    details: any;
  }): Promise<string> {
    try {
      // If not configured, return a mock transaction signature
      if (!this.connection || !this.keypair) {
        const mockSignature = this.generateMockSignature(eventData);
        this.logger.log(`Mock Solana event logged: ${mockSignature}`);
        return mockSignature;
      }

      // Create a transaction to log the event
      // In production, this would call your Solana program
      const transaction = new Transaction();

      // If program ID is configured, we would create an instruction to call it
      // For now, we'll create a simple transaction that stores data
      if (this.programId) {
        // Create instruction data
        const eventDataString = JSON.stringify({
          eventType: eventData.eventType,
          entityType: eventData.entityType,
          entityId: eventData.entityId,
          details: eventData.details,
          timestamp: Date.now(),
        });

        // Encode the data
        const dataBuffer = Buffer.from(eventDataString, 'utf-8');

        // Create instruction to your Solana program
        // Note: This is a simplified version. In production, you'd use the proper
        // instruction format based on your Anchor program's IDL
        const instruction = new TransactionInstruction({
          keys: [
            {
              pubkey: this.keypair.publicKey,
              isSigner: true,
              isWritable: true,
            },
            {
              pubkey: this.programId,
              isSigner: false,
              isWritable: false,
            },
          ],
          programId: this.programId,
          data: dataBuffer,
        });

        transaction.add(instruction);
      } else {
        // Fallback: Create a simple transfer transaction (0 SOL) to generate a signature
        // This is just for demonstration - in production, use your program
        transaction.add(
          SystemProgram.transfer({
            fromPubkey: this.keypair.publicKey,
            toPubkey: this.keypair.publicKey, // Transfer to self (0 SOL)
            lamports: 0,
          }),
        );
      }

      // Send and confirm transaction
      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        [this.keypair],
        {
          commitment: 'confirmed',
          maxRetries: 3,
        },
      );

      this.logger.log(`Event logged to Solana: ${signature}`);
      return signature;
    } catch (error) {
      this.logger.error(`Failed to log event to Solana: ${error.message}`);
      // Return a mock signature even on error to not break the flow
      return this.generateMockSignature(eventData);
    }
  }

  async verifyTransaction(signature: string): Promise<boolean> {
    try {
      if (!this.connection) {
        return true; // Mock mode
      }

      // Check if transaction exists and is confirmed
      const transaction = await this.connection.getTransaction(signature, {
        commitment: 'confirmed',
      });

      if (!transaction) {
        return false;
      }

      // Check if transaction was successful
      // Solana transactions don't have a status field like Ethereum
      // If we get the transaction, it means it was successful
      return transaction.meta?.err === null || transaction.meta?.err === undefined;
    } catch (error) {
      this.logger.error(`Failed to verify Solana transaction: ${error.message}`);
      return false;
    }
  }

  /**
   * Get wallet balance
   */
  async getBalance(): Promise<number> {
    if (!this.connection || !this.keypair) {
      return 0;
    }

    try {
      const balance = await this.connection.getBalance(this.keypair.publicKey);
      return balance / 1e9; // Convert lamports to SOL
    } catch (error) {
      this.logger.error(`Failed to get balance: ${error.message}`);
      return 0;
    }
  }

  /**
   * Generate a mock signature for testing/fallback
   */
  private generateMockSignature(eventData: any): string {
    const data = JSON.stringify(eventData) + Date.now();
    const hash = createHash('sha256').update(data).digest();
    // Return as base58 encoded string (Solana signature format)
    return bs58.encode(hash);
  }
}

