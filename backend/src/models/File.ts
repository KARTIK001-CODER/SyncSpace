import mongoose, { Schema, Document } from 'mongoose';

export interface IFile extends Document {
  workspace: mongoose.Types.ObjectId;
  channel?: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  filename: string;
  mimetype: string;
  size: number;
  url: string;
  createdAt: Date;
}

const FileSchema = new Schema<IFile>({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  channel: { type: Schema.Types.ObjectId, ref: 'Channel' },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  filename: { type: String, required: true },
  mimetype: { type: String, required: true },
  size: { type: Number, required: true },
  url: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export const FileModel = mongoose.model<IFile>('File', FileSchema);
export default FileModel;
