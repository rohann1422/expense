import { env, validateEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { startRecurringJob, stopRecurringJob } from './jobs/recurringJob.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  try {
    validateEnv();
    await connectDB(env.mongodbUri);

    const app = createApp();
    const server = app.listen(env.port, () => {
      logger.info(`PennyWise API listening on http://localhost:${env.port}`, {
        env: env.nodeEnv,
        clientUrl: env.clientUrl,
        aiEnabled: env.ai.enabled,
        cloudinaryEnabled: env.cloudinary.enabled,
        smtpEnabled: env.smtp.enabled,
      });
    });

    if (env.enableRecurringCron) {
      startRecurringJob();
    }

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      stopRecurringJob();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.error('Fatal startup error', { message: err.message });
    process.exit(1);
  }
}

bootstrap();
