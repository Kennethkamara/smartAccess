# Solana Audit Log Program

This is the Solana program for audit logging in TheTenacity Smart Access Scheduling System.

## Prerequisites

1. **Install Solana CLI:**
   ```bash
   sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
   ```

2. **Install Anchor:**
   ```bash
   cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
   avm install latest
   avm use latest
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

## Building

```bash
anchor build
```

## Testing

```bash
anchor test
```

## Deployment

### Local Network

1. Start a local Solana validator:
   ```bash
   solana-test-validator
   ```

2. In another terminal, deploy:
   ```bash
   anchor deploy --provider.cluster localnet
   ```

3. Or use the script:
   ```bash
   npm run deploy:local
   ```

### Devnet

1. Set your cluster to devnet:
   ```bash
   solana config set --url devnet
   ```

2. Airdrop SOL (for testing):
   ```bash
   solana airdrop 2
   ```

3. Deploy:
   ```bash
   anchor deploy --provider.cluster devnet
   ```

4. Or use the script:
   ```bash
   npm run deploy:devnet
   ```

### Mainnet

⚠️ **Warning:** Only deploy to mainnet after thorough testing!

1. Set your cluster to mainnet:
   ```bash
   solana config set --url mainnet-beta
   ```

2. Deploy:
   ```bash
   anchor deploy --provider.cluster mainnet
   ```

3. Or use the script:
   ```bash
   npm run deploy:mainnet
   ```

## Configuration

After deployment, update your `.env` file with:

```env
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_PRIVATE_KEY=your_base58_encoded_private_key
SOLANA_PROGRAM_ID=your_deployed_program_id
```

## Program ID

The program ID is defined in `Anchor.toml` and can be found after deployment. Update it in your backend `.env` file.

## Usage

The program provides a `log_event` instruction that stores audit log entries on-chain. Each log entry contains:

- `event_type`: Type of event (e.g., "VISITOR_CHECK_IN")
- `entity_type`: Type of entity (e.g., "Visitor")
- `entity_id`: Unique identifier
- `details`: JSON string with additional details
- `timestamp`: Unix timestamp
- `slot`: Solana slot number

## Events

The program emits `LogCreated` events that can be listened to for real-time updates.

