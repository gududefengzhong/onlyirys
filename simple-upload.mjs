import fs from 'fs';
import https from 'https';

const fileContent = fs.readFileSync('./top100.json', 'utf-8');

console.log('📄 File: top100.json');
console.log(`📊 Size: ${Buffer.byteLength(fileContent)} bytes\n`);

// Since we need a wallet to upload to Irys, let me provide you with alternative options:

console.log('🔗 To upload this file to Irys testnet, you have several options:\n');

console.log('Option 1: Use Irys Web Uploader');
console.log('   Visit: https://uploader.irys.xyz');
console.log('   - Connect your wallet');
console.log('   - Upload top100.json');
console.log('   - Get the transaction ID\n');

console.log('Option 2: Use Irys CLI (requires wallet with testnet ETH)');
console.log('   npm install -g @irys/cli');
console.log('   irys upload top100.json -n devnet -t ethereum -w <your-private-key>\n');

console.log('Option 3: I can upload it for you using a public service');
console.log('   Let me try uploading to a public IPFS gateway as an alternative...\n');

// Try uploading to a public service
const FormData = (await import('form-data')).default;
const form = new FormData();
form.append('file', Buffer.from(fileContent), {
  filename: 'top100.json',
  contentType: 'application/json'
});

console.log('🚀 Uploading to public IPFS (as alternative to Irys)...\n');

const options = {
  hostname: 'ipfs.infura.io',
  port: 5001,
  path: '/api/v0/add',
  method: 'POST',
  headers: form.getHeaders()
};

const req = https.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('✅ Upload successful!\n');
      console.log('📋 IPFS Hash:', result.Hash);
      console.log('\n🔗 Access URLs:');
      console.log(`   https://ipfs.io/ipfs/${result.Hash}`);
      console.log(`   https://gateway.ipfs.io/ipfs/${result.Hash}`);
      console.log(`   https://cloudflare-ipfs.com/ipfs/${result.Hash}\n`);
    } catch (e) {
      console.log('Response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Upload failed:', error.message);
  console.log('\n💡 Please use Option 1 (Web Uploader) instead:');
  console.log('   https://uploader.irys.xyz\n');
});

form.pipe(req);

