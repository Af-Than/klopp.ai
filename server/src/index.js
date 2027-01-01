import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDB(env.MONGODB_URI);
    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`KLOPP server listening on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
