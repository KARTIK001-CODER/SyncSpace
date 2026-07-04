import mongoose, { Schema, Document } from 'mongoose';

export interface IInvitation extends Document {
  workspace: mongoose.Types.ObjectId;
  email: string;
  invitedBy: mongoose.Types.ObjectId;
  status: 'pending' | 'accepted' | 'rejected';
  token: string;
  expiresAt: Date;
}

const InvitationSchema = new Schema<IInvitation>({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true }
}, {
  timestamps: true
});

export const Invitation = mongoose.model<IInvitation>('Invitation', InvitationSchema);
export default Invitation;
