import cron from 'node-cron';
import { processDueRecurringTransactions } from '../services/recurringService.js';
import { logger } from '../utils/logger.js';

let scheduledTask = null;

export function startRecurringJob() {
  if (scheduledTask) return scheduledTask;

  // Run every day at 00:15 AM IST (18:45 UTC previous day) — idempotent
  scheduledTask = cron.schedule(
    '15 0 * * *',
    async () => {
      try {
        const result = await processDueRecurringTransactions();
        logger.info('Recurring transaction job completed', result);
      } catch (err) {
        logger.error('Recurring transaction job failed', { message: err.message });
      }
    },
    { timezone: 'Asia/Kolkata' }
  );

  logger.info('Scheduled daily recurring transaction processor (00:15 IST)');
  return scheduledTask;
}

export function stopRecurringJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
