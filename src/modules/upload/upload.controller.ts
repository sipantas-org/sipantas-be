import {
  Controller,
  Get,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  Param,
  Res,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBasicAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import { CombinedAuthGuard } from '../../common/guards/combine-auth.guard.js';
import { UploadService } from './upload.service.js';

@ApiTags('upload')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('')
  @UseGuards(CombinedAuthGuard)
  @ApiBasicAuth('basic-auth')
  @ApiOperation({
    summary: 'Upload file',
    description:
      'Upload file dengan parameter filePath wajib dan fileName opsional (mengizinkan karakter alfanumerik, spasi, "-", "_", dan "/" untuk subfolder, setiap segmen akan diformat menjadi kebab-case).',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        filePath: {
          type: 'string',
          description:
            'Path folder penyimpanan (wajib, mengizinkan alfanumerik, spasi, "-", "_", dan "/" untuk subfolder)',
          example: 'survei-lapangan/dokumentasi-kerusakan-pondasi',
        },
        fileName: {
          type: 'string',
          description:
            'Nama custom file (opsional, hanya alfanumerik, spasi, "-", dan "_")',
          example: 'bukti-kerusakan-rumah',
        },
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file', 'filePath'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 }, // Limit 5 MB
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          return cb(
            new BadRequestException('Format file tidak didukung'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
    @Body('filePath') bodyFilePath?: string,
    @Body('fileName') bodyFileName?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File wajib diunggah');
    }

    return this.uploadService.saveFile(
      file,
      bodyFilePath || (req.query?.filePath as string),
      bodyFileName || (req.query?.fileName as string),
    );
  }

  @Get('file/*')
  @ApiOperation({
    summary: 'Mendapatkan file',
    description: 'Menampilkan atau mengunduh file berdasarkan path relatifnya',
  })
  serveUploadedFile(@Param('0') subPath: string, @Res() res: Response) {
    const fullFilePath = this.uploadService.resolveFilePath(subPath);
    if (!fullFilePath) {
      throw new NotFoundException('File tidak ditemukan');
    }
    return res.sendFile(fullFilePath);
  }
}
