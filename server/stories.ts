import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import type { StoryProps } from '../src/feed';

const storySchema = new Schema({
  authorUid: { type: String, required: true, maxlength: 128, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
}, { strict: 'throw', timestamps: true, bufferCommands: false });
storySchema.index({ createdAt: -1, _id: -1 });
export const Story = model('Story', storySchema);

type RecordWithId = InferSchemaType<typeof storySchema> & { _id: Types.ObjectId };
export type NewStory = Pick<RecordWithId, 'authorUid' | 'title'>;

export interface Stories {
  list(): Promise<StoryProps[]>;
  create(story: NewStory): Promise<StoryProps>;
}

function toStory(story: RecordWithId): StoryProps {
  return {
    _id: story._id.toHexString(),
    title: story.title,
    createdAt: story.createdAt.toISOString(),
  };
}

export const mongoStories: Stories = {
  async list() {
    const stories = await Story.find().sort({ createdAt: -1, _id: -1 }).limit(50).lean();
    return stories.map(toStory);
  },
  async create(data) {
    const created = await Story.create(data);
    return toStory(created.toObject());
  },
};

export const emptyStories: Stories = {
  async list() {
    return [];
  },
  async create() {
    throw new Error('Story storage is not configured.');
  },
};
