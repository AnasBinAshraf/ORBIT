const startsWith = (buffer, bytes, offset = 0) =>
  bytes.every((byte, index) => buffer[offset + index] === byte);

const ascii = (text) => [...text].map((char) => char.charCodeAt(0));

// Returns { mimeType, kind } for an allowed file, or null.
export function detectFileType(buffer) {
  if (!buffer || buffer.length < 12) return null;

  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return { mimeType: 'image/jpeg', kind: 'image' };
  }
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: 'image/png', kind: 'image' };
  }
  if (startsWith(buffer, ascii('GIF87a')) || startsWith(buffer, ascii('GIF89a'))) {
    return { mimeType: 'image/gif', kind: 'image' };
  }
  if (startsWith(buffer, ascii('RIFF')) && startsWith(buffer, ascii('WEBP'), 8)) {
    return { mimeType: 'image/webp', kind: 'image' };
  }
  if (startsWith(buffer, ascii('%PDF-'))) {
    return { mimeType: 'application/pdf', kind: 'pdf' };
  }

  return null;
}

export function detectVoiceType(buffer) {
  if (!buffer || buffer.length < 12) return null;

  if (startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { mimeType: 'audio/webm', kind: 'audio' };
  }
  if (startsWith(buffer, ascii('OggS'))) {
    return { mimeType: 'audio/ogg', kind: 'audio' };
  }
  if (startsWith(buffer, ascii('ftyp'), 4)) {
    return { mimeType: 'audio/mp4', kind: 'audio' };
  }

  return null;
}