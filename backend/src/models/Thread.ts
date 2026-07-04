import mongoose, { Schema, Document } from 'mongoose';
import { IReaction } from './Message';

export interface IThread extends Document {
  parentMessage: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  attachments: string[];
  reactions: IReaction[];
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ThreadSchema = new Schema<IThread>({
  parentMessage: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  attachments: [{ type: String }],
  reactions: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true }
  }],
  isEdited: { type: Boolean, default: false }
}, {
  timestamps: true
});

export const Thread = mongoose.model<IThread>('Thread', ThreadSchema);
export default Thread;
