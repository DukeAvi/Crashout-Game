/* eslint-env node */
import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crashout', {
    });

    console.log(`-> MongoDB Connected: ${conn.connection.host}`);
    
    mongoose.connection.on('error', (err) => {
      console.error('ERROR: MongoDB connection failed:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('-- MongoDB disconnected');
    });

    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('-- MongoDB connection closed');
      process.exit(0);
    });

  } catch (error) {
    console.error('ERROR: MongoDB connect failed:', error);
    process.exit(1);
  }
};

export default connectDB;
