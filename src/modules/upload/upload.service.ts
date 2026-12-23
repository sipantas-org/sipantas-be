import { BadRequestException, Injectable } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import {
  buildUniqueFileName,
  sanitizeKebabPath,
} from '../../common/utils/file-name.util.js';

const UPLOAD_ROOT = 'uploads';

/** Penyimpanan file di disk lokal (folder `uploads/`). */
@Injectable()
export class UploadService {
  saveFile(file: Express.Multer.File, rawFilePath?: string, rawName?: string) {
    if (!rawFilePath || !rawFilePath.trim()) {
      throw new BadRequestException('filePath wajib diisi');
    }

    const kebabPath = sanitizeKebabPath(rawFilePath);
    if (!kebabPath) {
      throw new BadRequestException('filePath tidak valid');
    }

    const finalFileName = buildUniqueFileName(file.originalname, rawName);
    const targetDir = join(`./${UPLOAD_ROOT}`, kebabPath);
    if (!existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true });
    }
    writeFileSync(join(targetDir, finalFileName), file.buffer);

    return {
      message: 'Upload berhasil',
      fileName: finalFileName,
      filePath: kebabPath,
      path: `/${UPLOAD_ROOT}/${kebabPath}/${finalFileName}`,
    };
  }

  /** Path absolut file di disk, atau `null` kalau file tidak ada. */
  resolveFilePath(subPath: string): string | null {
    const fullFilePath = join(
      process.cwd(),
      UPLOAD_ROOT,
      sanitizeKebabPath(subPath),
    );
    return existsSync(fullFilePath) ? fullFilePath : null;
  }
}
