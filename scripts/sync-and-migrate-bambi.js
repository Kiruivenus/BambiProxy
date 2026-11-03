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

console.log('Connecting to MongoDB cluster...');
const client = new MongoClient(uri, { family: 4, serverSelectionTimeoutMS: 20000 });

async function run() {
  try {
    await client.connect();
    console.log('Connected successfully!');

    const sourceDb = client.db('venproxy');
    const targetDb = client.db('BambiProxy');

    // 1. Get all collections from venproxy
    const sourceCollections = await sourceDb.listCollections().toArray();
    console.log(`Found ${sourceCollections.length} collections in venproxy:`, sourceCollections.map(c => c.name));

    // 2. Clone to BambiProxy if target is empty or needs update
    for (const col of sourceCollections) {
      const colName = col.name;
      if (colName.startsWith('system.')) continue;

      const sourceCount = await sourceDb.collection(colName).countDocuments();
      const targetCount = await targetDb.collection(colName).countDocuments();
      console.log(`\nCollection [${colName}]: venproxy has ${sourceCount} docs, BambiProxy has ${targetCount} docs.`);

      if (sourceCount > 0 && targetCount === 0) {
        console.log(` -> Copying ${sourceCount} documents from venproxy.${colName} to BambiProxy.${colName}...`);
        const docs = await sourceDb.collection(colName).find().toArray();
        if (docs.length > 0) {
          await targetDb.collection(colName).insertMany(docs);
          console.log(` -> Successfully copied ${docs.length} documents.`);
        }
      }
    }

    // 3. Run migration on both databases (BambiProxy & venproxy)
    for (const dbName of ['BambiProxy', 'venproxy']) {
      const db = client.db(dbName);
      console.log(`\n========================================`);
      console.log(`Running Dedicated Proxy Migration on [${dbName}]...`);
      console.log(`========================================`);

      // A. Identify all proxy IDs that have ever been purchased
      const purchases = await db.collection('purchases').find().toArray();
      const purchasedProxyIds = purchases.map(p => p.proxyId).filter(Boolean);
      console.log(`Found ${purchasedProxyIds.length} purchase records.`);

      // B. For all residential and static_isp proxies:
      // If purchased OR currentUsage >= 1 -> isActive: false, status: "sold", maxUsage: 1
      const soldRes = await db.collection('proxies').updateMany(
        {
          category: { $in: ['residential', 'static_isp', null] },
          $or: [
            { currentUsage: { $gte: 1 } },
            { _id: { $in: purchasedProxyIds } },
            { status: 'sold' }
          ]
        },
        {
          $set: {
            isActive: false,
            status: 'sold',
            maxUsage: 1,
            currentUsage: 1
          }
        }
      );
      console.log(`Marked ${soldRes.modifiedCount} bought residential/static proxies as SOLD & INACTIVE (maxUsage: 1).`);

      // C. For all unsold residential and static_isp proxies:
      // Must be maxUsage: 1, currentUsage: 0, isActive: true (if not dead/expired)
      const unsoldRes = await db.collection('proxies').updateMany(
        {
          category: { $in: ['residential', 'static_isp', null] },
          status: { $nin: ['sold', 'dead', 'expired', 'disabled'] },
          _id: { $nin: purchasedProxyIds },
          $or: [
            { currentUsage: { $in: [0, null] } },
            { currentUsage: { $exists: false } }
          ]
        },
        {
          $set: {
            maxUsage: 1,
            currentUsage: 0,
            isActive: true,
            status: 'available'
          }
        }
      );
      console.log(`Configured ${unsoldRes.modifiedCount} unsold residential/static proxies as PRIVATE (maxUsage: 1, currentUsage: 0).`);

      // D. For fb_marketplace: ensure maxUsage is at least 5 if unset
      const fbRes = await db.collection('proxies').updateMany(
        {
          category: 'fb_marketplace',
          $or: [{ maxUsage: { $exists: false } }, { maxUsage: null }, { maxUsage: { $lt: 1 } }]
        },
        {
          $set: { maxUsage: 5 }
        }
      );
      console.log(`Updated ${fbRes.modifiedCount} fb_marketplace proxies with default maxUsage.`);

      // E. Verify proxy inventory status
      const allProxies = await db.collection('proxies').find().toArray();
      console.log(`Current proxy inventory in [${dbName}]:`);
      for (const p of allProxies) {
        console.log(` - ${p.ip}:${p.port} [${p.category}] status=${p.status} active=${p.isActive} usage=${p.currentUsage}/${p.maxUsage}`);
      }

      // F. Ensure proxy_packages has the clean standard packages
      // Check if 5 ips package exists instead of 100 IPs
      const old5Ips = await db.collection('proxy_packages').findOne({ packageId: 'res-5-ips' });
      if (old5Ips) {
        console.log(`Replacing obsolete packageId res-5-ips with res-100-ips in [${dbName}]...`);
        await db.collection('proxy_packages').deleteOne({ _id: old5Ips._id });
        await db.collection('proxy_packages').insertOne({
          packageId: "res-100-ips",
          category: "residential",
          unitType: "ips",
          title: "100 IPs",
          displayQuantity: "100 IPs",
          packageLabel: "Regular Package",
          amount: 100,
          bonusAmount: 0,
          unitPriceUsd: 0.24,
          originalUnitPriceUsd: 0.24,
          totalUsd: 24,
          originalTotalUsd: 24,
          discountBadge: "",
          extraBonusLabel: "-",
          features: [
            "20M+ Residential IPs",
            "High Success Rate",
            "Regularly Updated Pool",
            "HTTP/SOCKS Protocols",
            "API Access"
          ],
          isPopular: false,
          isEnabled: true,
          sortOrder: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    console.log('\nMigration and sync finished successfully!');

  } catch (err) {
    console.error('Error during sync & migration:', err);
  } finally {
    await client.close();
  }
}

run();

