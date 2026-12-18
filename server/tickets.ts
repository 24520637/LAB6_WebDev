import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { imageMetadata, type ImageMetadata } from '../shared/media';
import { HttpError } from './errors';

const ticketSchema = imageMetadata.extend({
  id: z.uuid(),
  uid: z.string().min(1).max(128),
  exp: z.number().int(),
});

export function createTickets(secret: string, now = Date.now) {
  if (Buffer.byteLength(secret) < 32) throw new Error('The upload-ticket secret needs at least 32 bytes.');
  const mac = (body: string) => createHmac('sha256', secret).update(body).digest();
  return {
    issue(uid: string, metadata: ImageMetadata) {
      const id = randomUUID();
      const body = Buffer.from(JSON.stringify({ ...metadata, uid, id, exp: now() + 15 * 60_000 })).toString('base64url');
      return { id, ticket: body + '.' + mac(body).toString('base64url') };
    },
    verify(ticket: string, uid: string) {
      const [body, signature, extra] = ticket.split('.');
      const invalid = () => new HttpError(400, 'Invalid upload ticket.');
      if (!body || !signature || extra !== undefined || !/^[\w-]{43}$/.test(signature)) throw invalid();
      const provided = Buffer.from(signature, 'base64url');
      if (provided.length !== 32 || !timingSafeEqual(provided, mac(body))) throw invalid();
      const decoded = ticketSchema.parse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')));
      if (decoded.uid !== uid) throw new HttpError(403, 'This upload belongs to another account.');
      if (decoded.exp <= now()) throw new HttpError(410, 'This upload ticket has expired.');
      return decoded;
    },
  };
}
