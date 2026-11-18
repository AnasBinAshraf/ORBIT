import mongoose from 'mongoose';
import { ROLES } from './CommunityMember.js';

const { Schema } = mongoose;

export const NOTIFICATION_TYPES = [
  'mention',
  'reply',
  'everyone',
  'dm_request',
  'join_request',
  'join_approved',
  'join_rejected',
  'banned',
  'unbanned',
  'kicked',
  'role_changed',
  'ownership_transferred',
  'task_done',
  'poll_created',
  'poll_closed',
  'schedule_created',
  'schedule_fixed',
];

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    channel: { type: Schema.Types.ObjectId, ref: 'Channel', default: null },
    community: { type: Schema.Types.ObjectId, ref: 'Community', default: null },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', default: null },
    role: { type: String, enum: ROLES, default: null },
    reason: { type: String, default: null },
    subject: { type: String, default: null },
    project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    team: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    readAt: { type: Date, default: null },
    handledAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });
notificationSchema.index({ community: 1 });

export default mongoose.model('Notification', notificationSchema);