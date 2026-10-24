import mongoose from 'mongoose';

const { Schema } = mongoose;

export const SCHEDULE_MODES = ['time', 'day'];
export const SLOT_MINUTES = [15, 30];
export const MAX_TITLE_LENGTH = 100;
export const MAX_DAYS = 14;
export const MIN_LENGTH_MINUTES = 15;
export const MAX_LENGTH_MINUTES = 8 * 60;
export const MAX_DAY_MS = 25 * 60 * 60 * 1000;
export const MAX_LEAD_MS = 60 * 24 * 60 * 60 * 1000;
export const MAX_CELLS = MAX_DAYS * 100;

const scheduleSchema = new Schema(
  {
    community: { type: Schema.Types.ObjectId, ref: 'Community', required: true },
    channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, trim: true, required: true, maxlength: MAX_TITLE_LENGTH },
    mode: { type: String, enum: SCHEDULE_MODES, required: true },
    days: {
      type: [
        {
          _id: false,
          start: { type: Date, required: true },
          end: { type: Date, required: true },
        },
      ],
      validate: {
        validator: (days) => days.length >= 1 && days.length <= MAX_DAYS,
        message: `A schedule needs between 1 and ${MAX_DAYS} days`,
      },
    },
    slotMinutes: { type: Number, enum: SLOT_MINUTES, default: null },
    lengthMinutes: {
      type: Number,
      min: MIN_LENGTH_MINUTES,
      max: MAX_LENGTH_MINUTES,
      default: null,
    },
    fixedStart: { type: Date, default: null },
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

scheduleSchema.pre('validate', function () {
  if (this.mode === 'time' && (!this.slotMinutes || !this.lengthMinutes)) {
    throw new Error('A time schedule needs a slot size and a meeting length');
  }
});

scheduleSchema.index({ channel: 1 });
scheduleSchema.index({ community: 1 });

export default mongoose.model('Schedule', scheduleSchema);