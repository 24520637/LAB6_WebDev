import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import type { PostProps } from '../src/feed';

const postSchema = new Schema({
  uploadId: { type: String, required: true, immutable: true },
  authorUid: { type: String, required: true, maxlength: 128, immutable: true },
  author: { type: String, required: true, trim: true, maxlength: 80 },
  caption: { type: String, required: true, trim: true, maxlength: 500 },
  mediaUrl: { type: String, required: true, maxlength: 2048, immutable: true },
  verified: { type: Boolean, default: false },
}, { strict: 'throw', timestamps: true, bufferCommands: false });
postSchema.index({ uploadId: 1 }, { unique: true });
postSchema.index({ createdAt: -1, _id: -1 });
export const Post = model('Post', postSchema);

type RecordWithId = InferSchemaType<typeof postSchema> & { _id: Types.ObjectId };
type NewPost = Pick<RecordWithId, 'uploadId' | 'authorUid' | 'author' | 'caption' | 'mediaUrl'>;
export interface Posts {
  list(): Promise<PostProps[]>;
  findUpload(uploadId: string): Promise<PostProps | null>;
  create(post: NewPost): Promise<PostProps>;
  verify(id: string, verified: boolean): Promise<PostProps | null>;
}

function toPost(post: RecordWithId): PostProps {
  return {
    _id: post._id.toHexString(), author: post.author, caption: post.caption,
    imageUrl: post.mediaUrl, verified: post.verified, createdAt: post.createdAt.toISOString(),
  };
}

export const mongoPosts: Posts = {
  async list() {
    const posts = await Post.find().sort({ createdAt: -1, _id: -1 }).limit(100).lean();
    return posts.map(toPost);
  },
  async findUpload(uploadId) {
    const post = await Post.findOne({ uploadId }).lean();
    return post ? toPost(post) : null;
  },
  async create(data) {
    const { uploadId, ...metadata } = data;
    const now = new Date();
    const post = await Post.findOneAndUpdate({ uploadId }, {
      $setOnInsert: { ...metadata, createdAt: now, updatedAt: now },
    }, { upsert: true, new: true, runValidators: true, timestamps: false }).lean();
    if (!post) throw new Error('Post upsert returned no record.');
    return toPost(post);
  },
  async verify(id, verified) {
    const post = await Post.findByIdAndUpdate(id, { $set: { verified } }, { new: true, runValidators: true }).lean();
    return post ? toPost(post) : null;
  },
};
