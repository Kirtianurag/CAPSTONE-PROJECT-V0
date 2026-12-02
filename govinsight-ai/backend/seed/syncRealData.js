/**
 * GovInsight AI — Live Government & Public Infrastructure Sync CLI
 * Fetches real India projects from World Bank Open API & optional data.gov.in OGD API,
 * scores each project via AI Risk Service, and upserts into MongoDB.
 * Usage: node seed/syncRealData.js
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { syncLiveGovData } = require('../services/govDataSyncService');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/govinsight';

async function run() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB. Syncing live public infrastructure datasets...');
    const summary = await syncLiveGovData({ source: 'all', limit: 18 });
    console.log('Sync complete:', JSON.stringify(summary, null, 2));
  } catch (err) {
    console.error('Live sync error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
