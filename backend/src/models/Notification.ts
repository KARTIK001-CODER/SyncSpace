import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  type: 'mention' | 'reply' | 'invite' | 'announcement';
  workspace?: mongoose.Types.ObjectId;
  channel?: mongoose.Types.ObjectId;
  message?: mongoose.Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['mention', 'reply', 'invite', 'announcement'], required: true },
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
  channel: { type: Schema.Types.ObjectId, ref: 'Channel' },
  message: { type: Schema.Types.ObjectId, ref: 'Message' },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
export default Notification;
