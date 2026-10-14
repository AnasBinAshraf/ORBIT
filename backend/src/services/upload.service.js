import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { detectFileType } from '../utils/fileType.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

const FOLDER = 'orbit/attachments';

// Never trust the client's file name: drop any path and cap the length.
function cleanFileName(name) {
  return path.basename(String(name ?? 'file')).slice(0, 200) || 'file';
}

function sendToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, resource_type: 'image' },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(buffer);
  });
}

// Validates the file by its real content, uploads it, and returns what we store on the message.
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

// Best effort: a failed cleanup must never fail the request.
export async function deleteAttachments(attachments) {
  await Promise.all(
    attachments.map(async ({ publicId }) => {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      } catch (error) {
        console.error('Failed to delete attachment:', error.message);
      }
    }),
  );
}