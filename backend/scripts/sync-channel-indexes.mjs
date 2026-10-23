import mongoose from 'mongoose';
import Channel from '../src/models/Channel.js';

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not set. Run this from backend/ with --env-file=.env');
  process.exit(1);
}

const listIndexes = async () => (await Channel.collection.indexes()).map((index) => index.name);

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('before:', await listIndexes());
  await Channel.syncIndexes();
  console.log('after: ', await listIndexes());
} finally {
  await mongoose.disconnect();
}