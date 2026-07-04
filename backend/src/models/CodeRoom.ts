import mongoose, { Schema, Document } from 'mongoose';

export interface ICodeRoom extends Document {
  workspace: mongoose.Types.ObjectId;
  name: string;
  description: string;
  code: string;
  language: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CodeRoomSchema = new Schema<ICodeRoom>({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  code: { type: String, default: '' },
  language: { type: String, default: 'javascript' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

export const CodeRoom = mongoose.model<ICodeRoom>('CodeRoom', CodeRoomSchema);
export default CodeRoom;
