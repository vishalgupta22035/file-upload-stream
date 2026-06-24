import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(
    private readonly uploadService: UploadService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException(
        'Please upload a file',
      );
    }

    return this.uploadService.upload(file);
  }

  @Get(':key')
  async getFile(@Param('key') key: string) {
    return this.uploadService.getFileUrl(key);
  }
}