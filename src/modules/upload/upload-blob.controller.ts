import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBasicAuth,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { HandleUploadBody } from '@vercel/blob/client';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import { CombinedAuthGuard } from '../../common/guards/combine-auth.guard.js';
import { UploadBlobService } from './upload-blob.service.js';
import { BlobTokenAuthGuard } from './guards/blob-token-auth.guard.js';

@ApiTags('upload-blob')
@ApiBasicAuth('basic-auth')
@ApiBearerAuth('access-token')
@Controller('upload-blob')
export class UploadBlobController {
  constructor(private readonly uploadBlobService: UploadBlobService) {}

  @Post('token')
  @UseGuards(BlobTokenAuthGuard)
  @ApiOperation({
    summary: 'Generate client token untuk Vercel Blob',
    description:
      'Menghasilkan token upload sementara untuk direct upload dari frontend ke Vercel Blob',
  })
  async generateBlobToken(@Req() req: Request, @Res() res: Response) {
    try {
      const jsonResponse = await this.uploadBlobService.generateClientToken(
        req.body as HandleUploadBody,
        req,
      );
      return res.status(200).json(jsonResponse);
    } catch (error) {
      return res.status(400).json({ error: (error as Error).message });
    }
  }

  @Post('')
  @UseGuards(CombinedAuthGuard)
  @ApiOperation({
    summary: 'Upload file ke Vercel Blob via server',
    description:
      'Menerima file multipart/form-data di backend lalu mengunggahnya ke Vercel Blob menggunakan SDK server',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        filePath: {
          type: 'string',
          description:
            'Path folder penyimpanan di blob (opsional, mengizinkan alfanumerik, spasi, "-", "_", dan "/" untuk subfolder)',
          example: 'survei-lapangan/dokumentasi-kerusakan-pondasi',
        },
        folder: {
          type: 'string',
          description:
            'Folder penyimpanan di blob (opsional, default: uploads)',
          example: 'survei-lapangan',
        },
        fileName: {
          type: 'string',
          description: 'Nama kustom file tanpa ekstensi (opsional)',
          example: 'bukti-kerusakan',
        },
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // Maksimal 10 MB
    }),
  )
  async uploadFileServer(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
    @Body('filePath') filePath?: string,
    @Body('folder') folder?: string,
    @Body('fileName') fileName?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File wajib diunggah');
    }

    const rawFolder =
      filePath ||
      folder ||
      (req.query?.filePath as string) ||
      (req.query?.folder as string);

    return this.uploadBlobService.uploadFile(file, rawFolder, fileName);
  }

  @Delete('')
  @UseGuards(CombinedAuthGuard)
  @ApiOperation({
    summary: 'Hapus file dari Vercel Blob',
    description: 'Menghapus berkas dari Vercel Blob berdasarkan URL berkas',
  })
  @ApiQuery({
    name: 'url',
    type: 'string',
    description: 'URL file di Vercel Blob yang akan dihapus',
    example: 'https://xxx.public.blob.vercel-storage.com/uploads/photo.jpg',
  })
  async deleteBlobFile(@Query('url') url: string) {
    if (!url || !url.trim()) {
      throw new BadRequestException('Parameter url wajib disertakan');
    }

    return this.uploadBlobService.deleteFile(url);
  }
}
