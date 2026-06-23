import { Transform, TransformCallback } from 'stream';

export class ByteCounterStream extends Transform {
  private totalBytes = 0;

  _transform(
    chunk: Buffer,
    encoding: BufferEncoding,
    callback: TransformCallback,
  ) {
    this.totalBytes += chunk.length;

    console.log(`Processed ${this.totalBytes} bytes`);

    callback(null, chunk);
  }
}