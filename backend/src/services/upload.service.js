import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { detectFileType, detectVoiceType } from '../utils/fileType.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

const FOLDER = 'orbit/attachments';
const VOICE_FOLDER = 'orbit/voice-notes';
const AVATAR_FOLDER = 'orbit/avatars';
const COMMUNITY_ICON_FOLDER = 'orbit/community-icons';
const MAX_VOICE_SIZE = 5 * 1024 * 1024;
const VOICE_DELIVERY_FORMAT = 'mp3';
const SQUARE_IMAGE_TRANSFORMATION = [{ width: 256, height: 256, crop: 'fill', gravity: 'auto' }];

function cleanFileName(name) {
  return path.basename(String(name ?? 'file')).slice(0, 200) || 'file';
}

function sendToCloudinary(buffer, options = { folder: FOLDER }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'image', ...options },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(buffer);
  });
}

function voiceDeliveryUrl(result) {
  return cloudinary.url(result.public_id, {
    resource_type: 'video',
    format: VOICE_DELIVERY_FORMAT,
    version: result.version,
    secure: true,
  });
}

export async function uploadAttachment(file) {
  if (!file) {
    throw new ApiError(400, 'No file was uploaded');
  }

  const type = detectFileType(file.buffer);

  if (!type) {
    throw new ApiError(400, 'Only JPEG, PNG, GIF, WebP and PDF files are allowed');
  }

  let result;
  try {
    result = await sendToCloudinary(file.buffer);
  } catch (error) {
    console.error('Cloudinary upload failed:', error.message);
    throw new ApiError(502, 'Could not upload the file. Please try again.');
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    fileName: cleanFileName(file.originalname),
    mimeType: type.mimeType,
    size: file.size,
    kind: type.kind,
  };
}

export async function uploadVoiceNote(file, duration, waveform) {
  if (!file) {
    throw new ApiError(400, 'No recording was uploaded');
  }

  if (file.size > MAX_VOICE_SIZE) {
    throw new ApiError(413, 'Recording is too large');
  }

  const type = detectVoiceType(file.buffer);

  if (!type) {
    throw new ApiError(400, 'Unsupported recording format');
  }

  let result;
  try {
    result = await sendToCloudinary(file.buffer, {
      folder: VOICE_FOLDER,
      resource_type: 'video',
    });
  } catch (error) {
    console.error('Voice note upload failed:', error.message);
    throw new ApiError(502, 'Could not upload the recording. Please try again.');
  }

  return {
    url: voiceDeliveryUrl(result),
    publicId: result.public_id,
    fileName: 'voice-note',
    mimeType: 'audio/mpeg',
    size: file.size,
    kind: type.kind,
    duration: Math.round(duration),
    waveform,
  };
}

async function uploadSquareImage(file, folder, label) {
  if (!file) {
    throw new ApiError(400, 'No file was uploaded');
  }

  const type = detectFileType(file.buffer);

  if (!type || type.kind !== 'image') {
    throw new ApiError(400, `${label} must be a JPEG, PNG, GIF or WebP image`);
  }

  let result;
  try {
    result = await sendToCloudinary(file.buffer, {
      folder,
      transformation: SQUARE_IMAGE_TRANSFORMATION,
    });
  } catch (error) {
    console.error(`${label} upload failed:`, error.message);
    throw new ApiError(502, `Could not upload the ${label.toLowerCase()}. Please try again.`);
  }

  return { url: result.secure_url, publicId: result.public_id };
}

export function uploadAvatar(file) {
  return uploadSquareImage(file, AVATAR_FOLDER, 'Avatar');
}

export function uploadCommunityIcon(file) {
  return uploadSquareImage(file, COMMUNITY_ICON_FOLDER, 'Icon');
}

export async function deleteAttachments(attachments) {
  await Promise.all(
    attachments.map(async ({ publicId, kind }) => {
      try {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: kind === 'audio' ? 'video' : 'image',
        });
      } catch (error) {
        console.error('Failed to delete attachment:', error.message);
      }
    }),
  );
}

export function deleteImage(publicId) {
  return deleteAttachments([{ publicId }]);
}