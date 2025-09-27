
const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/finetune_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  // The WiredTiger storage engine is the default for MongoDB 3.2+,
  // so no explicit configuration is typically needed unless you want to override it.
  // If you need to specify it explicitly for older versions or specific setups, it would look something like:
  // serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
  // appName: 'FineTuneServer',
  // readPreference: 'primary',
  // writeConcern: { w: 'majority' },
  // retryReads: true,
  // retryWrites: true,
}).then(() => {
  console.log('Connected to MongoDB with WiredTiger storage engine');
}).catch(err => {
  console.error('Database connection error:', err);
});

module.exports = mongoose;
