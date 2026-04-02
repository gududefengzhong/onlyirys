import fs from 'fs';
import path from 'path';

async function uploadToIrys() {
  try {
    console.log('📄 Reading top100.json...\n');
    
    // Read the file from root directory
    const filePath = path.join(process.cwd(), '..', 'top100.json');
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(fileContent);
    
    console.log(`✅ Loaded ${data.length} records`);
    console.log(`📊 File size: ${Buffer.byteLength(fileContent)} bytes\n`);
    
    // Use Irys public upload endpoint
    const url = 'https://uploader.irys.xyz/upload';
    
    console.log('🚀 Uploading to Irys...\n');
    
    const formData = new FormData();
    const blob = new Blob([fileContent], { type: 'application/json' });
    formData.append('file', blob, 'top100.json');
    
    const response = await fetch(url, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }
    
    const result = await response.json();
    
    console.log('✅ Upload successful!\n');
    console.log('📋 Details:');
    console.log(`   Transaction ID: ${result.id}`);
    console.log(`   Size: ${result.size} bytes\n`);
    
    console.log('🔗 Access URLs:');
    console.log(`   Irys Gateway: https://gateway.irys.xyz/${result.id}`);
    console.log(`   Arweave: https://arweave.net/${result.id}\n`);
    
    return result;
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

uploadToIrys();

