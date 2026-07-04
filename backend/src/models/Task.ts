import mongoose, { Schema, Document } from 'mongoose';

export interface ITask extends Document {
  workspace: mongoose.Types.ObjectId;
  title: string;
  description: string;
  assignee?: mongoose.Types.ObjectId;
  dueDate?: Date;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  assignee: { type: Schema.Types.ObjectId, ref: 'User' },
  dueDate: { type: Date },
  status: { type: String, enum: ['todo', 'in_progress', 'review', 'done'], default: 'todo' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

export const Task = mongoose.model<ITask>('Task', TaskSchema);
export default Task;
