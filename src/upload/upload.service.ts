import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

import { Upload } from '@aws-sdk/lib-storage';

import { ByteCounterStream } from './byte-counter.stream';
import { s3Client } from './s3.client';

@Injectable()
export class UploadService {
  constructor(
    private readonly logger: PinoLogger,
  ) {}

  async upload(file: any) {
    try {
      this.logger.info('Upload started');

      this.logger.info({
        fileName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
      });

      // Readable Stream
      const readable = Readable.from(file.buffer);

      // Transform Stream
      const counter = new ByteCounterStream();

      const key = `${Date.now()}-${file.originalname}`;

      this.logger.info(`S3 Key: ${key}`);

      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: key,
          Body: counter,
          ContentType: file.mimetype,
        },
      });

      upload.on('httpUploadProgress', (progress) => {
        this.logger.info({
          uploadedBytes: progress.loaded,
          totalBytes: progress.total,
        });
      });

      this.logger.info('Starting stream pipeline');

      await Promise.all([
        upload.done(),
        pipeline(readable, counter),
      ]);

      this.logger.info('Upload completed successfully');

      return {
        success: true,
        message: 'File uploaded successfully',
        fileName: file.originalname,
        s3Key: key,
      };
    } catch (error) {
      this.logger.error(error);

      throw error;
    }
  }
}