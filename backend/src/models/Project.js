import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['active', 'archived'];

const projectSchema = new mongoose.Schema(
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
      minlength: 2,
      maxlength: 60,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'active',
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

projectSchema.index({ community: 1, status: 1, createdAt: -1 });
projectSchema.index({ team: 1, status: 1, createdAt: -1 });
const Project = mongoose.model('Project', projectSchema);

export default Project;