import { WebIrys } from '@irys/sdk';
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';

async function uploadToIrys() {
  try {
    console.log('🚀 Starting upload to Irys testnet...\n');

    // Read the file
    const filePath = path.join(process.cwd(), 'top100.json');
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const fileSize = Buffer.byteLength(fileContent, 'utf-8');
    
    console.log(`📄 File: top100.json`);
    console.log(`📊 Size: ${fileSize} bytes (${(fileSize / 1024).toFixed(2)} KB)\n`);

    // Initialize Irys with testnet
    console.log('🔗 Connecting to Irys testnet...');
    
    // Use a test private key or connect to wallet
    // For testnet, you can use a test wallet
    const provider = new ethers.providers.JsonRpcProvider('https://rpc.sepolia.org');
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY || ethers.Wallet.createRandom().privateKey, provider);
    
    console.log(`💼 Wallet address: ${wallet.address}\n`);

    const irys = new WebIrys({
      url: 'https://devnet.irys.xyz', // Irys testnet
      token: 'ethereum',
      wallet: { rpcUrl: 'https://rpc.sepolia.org', name: 'ethersv5', provider: wallet }
    });

    await irys.ready();
    console.log('✅ Connected to Irys testnet\n');

    // Check balance
    const balance = await irys.getLoadedBalance();
    console.log(`💰 Current balance: ${irys.utils.fromAtomic(balance)} ETH\n`);

    // Get price
    const price = await irys.getPrice(fileSize);
    console.log(`💵 Upload cost: ${irys.utils.fromAtomic(price)} ETH\n`);

    // Fund if needed
    if (balance.lt(price)) {
      console.log('⚠️  Insufficient balance, funding...');
      const fundAmount = price.mul(2); // Fund 2x the required amount
      const fundTx = await irys.fund(fundAmount);
      console.log(`✅ Funded: ${irys.utils.fromAtomic(fundAmount)} ETH`);
      console.log(`📝 Fund TX: ${fundTx.id}\n`);
    }

    // Upload the file
    console.log('📤 Uploading to Irys...');
    const tags = [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'App-Name', value: 'OnlyIrys' },
      { name: 'File-Name', value: 'top100.json' },
      { name: 'Description', value: 'Top 100 Irys Network Users by Fees' },
      { name: 'Upload-Date', value: new Date().toISOString() }
    ];

    const receipt = await irys.upload(fileContent, { tags });
    
    console.log('\n✅ Upload successful!\n');
    console.log('📋 Upload Details:');
    console.log(`   Transaction ID: ${receipt.id}`);
    console.log(`   Timestamp: ${new Date(receipt.timestamp).toLocaleString()}\n`);
    
    console.log('🔗 Access URLs:');
    console.log(`   Irys Gateway: https://gateway.irys.xyz/${receipt.id}`);
    console.log(`   Arweave Gateway: https://arweave.net/${receipt.id}\n`);
    
    console.log('🎉 Done!');
    
    return receipt;
  } catch (error) {
    console.error('❌ Error uploading to Irys:', error);
    throw error;
  }
}

// Run the upload
uploadToIrys()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

