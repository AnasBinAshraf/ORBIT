import mongoose from 'mongoose';

const receiptSchema = new mongoose.Schema(
  {
    message: { type: mongoose.Schema.Types.ObjectId, required: true },
    at: { type: Date, required: true },
  },
  { _id: false },
);

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      validate: {
        validator: (value) => value.length === 2,
        message: 'A conversation needs exactly two participants',
      },
    },
    pairKey: { type: String, unique: true, sparse: true },
    status: { type: String, enum: ['active', 'pending'], default: 'active' },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastMessageAt: { type: Date, default: Date.now },
    lastRead: { type: Map, of: mongoose.Schema.Types.ObjectId, default: {} },
    receipts: { type: Map, of: receiptSchema, default: {} },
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

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;