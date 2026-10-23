import mongoose from 'mongoose';

export const TEAM_ROLES = ['leader', 'moderator', 'member'];

const teamMemberSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: TEAM_ROLES,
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
  },
);

teamMemberSchema.index({ team: 1, user: 1 }, { unique: true });
teamMemberSchema.index({ community: 1, user: 1 });
teamMemberSchema.index(
  { team: 1 },
  { unique: true, partialFilterExpression: { role: 'leader' } },
);

const TeamMember = mongoose.model('TeamMember', teamMemberSchema);

export default TeamMember;