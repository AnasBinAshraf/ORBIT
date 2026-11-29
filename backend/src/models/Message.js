import mongoose from 'mongoose';

export const MAX_MESSAGE_LENGTH = 2000;
export const EDIT_WINDOW_MS = 15 * 60 * 1000;
export const MAX_VOICE_SECONDS = 10 * 60;
export const WAVEFORM_BARS = 40;
export const ALLOWED_REACTIONS = ['👍', '👎', '❤️', '😂', '😮', '😢', '🔥', '🎉', '👀', '🙏', '💯', '🚀'];

const messageSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
    },
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Channel',
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      trim: true,
      maxlength: MAX_MESSAGE_LENGTH,
      default: '',
    },
    attachments: {
      type: [
        {
          _id: false,
          url: { type: String, required: true },
          publicId: { type: String, required: true },
          fileName: { type: String, required: true },
          mimeType: { type: String, required: true },
          size: { type: Number, required: true },
          kind: { type: String, enum: ['image', 'pdf', 'audio'], required: true },
          duration: { type: Number, min: 0 },
          waveform: { type: [Number], default: undefined },
        },
      ],
      default: [],
    },

    reactions: {
      type: [
        {
          _id: false,
          emoji: { type: String, enum: ALLOWED_REACTIONS, required: true },
          users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        },
      ],
      default: [],
    },

        // Community members named with @username. Resolved by the server, never trusted from the client.
    mentions: {
      type: [
        {
          _id: false,
          user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
          username: { type: String, required: true },
        },
      ],
      default: [],
    },
    mentionsAll: {
      type: Boolean,
      default: false,
    },

    kind: {
      type: String,
      enum: ['text', 'poll', 'schedule'],
      default: 'text',
    },
    poll: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Poll',
      default: null,
    },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      default: null,
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },

    editedAt: {
      type: Date,
      default: null,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    deletedByName: {
      type: String,
      default: null,
    },

    hiddenBy: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      select: false,
    },

    hiddenFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      select: false,
    },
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

// A message lives in exactly one place: a channel (with its community) or a conversation.
messageSchema.pre('validate', function () {
  const inChannel = Boolean(this.channel);
  const inConversation = Boolean(this.conversation);

  if (inChannel === inConversation) {
    throw new Error('A message must belong to either a channel or a conversation');
  }

  if (inChannel && !this.community) {
    throw new Error('A channel message needs a community');
  }

  if (!this.deletedAt && !this.content && this.attachments.length === 0) {
    throw new Error('A message needs text or an attachment');
  }

  
  if (this.kind === 'poll' && (!this.poll || !inChannel)) {
    throw new Error('A poll message needs a poll and a channel');
  }

  if (this.kind === 'schedule' && (!this.schedule || !inChannel)) {
    throw new Error('A schedule message needs a schedule and a channel');
  }

});

messageSchema.index({ channel: 1, _id: -1 });
messageSchema.index({ community: 1 });
messageSchema.index({ community: 1, content: 'text' });
messageSchema.index(
  { conversation: 1, _id: -1 },
  { partialFilterExpression: { conversation: { $exists: true } } },
);

const Message = mongoose.model('Message', messageSchema);

export default Message;