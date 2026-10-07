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
  },
  {
    timestamps: { createdAt: 'joinedAt', updatedAt: false },
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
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