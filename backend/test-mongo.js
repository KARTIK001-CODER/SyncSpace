// Uses .env MONGODB_URI or falls back to localhost
require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/syncspace";

async function testConnection() {
  console.log("Attempting to connect to MongoDB...");
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log("SUCCESS! Connected to MongoDB Atlas.");
    process.exit(0);
  } catch (err) {
    console.error("FAILED to connect:", err.message);
    if (err.name === 'MongoServerSelectionError') {
      console.error("\nThis usually means your current IP address is not whitelisted in the MongoDB Atlas Network Access panel.");
    }
    process.exit(1);
  }
}

testConnection();
