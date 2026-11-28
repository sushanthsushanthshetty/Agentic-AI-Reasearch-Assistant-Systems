const mongoose = require('mongoose');
mongoose.connect('mongodb://127.0.0.1:27017/nexus-research', { serverSelectionTimeoutMS: 5000 })
  .then(() => { console.log('MONGO-OK'); process.exit(0); })
  .catch((e) => { console.log('MONGO-FAIL: ' + e.message); process.exit(1); });
