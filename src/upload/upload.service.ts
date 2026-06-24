import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

import { Upload } from '@aws-sdk/lib-storage';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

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
        fileSize: file.size,
        mimeType: file.mimetype,
      });

      // Readable Stream
      const readable = Readable.from(file.buffer);

      // Transform Stream
      const counter = new ByteCounterStream();

      const key = `${Date.now()}-${file.originalname}`;

      this.logger.info(`Generated S3 Key: ${key}`);

      // S3 Upload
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

      // Generate Pre-Signed URL (valid for 1 hour)
      const command = new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME!,
        Key: key,
      });

      const signedUrl = await getSignedUrl(
        s3Client,
        command,
        {
          expiresIn: 3600, // 1 hour
        },
      );

      this.logger.info('Pre-signed URL generated');

      return {
        success: true,
        message: 'File uploaded successfully',
        fileName: file.originalname,
        s3Key: key,
        downloadUrl: signedUrl,
        expiresIn: '1 hour',
      };
    } catch (error) {
      this.logger.error(
        {
          error,
        },
        'File upload failed',
      );

      throw error;
    }
  }

  async getFileUrl(key: string) {
    try {
      this.logger.info(`Generating URL for key: ${key}`);

      const command = new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME!,
        Key: key,
      });

      const signedUrl = await getSignedUrl(
        s3Client,
        command,
        {
          expiresIn: 3600,
        },
      );

      return {
        success: true,
        key,
        downloadUrl: signedUrl,
        expiresIn: '1 hour',
      };
    } catch (error) {
      this.logger.error(
        {
          error,
          key,
        },
        'Failed to generate pre-signed URL',
      );

      throw error;
    }
  }
}