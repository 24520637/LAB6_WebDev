import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { CopyObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { ImageMetadata, ImageType, UploadGrant } from '../shared/media';
import { HttpError } from './errors';

const stagingKey = (id: string) => 'incoming/' + id;
const publishedKey = (id: string) => 'posts/' + id;
const immutableCache = 'public, max-age=31536000, immutable';

export function assertImageSignature(bytes: Uint8Array, mime: ImageType) {
  const header = Buffer.from(bytes.subarray(0, 12));
  const jpeg = header.subarray(0, 3).toString('hex') === 'ffd8ff';
  const png = header.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const webp = header.length === 12 && header.subarray(0, 4).toString() === 'RIFF'
    && header.subarray(8, 12).toString() === 'WEBP';
  if (!(mime === 'image/jpeg' ? jpeg : mime === 'image/png' ? png : webp)) {
    throw new HttpError(415, 'The file signature does not match the selected image type.');
  }
}

export interface MediaStorage {
  sign(id: string, metadata: ImageMetadata): Promise<Omit<UploadGrant, 'ticket'>>;
  mediaUrl(id: string): string;
  publish(id: string, metadata: ImageMetadata): Promise<void>;
  putAvatar(bytes: Buffer, mime: ImageType): Promise<string>;
}

export function createR2Storage(client: S3Client, stagingBucket: string, mediaBucket: string, cdnBase: string): MediaStorage {
  if (stagingBucket === mediaBucket) throw new Error('Use separate staging and CDN buckets.');
  const base = cdnBase.replace(/\/$/, '');
  const mediaUrl = (id: string) => base + '/' + publishedKey(id);
  return {
    mediaUrl,
    async sign(id, { mime, bytes }) {
      const command = new PutObjectCommand({
        Bucket: stagingBucket,
        Key: stagingKey(id),
        ContentType: mime,
        ContentLength: bytes,
        IfNoneMatch: '*',
      });
      const uploadUrl = await getSignedUrl(client, command, {
        expiresIn: 120,
        signableHeaders: new Set(['content-type', 'content-length', 'if-none-match']),
      });
      return { uploadUrl, mediaUrl: mediaUrl(id), headers: { 'Content-Type': mime, 'If-None-Match': '*' } };
    },
    async publish(id, { mime, bytes }) {
      const key = stagingKey(id);
      const signal = AbortSignal.timeout(10_000);
      const info = await client.send(new HeadObjectCommand({ Bucket: stagingBucket, Key: key }), { abortSignal: signal })
        .catch((error: unknown) => {
          if (error instanceof Error && ['NotFound', 'NoSuchKey'].includes(error.name)) {
            throw new HttpError(409, 'Upload the image before publishing.');
          }
          throw error;
        });
      if (info.ContentLength !== bytes || info.ContentType !== mime || !info.ETag) {
        throw new HttpError(400, 'The stored image does not match its upload ticket.');
      }
      const prefix = await client.send(new GetObjectCommand({
        Bucket: stagingBucket, Key: key, Range: 'bytes=0-11', IfMatch: info.ETag,
      }), { abortSignal: signal });
      if (prefix.$metadata.httpStatusCode !== 206 || !prefix.Body || !prefix.ContentLength || prefix.ContentLength > 12) {
        if (prefix.Body instanceof Readable) prefix.Body.destroy();
        throw new Error('Storage did not return a bounded image prefix.');
      }
      assertImageSignature(await prefix.Body.transformToByteArray(), mime);
      await client.send(new CopyObjectCommand({
        Bucket: mediaBucket,
        Key: publishedKey(id),
        CopySource: stagingBucket + '/' + key,
        CopySourceIfMatch: info.ETag,
        MetadataDirective: 'REPLACE',
        ContentType: mime,
        CacheControl: immutableCache,
      }), { abortSignal: signal });
    },
    async putAvatar(bytes, mime) {
      assertImageSignature(bytes, mime);
      const key = 'avatars/' + randomUUID();
      await client.send(new PutObjectCommand({
        Bucket: mediaBucket, Key: key, Body: bytes, ContentType: mime,
        IfNoneMatch: '*', CacheControl: immutableCache,
      }), { abortSignal: AbortSignal.timeout(10_000) });
      return base + '/' + key;
    },
  };
}
