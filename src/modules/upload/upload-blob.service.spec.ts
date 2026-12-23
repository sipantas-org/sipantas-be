import { ConfigService } from '@nestjs/config';
import { del, put } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import type { IncomingMessage } from 'http';
import { UploadBlobService } from './upload-blob.service.js';

vi.mock('@vercel/blob', () => ({
  put: vi.fn(),
  del: vi.fn(),
}));

vi.mock('@vercel/blob/client', () => ({
  handleUpload: vi.fn(),
}));

describe('UploadBlobService', () => {
  const configService = {
    get: vi.fn().mockReturnValue('vercel_blob_rw_token'),
  } as unknown as ConfigService;

  const service = new UploadBlobService(configService);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    vi.spyOn(Math, 'random').mockReturnValue(0.25);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uploadFile mengunggah file ke Vercel Blob dengan folder tersanitasi dan nama unik', async () => {
    vi.mocked(put).mockResolvedValue({
      url: 'https://blob.vercel-storage.com/survei-1/foto-1700000000000-250000000.png',
      downloadUrl:
        'https://blob.vercel-storage.com/survei-1/foto-1700000000000-250000000.png?download=1',
      pathname: 'survei-1/foto-1700000000000-250000000.png',
      contentType: 'image/png',
      etag: 'etag',
    });

    const file = {
      originalname: 'Foto.png',
      mimetype: 'image/png',
      buffer: Buffer.from('png'),
    } as Express.Multer.File;

    const result = await service.uploadFile(file, 'Survei 1', 'Foto Utama');

    expect(put).toHaveBeenCalledWith(
      'survei-1/foto-utama-1700000000000-250000000.png',
      file.buffer,
      {
        access: 'public',
        contentType: 'image/png',
        token: 'vercel_blob_rw_token',
      },
    );
    expect(result).toEqual({
      message: 'Upload ke Vercel Blob berhasil',
      url: 'https://blob.vercel-storage.com/survei-1/foto-1700000000000-250000000.png',
      downloadUrl:
        'https://blob.vercel-storage.com/survei-1/foto-1700000000000-250000000.png?download=1',
      pathname: 'survei-1/foto-1700000000000-250000000.png',
      contentType: 'image/png',
      filePath: 'survei-1',
      fileName: 'foto-utama-1700000000000-250000000.png',
    });
  });

  it('uploadFile memakai folder default "uploads" saat rawFolder tidak diisi', async () => {
    vi.mocked(put).mockResolvedValue({
      url: 'https://blob.example/uploads/file.jpg',
      downloadUrl: 'https://blob.example/uploads/file.jpg?download=1',
      pathname: 'uploads/file.jpg',
      contentType: 'image/jpeg',
      etag: 'etag',
    });

    const file = {
      originalname: 'a.jpg',
      mimetype: 'image/jpeg',
      buffer: Buffer.from('jpg'),
    } as Express.Multer.File;

    const result = await service.uploadFile(file);
    expect(result.filePath).toBe('uploads');
  });

  it('deleteFile menghapus file dari Vercel Blob memakai token config', async () => {
    vi.mocked(del).mockResolvedValue(undefined);

    const result = await service.deleteFile('https://blob.example/test.png');

    expect(del).toHaveBeenCalledWith('https://blob.example/test.png', {
      token: 'vercel_blob_rw_token',
    });
    expect(result).toEqual({
      message: 'File berhasil dihapus dari Vercel Blob',
      deletedUrl: 'https://blob.example/test.png',
    });
  });

  it('generateClientToken meneruskan request ke handleUpload dengan aturan tipe dan ukuran 15MB', async () => {
    vi.mocked(handleUpload).mockImplementation(async (options) => {
      const tokenConfig = await options.onBeforeGenerateToken(
        'survei/foto.png',
        'payload-1',
        false,
      );
      expect(tokenConfig).toEqual({
        allowedContentTypes: [
          'image/jpg',
          'image/jpeg',
          'image/png',
          'image/webp',
          'application/pdf',
        ],
        maximumSizeInBytes: 15 * 1024 * 1024,
        tokenPayload: 'payload-1',
      });

      await options.onUploadCompleted?.({
        blob: {
          url: 'https://blob.example/foto.png',
          downloadUrl: 'https://blob.example/foto.png',
          pathname: 'survei/foto.png',
          contentType: 'image/png',
          contentDisposition: 'inline',
        },
        tokenPayload: 'payload-1',
      });

      return { type: 'blob.generate-client-token', clientToken: 'tok-123' };
    });

    const body = { type: 'blob.generate-client-token' } as HandleUploadBody;
    const req = {} as IncomingMessage;

    const result = await service.generateClientToken(body, req);

    expect(result).toEqual({
      type: 'blob.generate-client-token',
      clientToken: 'tok-123',
    });
  });
});
