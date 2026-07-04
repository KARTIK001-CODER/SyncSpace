import mongoose, { Schema, Document } from 'mongoose';
import { IReaction } from './Message';

export interface IDirectMessage extends Document {
  sender: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  content: string;
  attachments: string[];
  reactions: IReaction[];
  isPinned: boolean;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DirectMessageSchema = new Schema<IDirectMessage>({
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  attachments: [{ type: String }],
  reactions: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true }
  }],
  isPinned: { type: Boolean, default: false },
  isEdited: { type: Boolean, default: false }
}, {
  timestamps: true
});

export const DirectMessage = mongoose.model<IDirectMessage>('DirectMessage', DirectMessageSchema);
export default DirectMessage;
