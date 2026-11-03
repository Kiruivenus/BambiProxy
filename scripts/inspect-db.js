const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

// Read .env directly
const envPath = path.resolve(__dirname, '..', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
let uri = '';
for (const line of envContent.split('\n')) {
  if (line.startsWith('MONGODB_URI=')) {
    uri = line.replace('MONGODB_URI=', '').trim();
    break;
  }
}

console.log('Connecting to MongoDB...');
console.log('Target DB name from URI:', uri.split('/').pop().split('?')[0]);

const client = new MongoClient(uri, { family: 4, serverSelectionTimeoutMS: 15000 });

async function run() {
  try {
    await client.connect();
    const db = client.db();
    console.log('SUCCESS! Connected to Database:', db.databaseName);

    const collections = await db.listCollections().toArray();
    console.log('\n--- Collections & Document Counts ---');
    for (const c of collections) {
      const count = await db.collection(c.name).countDocuments();
      console.log(`* ${c.name}: ${count} docs`);
    }

    // Check proxy breakdown if proxies exist
    if (collections.some(c => c.name === 'proxies')) {
      const totalProxies = await db.collection('proxies').countDocuments();
      const activeProxies = await db.collection('proxies').countDocuments({ isActive: true });
      const residential = await db.collection('proxies').countDocuments({ category: 'residential' });
      const staticIsp = await db.collection('proxies').countDocuments({ category: 'static_isp' });
      const fbMarketplace = await db.collection('proxies').countDocuments({ category: 'fb_marketplace' });
      const sold = await db.collection('proxies').countDocuments({ status: 'sold' });
      console.log('\n--- Proxy Inventory Breakdown ---');
      console.log(`Total: ${totalProxies}, Active: ${activeProxies}, Sold: ${sold}`);
      console.log(`Residential: ${residential}, Static ISP: ${staticIsp}, FB Marketplace: ${fbMarketplace}`);
    }

    // Ensure res-100-ips is correct
    if (collections.some(c => c.name === 'proxy_packages')) {
      await db.collection('proxy_packages').deleteMany({ packageId: 'res-5-ips' });
      await db.collection('proxy_packages').deleteMany({ title: '5 ips' });
      const exists = await db.collection('proxy_packages').findOne({ packageId: 'res-100-ips' });
      if (!exists) {
        await db.collection('proxy_packages').insertOne({
          packageId: 'res-100-ips',
          category: 'residential',
          unitType: 'ips',
          title: '100 IPs',
          displayQuantity: '100 IPs',
          packageLabel: 'Regular Package',
          amount: 100,
          bonusAmount: 0,
          unitPriceUsd: 0.24,
          originalUnitPriceUsd: 0.24,
          totalUsd: 24,
          originalTotalUsd: 24,
          discountBadge: '',
          extraBonusLabel: '-',
          features: [
            '20M+ Residential IPs',
            'High Success Rate',
            'Regularly Updated Pool',
            'HTTP/SOCKS Protocols',
            'API Access'
          ],
          isPopular: false,
          isEnabled: true,
          sortOrder: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    // Check proxy_packages
    if (collections.some(c => c.name === 'proxy_packages')) {
      const pkgs = await db.collection('proxy_packages').find().sort({ category: 1, sortOrder: 1 }).toArray();
      console.log(`\n--- Proxy Packages: ${pkgs.length} packages ---`);
      for (const p of pkgs) {
        console.log(` - [${p.category}] ${p.title} (${p.displayQuantity || p.amount}): $${p.totalUsd} (enabled: ${p.isEnabled})`);
      }
    } else {
      console.log('\n[!] proxy_packages collection does not exist yet!');
    }

  } catch (err) {
    console.error('MongoDB Error:', err);
  } finally {
    await client.close();
  }
}

run();
