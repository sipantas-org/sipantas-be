import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller.js';
import { UploadBlobController } from './upload-blob.controller.js';
import { UploadService } from './upload.service.js';
import { UploadBlobService } from './upload-blob.service.js';

@Module({
  controllers: [UploadController, UploadBlobController],
  providers: [UploadService, UploadBlobService],
})
export class UploadModule {}
