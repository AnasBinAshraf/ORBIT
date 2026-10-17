import ApiError from '../utils/ApiError.js';

// Runs after requireChannel. Voice channels carry audio, not messages.
export function requireTextChannel(req, res, next) {
  if (req.channel.type === 'voice') {
    throw new ApiError(400, 'Voice channels do not have text chat');
  }

  next();
}