import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { UploadModule } from './upload/upload.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        transport: {
          target: 'pino-pretty',
          options: {
            singleLine: true,
          },
        },
      },
    }),

    UploadModule,
  ],
})
export class AppModule {}