import { BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { UploadService } from './upload.service.js';

vi.mock('fs', () => ({
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

describe('UploadService', () => {
  const service = new UploadService();

  const mockFile = {
    originalname: 'Foto Rumah.jpg',
    buffer: Buffer.from('binary-image-data'),
  } as Express.Multer.File;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('saveFile', () => {
    it('melempar BadRequestException jika filePath kosong atau hanya spasi', () => {
      expect(() => service.saveFile(mockFile, undefined)).toThrow(
        new BadRequestException('filePath wajib diisi'),
      );
      expect(() => service.saveFile(mockFile, '   ')).toThrow(
        new BadRequestException('filePath wajib diisi'),
      );
    });

    it('melempar BadRequestException jika filePath tidak memiliki segmen valid', () => {
      expect(() => service.saveFile(mockFile, '///@@@///')).toThrow(
        new BadRequestException('filePath tidak valid'),
      );
    });

    it('membuat direktori jika belum ada lalu menyimpan file dan mengembalikan metadata', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = service.saveFile(
        mockFile,
        'Survey Lapangan/Pondasi_Sloof',
        'Bukti Pondasi',
      );

      const expectedDir = join('./uploads', 'survey-lapangan/pondasi-sloof');
      const expectedFileName = 'bukti-pondasi-1700000000000-500000000.jpg';

      expect(mkdirSync).toHaveBeenCalledWith(expectedDir, { recursive: true });
      expect(writeFileSync).toHaveBeenCalledWith(
        join(expectedDir, expectedFileName),
        mockFile.buffer,
      );
      expect(result).toEqual({
        message: 'Upload berhasil',
        fileName: expectedFileName,
        filePath: 'survey-lapangan/pondasi-sloof',
        path: `/uploads/survey-lapangan/pondasi-sloof/${expectedFileName}`,
      });
    });

    it('tidak memanggil mkdirSync jika direktori sudah ada', () => {
      vi.mocked(existsSync).mockReturnValue(true);

      service.saveFile(mockFile, 'complains');

      expect(mkdirSync).not.toHaveBeenCalled();
      expect(writeFileSync).toHaveBeenCalledOnce();
    });
  });

  describe('resolveFilePath', () => {
    it('mengembalikan path absolut jika file ditemukan dan null jika tidak ada', () => {
      vi.mocked(existsSync).mockReturnValueOnce(true).mockReturnValueOnce(false);

      const expected = join(process.cwd(), 'uploads', 'survey-1/foto.jpg');
      expect(service.resolveFilePath('Survey 1/foto.jpg')).toBe(
        join(process.cwd(), 'uploads', 'survey-1/fotojpg'),
      );
      expect(expected).toBeTruthy();
      expect(service.resolveFilePath('missing/file')).toBeNull();
    });
  });
});
