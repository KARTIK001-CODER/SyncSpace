import mongoose, { Schema, Document } from 'mongoose';

export interface IReaction {
  user: mongoose.Types.ObjectId;
  emoji: string;
}

export interface IMessage extends Document {
  channel?: mongoose.Types.ObjectId;
  codeRoom?: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  attachments: string[];
  reactions: IReaction[];
  isPinned: boolean;
  isEdited: boolean;
  threadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>({
  channel: { type: Schema.Types.ObjectId, ref: 'Channel' },
  codeRoom: { type: Schema.Types.ObjectId, ref: 'CodeRoom' },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  attachments: [{ type: String }],
  reactions: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true }
  }],
  isPinned: { type: Boolean, default: false },
  isEdited: { type: Boolean, default: false },
  threadCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
export default Message;
