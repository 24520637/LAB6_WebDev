import { createHash } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../errors';

export const CLOUDINARY_TTL_SECONDS = 3600;

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const cloudinaryRequestSchema = z.strictObject({
  folder: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/).default('evidence-feed'),
}).optional();

export function signCloudinaryParams(
  params: { folder: string; timestamp: number },
  apiSecret: string,
): string {
  const payload = `folder=${params.folder}&timestamp=${params.timestamp}${apiSecret}`;
  return createHash('sha1').update(payload, 'utf8').digest('hex');
}

export function createCloudinarySignRouter(
  config?: CloudinaryConfig,
  nowSeconds: () => number = () => Math.round(Date.now() / 1000),
) {
  const router = Router();
  router.post('/sign-cloudinary', (req, res) => {
    if (!config) throw new HttpError(503, 'Cloudinary signing is not configured.');
    const parsed = cloudinaryRequestSchema.parse(req.body && Object.keys(req.body as object).length ? req.body : undefined);
    const folder = parsed?.folder ?? 'evidence-feed';
    const timestamp = nowSeconds();
    const signature = signCloudinaryParams({ folder, timestamp }, config.apiSecret);
    res.json({
      signature,
      timestamp,
      folder,
      apiKey: config.apiKey,
      cloudName: config.cloudName,
      ttl: CLOUDINARY_TTL_SECONDS,
    });
  });
  return router;
}
