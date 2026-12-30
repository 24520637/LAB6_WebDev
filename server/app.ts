import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { finalizationSchema, imageMetadata, imageTypeSchema, storyInputSchema } from '../shared/media';
import { HttpError } from './errors';
import type { Posts } from './posts';
import { noopRealtime, type RealtimePublisher } from './realtime';
import { createCloudinarySignRouter, type CloudinaryConfig } from './routes/cloudinarySign';
import { assertImageSignature, type MediaStorage } from './storage';
import { emptyStories, type Stories } from './stories';
import type { createTickets } from './tickets';

type Viewer = { uid: string; name?: string; moderator?: boolean };
interface Services {
  verifyToken(token: string): Promise<Viewer>;
  storage: MediaStorage;
  posts: Posts;
  stories?: Stories;
  realtime?: RealtimePublisher;
  cloudinary?: CloudinaryConfig;
  cloudinaryClock?: () => number;
  tickets: ReturnType<typeof createTickets>;
  browserOrigin: string;
}
const verificationSchema = z.strictObject({ verified: z.boolean() });
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const avatarLimit = 256 * 1024;
const parseAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: avatarLimit, files: 1, fields: 0, parts: 2, headerPairs: 32 },
}).single('avatar');

export function createApi({
  verifyToken, storage, posts, stories = emptyStories, realtime = noopRealtime, cloudinary, cloudinaryClock, tickets, browserOrigin,
}: Services) {
  const app = express();
  app.disable('x-powered-by');
  const router = express.Router();
  const json = express.json({ limit: '8kb' });
  let activeAvatars = 0;

  app.use((req, res, next) => {
    const origin = req.get('Origin');
    res.vary('Origin');
    res.set('X-Content-Type-Options', 'nosniff');
    if (origin && origin !== browserOrigin) throw new HttpError(403, 'This browser origin is not allowed.');
    if (origin) res.set('Access-Control-Allow-Origin', origin);
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.sendStatus(204);
      return;
    }
    next();
  });

  router.get('/posts', async (_req, res) => {
    const [feedPosts, feedStories] = await Promise.all([posts.list(), stories.list()]);
    res.json({ posts: feedPosts, stories: feedStories });
  });

  router.use(async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1];
    if (!token) throw new HttpError(401, 'A valid Firebase ID token is required.');
    try {
      res.locals.viewer = await verifyToken(token);
    } catch {
      throw new HttpError(401, 'A valid Firebase ID token is required.');
    }
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.post('/media/sign', json, async (req, res: Response<unknown, { viewer: Viewer }>) => {
    const metadata = imageMetadata.parse(req.body);
    const { id, ticket } = tickets.issue(res.locals.viewer.uid, metadata);
    res.json({ ...await storage.sign(id, metadata), ticket });
  });
  router.use('/media', json, createCloudinarySignRouter(cloudinary, cloudinaryClock));

  router.post('/posts', json, async (req, res: Response<unknown, { viewer: Viewer }>) => {
    const { caption, mediaUrl, ticket } = finalizationSchema.parse(req.body);
    const viewer = res.locals.viewer;
    const claim = tickets.verify(ticket, viewer.uid);
    if (mediaUrl !== storage.mediaUrl(claim.id)) throw new HttpError(400, 'Invalid media URL.');
    const existing = await posts.findUpload(claim.id);
    if (existing) {
      res.json(existing);
      return;
    }
    await storage.publish(claim.id, claim);
    const author = viewer.name?.trim().slice(0, 80) || 'Community member';
    const saved = await posts.create({ uploadId: claim.id, authorUid: viewer.uid, author, caption, mediaUrl });
    await realtime.publishPostCreated(saved).catch(() => {});
    res.status(201).json(saved);
  });

  router.post('/stories', json, async (req, res: Response<unknown, { viewer: Viewer }>) => {
    if (res.locals.viewer.moderator !== true) throw new HttpError(403, 'Moderator access is required.');
    const { title } = storyInputSchema.parse(req.body);
    const saved = await stories.create({ authorUid: res.locals.viewer.uid, title });
    await realtime.publishStoryCreated(saved).catch(() => {});
    res.status(201).json(saved);
  });

  router.patch('/posts/:id/verification', json, async (req, res: Response<unknown, { viewer: Viewer }>) => {
    if (res.locals.viewer.moderator !== true) throw new HttpError(403, 'Moderator access is required.');
    const { verified } = verificationSchema.parse(req.body);
    const post = await posts.verify(objectId.parse(req.params.id), verified);
    if (!post) throw new HttpError(404, 'Post not found.');
    await realtime.publishPostUpdated(post).catch(() => {});
    res.json(post);
  });

  router.post('/media/avatar', async (req: Request, res: Response) => {
    if (!req.is('multipart/form-data')) throw new HttpError(415, 'Use multipart form data for an avatar.');
    if (activeAvatars >= 4) throw new HttpError(503, 'Avatar uploads are busy. Try again.');
    activeAvatars += 1;
    try {
      await new Promise<void>((resolve, reject) => {
        parseAvatar(req, res, (error: unknown) => {
          if (!error) resolve();
          else reject(error instanceof multer.MulterError ? error : new HttpError(400, 'Malformed avatar form data.'));
        });
      });
      if (!req.file?.size) throw new HttpError(400, 'Select an avatar image.');
      const mime = imageTypeSchema.safeParse(req.file.mimetype);
      if (!mime.success) throw new HttpError(415, 'Select a JPEG, PNG, or WebP avatar.');
      assertImageSignature(req.file.buffer, mime.data);
      res.status(201).json({ mediaUrl: await storage.putAvatar(req.file.buffer, mime.data) });
    } finally {
      activeAvatars -= 1;
    }
  });

  const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid request data.' });
      return;
    }
    if (error instanceof multer.MulterError) {
      res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: 'Avatar upload limit exceeded.' });
      return;
    }
    if (error instanceof Error && 'type' in error) {
      if (error.type === 'entity.too.large') {
        res.status(413).json({ error: 'Request exceeds the JSON limit.' });
        return;
      }
      if (error.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'Malformed JSON.' });
        return;
      }
    }
    res.status(500).json({ error: 'The service could not complete the request.' });
  };
  app.use('/api/v2', router);
  app.use(handleError);
  return app;
}
