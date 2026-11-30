import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { uploadAvatar, deleteImage } from './upload.service.js';
import { generateToken } from '../utils/token.js';

const SALT_ROUNDS = 12;
const PUBLIC_FIELDS = 'username displayName avatar bio createdAt';

export async function getPublicProfile(userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'User not found');
  }

  const user = await User.findById(userId).select(PUBLIC_FIELDS).lean();

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return user;
}

export async function updateProfile(userId, { displayName, bio, readReceipts }) {
  const changes = {};

  if (displayName !== undefined) changes.displayName = displayName;
  if (bio !== undefined) changes.bio = bio;
  if (readReceipts !== undefined) changes.readReceipts = readReceipts;
  return User.findByIdAndUpdate(userId, changes, { returnDocument: 'after', runValidators: true });
}

export async function updateAvatar(userId, file) {
  const user = await User.findById(userId).select('+avatarPublicId');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const uploaded = await uploadAvatar(file);
  const previousId = user.avatarPublicId;

  user.avatar = uploaded.url;
  user.avatarPublicId = uploaded.publicId;

  try {
    await user.save();
  } catch (error) {
    await deleteImage(uploaded.publicId);
    throw error;
  }

  if (previousId) await deleteImage(previousId);

  return user;
}

export async function removeAvatar(userId) {
  const user = await User.findById(userId).select('+avatarPublicId');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const previousId = user.avatarPublicId;

  user.avatar = '';
  user.avatarPublicId = '';
  await user.save();

  if (previousId) await deleteImage(previousId);

  return user;
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.password);

  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current one');
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.tokenVersion += 1;
  await user.save();

  return generateToken(user.id, user.tokenVersion);
}