export const MAX_FILE_SIZE = 10 * 1024 * 1024

export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
]

export const FILE_INPUT_ACCEPT = ALLOWED_FILE_TYPES.join(',')

// Quick feedback only. The server checks the real file content.
export function getFileError(file: File): string | null {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, GIF, WebP and PDF files are allowed'
  }
  if (file.size > MAX_FILE_SIZE) {
    return 'File is too large (max 10 MB)'
  }
  return null
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}