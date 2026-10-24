import { createPoll, votePoll, closePoll } from '../services/poll.service.js';
import { emitMessageNew } from '../sockets/message.events.js';
import { emitPollUpdated } from '../sockets/poll.events.js';
import { emitChannelActivity } from '../sockets/unread.events.js';
import { publishPollNotifications } from '../sockets/notification.events.js';

export async function create(req, res) {
  const message = await createPoll(req.channel, req.user.id, req.body);

  emitMessageNew(message);
  emitChannelActivity(req.channel, req.user.id);
  publishPollNotifications(
    'poll_created',
    req.channel,
    message._id,
    req.user.id,
    req.body.question,
  );
  res.status(201).json({ message });
}

export async function vote(req, res) {
  const { messageId } = req.params;
  const { poll, myVotes } = await votePoll(req.channel, messageId, req.user.id, req.body.options);

  emitPollUpdated(req.channel._id, messageId, poll);
  res.json({ poll: { ...poll, myVotes } });
}

export async function close(req, res) {
  const { messageId } = req.params;
  const { poll, myVotes } = await closePoll(req.channel, messageId, req.user.id);

  emitPollUpdated(req.channel._id, messageId, poll);
  publishPollNotifications('poll_closed', req.channel, messageId, req.user.id, poll.question);
  res.json({ poll: { ...poll, myVotes } });
}