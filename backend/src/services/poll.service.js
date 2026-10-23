import mongoose from 'mongoose';
import Message from '../models/Message.js';
import Poll from '../models/Poll.js';
import PollVote from '../models/PollVote.js';
import ApiError from '../utils/ApiError.js';
import { toMessageResponse } from './message.service.js';

const AUTHOR_FIELDS = 'username displayName avatar';

function isClosed(poll) {
  return Boolean(poll.closedAt) || Boolean(poll.closesAt && poll.closesAt <= new Date());
}

function groupVotes(votes) {
  const grouped = new Map();

  for (const vote of votes) {
    const key = String(vote.poll);

    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(vote);
  }

  return grouped;
}

function toPollResponse(poll, votes) {
  const chosenBy = new Map(poll.options.map((option) => [String(option._id), []]));

  for (const vote of votes) {
    for (const optionId of vote.options) {
      chosenBy.get(String(optionId))?.push(String(vote.user));
    }
  }

  return {
    _id: String(poll._id),
    question: poll.question,
    allowMultiple: poll.allowMultiple,
    anonymous: poll.anonymous,
    closesAt: poll.closesAt,
    closedAt: poll.closedAt,
    closed: isClosed(poll),
    totalVoters: votes.length,
    options: poll.options.map((option) => {
      const voters = chosenBy.get(String(option._id));
      const entry = { _id: String(option._id), text: option.text, count: voters.length };

      if (!poll.anonymous) entry.voters = voters;

      return entry;
    }),
    myVotes: [],
  };
}

function findMine(votes, userId) {
  const mine = votes.find((vote) => String(vote.user) === String(userId));

  return mine ? mine.options.map(String) : [];
}

async function loadResults(poll, userId) {
  const votes = await PollVote.find({ poll: poll._id }).select('user options');

  return { poll: toPollResponse(poll, votes), myVotes: findMine(votes, userId) };
}

async function findPoll(channelId, messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(404, 'Poll not found');
  }

  const message = await Message.findOne({
    _id: messageId,
    channel: channelId,
    kind: 'poll',
  }).select('poll');
  const poll = message ? await Poll.findById(message.poll) : null;

  if (!poll) {
    throw new ApiError(404, 'Poll not found');
  }

  return poll;
}

export async function attachPolls(messages, userId) {
  const pollIds = messages
    .filter((message) => message.kind === 'poll' && message.poll)
    .map((message) => message.poll);

  if (pollIds.length === 0) return messages;

  const [polls, votes] = await Promise.all([
    Poll.find({ _id: { $in: pollIds } }),
    PollVote.find({ poll: { $in: pollIds } }).select('poll user options'),
  ]);
  const pollsById = new Map(polls.map((poll) => [String(poll._id), poll]));
  const votesByPoll = groupVotes(votes);

  return messages.map((message) => {
    if (message.kind !== 'poll') return message;

    const poll = pollsById.get(message.poll);

    if (!poll) return { ...message, poll: null };

    const pollVotes = votesByPoll.get(message.poll) ?? [];

    return {
      ...message,
      poll: { ...toPollResponse(poll, pollVotes), myVotes: findMine(pollVotes, userId) },
    };
  });
}

export async function createPoll(
  channel,
  userId,
  { question, options, allowMultiple, anonymous, closesAt },
) {
  const poll = await Poll.create({
    community: channel.community,
    channel: channel._id,
    creator: userId,
    question,
    options: options.map((text) => ({ text })),
    allowMultiple,
    anonymous,
    closesAt,
  });

  try {
    const message = await Message.create({
      community: channel.community,
      channel: channel._id,
      author: userId,
      content: question,
      kind: 'poll',
      poll: poll._id,
    });

    await message.populate('author', AUTHOR_FIELDS);

    return { ...toMessageResponse(message), poll: toPollResponse(poll, []) };
  } catch (error) {
    await Poll.deleteOne({ _id: poll._id });
    throw error;
  }
}

export async function votePoll(channel, messageId, userId, optionIds) {
  const poll = await findPoll(channel._id, messageId);

  if (isClosed(poll)) {
    throw new ApiError(409, 'This poll is closed');
  }

  const chosen = [...new Set(optionIds.map((id) => id.toLowerCase()))];
  const known = new Set(poll.options.map((option) => String(option._id)));

  if (chosen.some((id) => !known.has(id))) {
    throw new ApiError(400, 'Unknown option');
  }

  if (chosen.length > 1 && !poll.allowMultiple) {
    throw new ApiError(400, 'This poll allows only one choice');
  }

  if (chosen.length === 0) {
    await PollVote.deleteOne({ poll: poll._id, user: userId });
  } else {
    await PollVote.updateOne(
      { poll: poll._id, user: userId },
      { $set: { options: chosen } },
      { upsert: true },
    );
  }

  return loadResults(poll, userId);
}

export async function closePoll(channel, messageId, userId) {
  const poll = await findPoll(channel._id, messageId);
  const now = new Date();

  const closed = await Poll.findOneAndUpdate(
    {
      _id: poll._id,
      closedAt: null,
      $or: [{ closesAt: null }, { closesAt: { $gt: now } }],
    },
    { closedAt: now, closedBy: userId },
    { returnDocument: 'after' },
  );

  if (!closed) {
    throw new ApiError(409, 'This poll is already closed');
  }

  return loadResults(closed, userId);
}