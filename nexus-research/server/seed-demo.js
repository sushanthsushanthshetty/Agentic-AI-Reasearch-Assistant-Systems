const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User.model');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexus-research');
  const email = 'demo@nexus.local';
  let user = await User.findOne({ email });
  if (!user) {
    user = new User({ name: 'Demo Researcher', email, password: 'NexusDemo123!', role: 'student' });
    await user.save();
    console.log('DEMO-CREATED ' + email + ' / NexusDemo123!');
  } else {
    user.password = 'NexusDemo123!';
    await user.save();
    console.log('DEMO-RESET ' + email + ' / NexusDemo123!');
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
