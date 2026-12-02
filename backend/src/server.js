require('dotenv').config();
const dns = require('node:dns');
const mongoose = require('mongoose');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/deadline_conflict_detector';

async function connectWithDnsFallback(uri) {
  try {
    await mongoose.connect(uri);
  } catch (err) {
    if (err && (err.syscall === 'querySrv' || err.code === 'ECONNREFUSED')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri);
    } else {
      throw err;
    }
  }
}

async function start() {
  try {
    await connectWithDnsFallback(MONGODB_URI);
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
