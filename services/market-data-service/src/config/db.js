import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stockexchange';
  await mongoose.connect(uri);
  console.log('[MarketData] MongoDB connected');
};
