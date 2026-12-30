import { z } from 'zod';

export const maxImageBytes = 5 * 1024 * 1024;
export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const imageTypeSchema = z.enum(imageTypes);
export type ImageType = z.infer<typeof imageTypeSchema>;
export const imageMetadata = z.strictObject({
  mime: imageTypeSchema,
  bytes: z.number().int().min(1).max(maxImageBytes),
});
export type ImageMetadata = z.infer<typeof imageMetadata>;

export const mediaUrlSchema = z.url({ protocol: /^https$/ }).max(2048);
export const captionSchema = z.string().trim().min(1).max(500);
export const storyTitleSchema = z.string().trim().min(1).max(140);
export const storyInputSchema = z.strictObject({ title: storyTitleSchema });
export const finalizationSchema = z.strictObject({
  caption: captionSchema,
  mediaUrl: mediaUrlSchema,
  ticket: z.string().min(1).max(2048),
});

export const uploadGrantSchema = z.strictObject({
  uploadUrl: z.url({ protocol: /^https$/, hostname: /\.r2\.cloudflarestorage\.com$/ }),
  headers: z.strictObject({
    'Content-Type': imageTypeSchema,
    'If-None-Match': z.literal('*'),
  }),
  mediaUrl: mediaUrlSchema,
  ticket: z.string().min(1).max(2048),
});
export type UploadGrant = z.infer<typeof uploadGrantSchema>;
