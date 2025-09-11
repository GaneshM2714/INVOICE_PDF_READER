import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const mongoUri = process.env.MONGODB_URI;

console.log("--- Database Connection Test ---");
console.log("Loaded URI from .env:", mongoUri ? "Found" : "NOT FOUND!");

if (!mongoUri) {
  console.error("❌ ERROR: MONGO_URI is not defined. Check your .env file name and location.");
  process.exit(1);
}

console.log("Attempting to connect...");

mongoose.connect(mongoUri)
  .then(() => {
    console.log("✅ SUCCESS: MongoDB connection was successful!");
    mongoose.connection.close();
  })
  .catch(err => {
    console.error("❌ FAILED: MongoDB connection failed.");
    console.error("Error Message:", err.message);
  });