import { BadRequestException } from '@nestjs/common';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export function validateImageUpload(
  mimeType: string,
  sizeBytes: number,
  fileName?: string,
): void {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new BadRequestException(
      `File type '${mimeType}' not allowed. Accepted: ${Array.from(ALLOWED_IMAGE_MIMES).join(', ')}`,
    );
  }

  if (sizeBytes > MAX_FILE_SIZE) {
    throw new BadRequestException(
      `File size ${(sizeBytes / 1024 / 1024).toFixed(1)}MB exceeds the ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
    );
  }

  if (fileName) {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const validExtensions = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
    if (!ext || !validExtensions.has(ext)) {
      throw new BadRequestException(`File extension '.${ext}' not allowed`);
    }
  }
}
