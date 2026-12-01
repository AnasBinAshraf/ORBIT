import mongoose from 'mongoose';

export const CHANNEL_TYPES = ['text', 'voice'];
export const CHANNEL_MIN_ROLES = ['member', 'moderator', 'admin'];

const channelSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 30,
      match: /^[a-z0-9-]+$/,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    type: {
      type: String,
      enum: CHANNEL_TYPES,
      default: 'text',
    },
    minRole: {
      type: String,
      enum: CHANNEL_MIN_ROLES,
      default: 'member',
    },
      announcementOnly: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

channelSchema.index({ community: 1, team: 1, name: 1 }, { unique: true });
channelSchema.index({ team: 1 });

const Channel = mongoose.model('Channel', channelSchema);

export default Channel;