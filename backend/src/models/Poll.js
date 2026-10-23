import mongoose from 'mongoose';

const { Schema } = mongoose;

export const MAX_QUESTION_LENGTH = 300;
export const MAX_OPTION_LENGTH = 100;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 10;
export const MIN_DURATION_MS = 5 * 60 * 1000;
export const MAX_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

const pollSchema = new Schema(
  {
    community: { type: Schema.Types.ObjectId, ref: 'Community', required: true },
    channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    question: { type: String, trim: true, required: true, maxlength: MAX_QUESTION_LENGTH },
    options: {
      type: [
        {
          text: { type: String, trim: true, required: true, maxlength: MAX_OPTION_LENGTH },
        },
      ],
      validate: {
        validator: (options) => options.length >= MIN_OPTIONS && options.length <= MAX_OPTIONS,
        message: `A poll needs between ${MIN_OPTIONS} and ${MAX_OPTIONS} options`,
      },
    },
    allowMultiple: { type: Boolean, default: false },
    anonymous: { type: Boolean, default: false },
    closesAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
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

pollSchema.index({ channel: 1 });
pollSchema.index({ community: 1 });

export default mongoose.model('Poll', pollSchema);