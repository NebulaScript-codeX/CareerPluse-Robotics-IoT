import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1']);

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 20000,
    heartbeatFrequencyMS: 10000,
    family: 4,
  });
  console.log(`MongoDB connected: database=${conn.connection.name}`);
  return conn;
}
