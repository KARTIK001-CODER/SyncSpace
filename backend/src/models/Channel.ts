import mongoose, { Schema, Document } from 'mongoose';

export interface IChannel extends Document {
  workspace: mongoose.Types.ObjectId;
  name: string;
  description: string;
  type: 'public' | 'private' | 'read-only';
  createdAt: Date;
  updatedAt: Date;
}

const ChannelSchema = new Schema<IChannel>({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  name: { type: String, required: true, trim: true, lowercase: true },
  description: { type: String, default: '' },
  type: { type: String, enum: ['public', 'private', 'read-only'], default: 'public' }
}, {
  timestamps: true
});

export const Channel = mongoose.model<IChannel>('Channel', ChannelSchema);
export default Channel;
