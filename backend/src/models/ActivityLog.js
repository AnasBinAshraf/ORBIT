import mongoose from 'mongoose';

export const ACTIVITY_TYPES = [
  'member_joined',
  'member_left',
  'role_changed',
  'ownership_transferred',
  'channel_created',
  'channel_deleted',
  'member_kicked',
  'member_banned',
  'member_unbanned',
];

const personSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: { type: String, required: true },
    displayName: { type: String, default: '' },
  },
  { _id: false },
);

const activityLogSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },
    actor: { type: personSchema, required: true },
    target: { type: personSchema, default: undefined },
    meta: { type: Map, of: String, default: undefined },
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

activityLogSchema.index({ community: 1, _id: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;