/**
 * Script to update contract configuration after deployment
 * 
 * Usage:
 * cd frontend
 * npx tsx scripts/update-contract-config.ts <contract_address> <deployment_block>
 * 
 * Example:
 * npx tsx scripts/update-contract-config.ts 0x86c099eaCF8E005ab85ea2A5aB66C8325cC76Ec1 13730
 */

import * as fs from 'fs';
import * as path from 'path';

const args = process.argv.slice(2);

if (args.length < 2) {
  console.error('❌ Usage: npx tsx scripts/update-contract-config.ts <contract_address> <deployment_block>');
  console.error('Example: npx tsx scripts/update-contract-config.ts 0x86c099eaCF8E005ab85ea2A5aB66C8325cC76Ec1 13730');
  process.exit(1);
}

const contractAddress = args[0];
const deploymentBlock = args[1];

// Validate contract address
if (!/^0x[a-fA-F0-9]{40}$/.test(contractAddress)) {
  console.error('❌ Invalid contract address format');
  process.exit(1);
}

// Validate block number
if (!/^\d+$/.test(deploymentBlock)) {
  console.error('❌ Invalid block number format');
  process.exit(1);
}

const envPath = path.join(__dirname, '../.env.local');

try {
  // Read current .env.local
  let envContent = fs.readFileSync(envPath, 'utf-8');

  // Update contract address
  envContent = envContent.replace(
    /NEXT_PUBLIC_HEARTLINK_ADDRESS=.*/,
    `NEXT_PUBLIC_HEARTLINK_ADDRESS=${contractAddress}`
  );
  envContent = envContent.replace(
    /^HEARTLINK_ADDRESS=.*/m,
    `HEARTLINK_ADDRESS=${contractAddress}`
  );

  // Update block numbers
  envContent = envContent.replace(
    /IRYS_PROFILE_FROM_BLOCK=.*/,
    `IRYS_PROFILE_FROM_BLOCK=${deploymentBlock}`
  );
  
  // Add or update IRYS_MATCH_FROM_BLOCK
  if (envContent.includes('IRYS_MATCH_FROM_BLOCK=')) {
    envContent = envContent.replace(
      /IRYS_MATCH_FROM_BLOCK=.*/,
      `IRYS_MATCH_FROM_BLOCK=${deploymentBlock}`
    );
  } else {
    // Add after IRYS_PROFILE_FROM_BLOCK
    envContent = envContent.replace(
      /IRYS_PROFILE_FROM_BLOCK=.*/,
      `IRYS_PROFILE_FROM_BLOCK=${deploymentBlock}\nIRYS_MATCH_FROM_BLOCK=${deploymentBlock}`
    );
  }

  // Add or update IRYS_LIKE_FROM_BLOCK
  if (envContent.includes('IRYS_LIKE_FROM_BLOCK=')) {
    envContent = envContent.replace(
      /IRYS_LIKE_FROM_BLOCK=.*/,
      `IRYS_LIKE_FROM_BLOCK=${deploymentBlock}`
    );
  } else {
    // Add after IRYS_MATCH_FROM_BLOCK
    envContent = envContent.replace(
      /IRYS_MATCH_FROM_BLOCK=.*/,
      `IRYS_MATCH_FROM_BLOCK=${deploymentBlock}\nIRYS_LIKE_FROM_BLOCK=${deploymentBlock}`
    );
  }

  // Write back to .env.local
  fs.writeFileSync(envPath, envContent, 'utf-8');

  console.log('✅ Contract configuration updated successfully!');
  console.log('');
  console.log('Updated values:');
  console.log(`  Contract Address: ${contractAddress}`);
  console.log(`  Deployment Block: ${deploymentBlock}`);
  console.log('');
  console.log('Updated environment variables:');
  console.log(`  NEXT_PUBLIC_HEARTLINK_ADDRESS=${contractAddress}`);
  console.log(`  HEARTLINK_ADDRESS=${contractAddress}`);
  console.log(`  IRYS_PROFILE_FROM_BLOCK=${deploymentBlock}`);
  console.log(`  IRYS_MATCH_FROM_BLOCK=${deploymentBlock}`);
  console.log(`  IRYS_LIKE_FROM_BLOCK=${deploymentBlock}`);
  console.log('');
  console.log('⚠️  Please restart your development server for changes to take effect:');
  console.log('  npm run dev');

} catch (error) {
  console.error('❌ Error updating configuration:', error);
  process.exit(1);
}

