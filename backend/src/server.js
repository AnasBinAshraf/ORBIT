import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './sockets/index.js';

const server = http.createServer(app);
initSocket(server);

async function start() {
  try {
    await connectDB();
    server.listen(env.PORT, () => {
      console.log(`Orbit API running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

start();