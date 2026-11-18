import mongoose from 'mongoose';

export const ROLES = ['owner', 'admin', 'moderator', 'member'];

const communityMemberSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'member',
    },
        // channelId -> id of the last message this member has actually looked at there.
    // Separate from lastRead, which also moves when the channel is merely left.
    receipts: {
      type: Map,
      of: mongoose.Schema.Types.ObjectId,
      default: {},
    },
        // channelId -> id of the last message this member has seen there.
    lastRead: {
      type: Map,
      of: mongoose.Schema.Types.ObjectId,
      default: {},
    },
  },
  {
    timestamps: { createdAt: 'joinedAt', updatedAt: false },
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        delete ret.lastRead;
        return ret;
      },
    },
  }
);

communityMemberSchema.index({ community: 1, user: 1 }, { unique: true });

communityMemberSchema.index(
  { community: 1 },
  { unique: true, partialFilterExpression: { role: 'owner' } },
);

const CommunityMember = mongoose.model('CommunityMember', communityMemberSchema);

export default CommunityMember;