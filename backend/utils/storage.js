import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { logger } from './logger.js';

if (env.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export async function uploadReceipt(file, userId) {
  if (!file) return null;

  if (env.cloudinary.enabled) {
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `pennywise/${userId}/receipts`,
            resource_type: file.mimetype === 'application/pdf' ? 'raw' : 'image',
          },
          (error, res) => (error ? reject(error) : resolve(res))
        );
        stream.end(file.buffer);
      });
      return {
        url: result.secure_url,
        publicId: result.public_id,
        storage: 'cloudinary',
      };
    } catch (err) {
      logger.error('Cloudinary upload failed, falling back to local storage', {
        message: err.message,
      });
    }
  }

  // Local safe fallback storage
  await fs.mkdir(env.uploadsDir, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.bin';
  const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const fullPath = path.join(env.uploadsDir, safeName);
  await fs.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${safeName}`,
    publicId: safeName,
    storage: 'local',
  };
}

export async function deleteReceipt(publicId) {
  if (!publicId) return;
  if (env.cloudinary.enabled && publicId.includes('/')) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      logger.warn('Failed to delete Cloudinary receipt', { message: err.message });
    }
    return;
  }
  const safeBase = path.basename(publicId);
  const fullPath = path.join(env.uploadsDir, safeBase);
  try {
    await fs.unlink(fullPath);
  } catch {
    // ignore if missing
  }
}
