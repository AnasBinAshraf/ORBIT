import mongoose from 'mongoose';
import { MAX_CELLS } from './Schedule.js';

const { Schema } = mongoose;

const scheduleResponseSchema = new Schema(
  {
    schedule: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    cells: {
      type: [Number],
      validate: {
        validator: (cells) => cells.length > 0 && cells.length <= MAX_CELLS,
        message: 'A response needs at least one slot',
      },
    },
  },
  { timestamps: true },
);

scheduleResponseSchema.index({ schedule: 1, user: 1 }, { unique: true });

export default mongoose.model('ScheduleResponse', scheduleResponseSchema);