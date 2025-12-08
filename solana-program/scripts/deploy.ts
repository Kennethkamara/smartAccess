import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { AuditLog } from "../target/types/audit_log";
import { Keypair, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

async function main() {
  // Configure the client
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AuditLog as Program<AuditLog>;

  console.log("Deploying AuditLog program...");
  console.log("Program ID:", program.programId.toBase58());
  console.log("Deployer:", provider.wallet.publicKey.toBase58());

  // The program is already deployed via `anchor deploy`
  // This script is for verification and getting deployment info

  const deploymentInfo = {
    network: process.env.ANCHOR_PROVIDER_URL || "localnet",
    programId: program.programId.toBase58(),
    deployer: provider.wallet.publicKey.toBase58(),
    timestamp: new Date().toISOString(),
  };

  console.log("\nDeployment Info:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Save deployment info to file
  const deploymentPath = path.join(__dirname, "../deployments", `${deploymentInfo.network}.json`);
  fs.mkdirSync(path.dirname(deploymentPath), { recursive: true });
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

  console.log(`\nDeployment info saved to: ${deploymentPath}`);
  console.log("\n✅ Deployment complete!");
  console.log(`\nAdd this to your .env file:`);
  console.log(`SOLANA_PROGRAM_ID=${program.programId.toBase58()}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

