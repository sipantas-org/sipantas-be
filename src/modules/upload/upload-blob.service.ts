import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { del, put } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import type { IncomingMessage } from 'http';
import {
  buildUniqueFileName,
  sanitizeKebabPath,
} from '../../common/utils/file-name.util.js';

const CLIENT_UPLOAD_CONTENT_TYPES = [
  'image/jpg',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];
const CLIENT_UPLOAD_MAX_BYTES = 15 * 1024 * 1024; // 15 MB

/** Penyimpanan file di Vercel Blob. */
@Injectable()
export class UploadBlobService {
  private readonly logger = new Logger(UploadBlobService.name);

  constructor(private readonly configService: ConfigService) {}

  private get token(): string | undefined {
    return this.configService.get<string>('BLOB_READ_WRITE_TOKEN');
  }

  generateClientToken(body: HandleUploadBody, request: IncomingMessage) {
    return handleUpload({
      body,
      request,
      token: this.token,
      onBeforeGenerateToken: async (_pathname, clientPayload) => ({
        allowedContentTypes: CLIENT_UPLOAD_CONTENT_TYPES,
        maximumSizeInBytes: CLIENT_UPLOAD_MAX_BYTES,
        tokenPayload: clientPayload,
      }),
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        this.logger.log(
          `Vercel Blob upload selesai: ${blob.url} ${tokenPayload ?? ''}`,
        );
      },
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    rawFolder?: string,
    rawName?: string,
  ) {
    const cleanFolder = rawFolder ? sanitizeKebabPath(rawFolder) : 'uploads';
    const finalFileName = buildUniqueFileName(file.originalname, rawName);

    const blob = await put(`${cleanFolder}/${finalFileName}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
      token: this.token,
    });

    return {
      message: 'Upload ke Vercel Blob berhasil',
      url: blob.url,
      downloadUrl: blob.downloadUrl,
      pathname: blob.pathname,
      contentType: blob.contentType,
      filePath: cleanFolder,
      fileName: finalFileName,
    };
  }

  async deleteFile(url: string) {
    await del(url, { token: this.token });

    return {
      message: 'File berhasil dihapus dari Vercel Blob',
      deletedUrl: url,
    };
  }
}
