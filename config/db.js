const mongoose = require('mongoose');
module.exports = async () => {
  try { await mongoose.connect(process.env.MONGODB_URI); await mongoose.syncIndexes(); console.log('MongoDB connected'); }
  catch (e) { console.error('MongoDB connection failed:', e.message); process.exit(1); }
};
