import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

export async function logAudit({
  userId = null,
  action,
  entityType = '',
  entityId = '',
  metadata = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      userId,
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      metadata,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: (req?.headers?.['user-agent'] || '').slice(0, 300),
    });
  } catch (err) {
    logger.warn('Audit log write failed', { action, message: err.message });
  }
}
