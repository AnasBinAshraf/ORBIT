import mongoose from 'mongoose';

const { Schema } = mongoose;

const pollVoteSchema = new Schema(
  {
    poll: { type: Schema.Types.ObjectId, ref: 'Poll', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    options: {
      type: [Schema.Types.ObjectId],
      validate: {
        validator: (options) => options.length > 0,
        message: 'A vote needs at least one option',
      },
    },
  },
  { timestamps: true },
);

pollVoteSchema.index({ poll: 1, user: 1 }, { unique: true });

export default mongoose.model('PollVote', pollVoteSchema);