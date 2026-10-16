import mongoose from 'mongoose';

const { Schema } = mongoose;

// Only mentions for now. Add 'reply' and 'invite' here when we build them.
export const NOTIFICATION_TYPES = ['mention'];

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
    channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
    community: { type: Schema.Types.ObjectId, ref: 'Community', required: true },
    readAt: { type: Date, default: null },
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

// Notification list: newest first for one user
notificationSchema.index({ recipient: 1, createdAt: -1 });

// Unread count: only this user's unread rows
notificationSchema.index({ recipient: 1, readAt: 1 });

export default mongoose.model('Notification', notificationSchema);