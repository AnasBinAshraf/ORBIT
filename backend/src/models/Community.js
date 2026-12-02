import mongoose from 'mongoose';
import { generateInviteCode } from '../utils/inviteCode.js';

const communitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    icon: {
      type: String,
      default: '',
    },
    iconPublicId: {
      type: String,
      default: '',
      select: false,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
      default: generateInviteCode,
    },
    joinMode: {
      type: String,
      enum: ['open', 'approval'],
      default: 'open',
    },
        visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'private',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        delete ret.iconPublicId;
        return ret;
      },
    },
  }
);
communitySchema.index({ visibility: 1, _id: -1 });
const Community = mongoose.model('Community', communitySchema);

export default Community;