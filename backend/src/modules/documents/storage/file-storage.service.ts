import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createReadStream, ReadStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

/**
 * Saves uploaded files. Today: local disk (./uploads).
 * Later on Render, disk is wiped on every deploy → swap this ONE class for
 * Cloudinary / S3 without touching the rest of the code (same 3 methods).
 */
@Injectable()
export class FileStorageService implements OnModuleInit {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('UPLOAD_DIR', './uploads'));
  }

  async onModuleInit() {
    await mkdir(this.root, { recursive: true });
  }

  /** Returns a storage key like "2026/12/7f3c….pdf" */
  async save(buffer: Buffer, originalName: string): Promise<string> {
    const now = new Date();
    const folder = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    // Random name: users can't overwrite each other's files or use "../../" tricks
    const ext = extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6);
    const key = `${folder}/${randomUUID()}${ext}`;
    await mkdir(join(this.root, folder), { recursive: true });
    await writeFile(this.pathFor(key), buffer);
    return key;
  }

  read(key: string): Promise<Buffer> {
    return readFile(this.pathFor(key));
  }

  stream(key: string): ReadStream {
    return createReadStream(this.pathFor(key));
  }

  private pathFor(key: string): string {
    const full = resolve(this.root, key);
    // Defence in depth: the final path must stay inside the upload folder
    if (!full.startsWith(this.root + sep)) throw new Error('Invalid storage key');
    return full;
  }
}
