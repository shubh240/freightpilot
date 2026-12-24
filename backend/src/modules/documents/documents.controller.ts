import {
  Body,
  Controller,
  FileTypeValidator,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsEnum } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { DocumentType, MAX_UPLOAD_BYTES } from './document.types';
import { DocumentsService } from './documents.service';

class UploadDocumentDto {
  @IsEnum(DocumentType)
  type: DocumentType;
}

@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  /**
   * POST /api/v1/shipments/:shipmentId/documents   (multipart/form-data: file, type)
   * Answers in ~100 ms with status "uploaded" – the AI work happens later in the queue.
   */
  @Post('shipments/:shipmentId/documents')
  @HttpCode(HttpStatus.ACCEPTED) // 202 = "accepted, still being processed"
  // limits.fileSize → multer stops reading a huge file early (413) instead of filling RAM
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } }))
  upload(
    @Param('shipmentId', ParseObjectIdPipe) shipmentId: string,
    @Body() dto: UploadDocumentDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_UPLOAD_BYTES }),
          // Checks the REAL type from the file's first bytes ("magic numbers"),
          // so an .exe renamed to .pdf is rejected
          new FileTypeValidator({ fileType: /^(application\/pdf|image\/(jpeg|png|webp))$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    return this.documentsService.upload(shipmentId, file, dto.type, user);
  }

  /** GET /api/v1/shipments/:shipmentId/documents */
  @Get('shipments/:shipmentId/documents')
  list(@Param('shipmentId', ParseObjectIdPipe) shipmentId: string, @CurrentUser() user: AuthUser) {
    return this.documentsService.listForShipment(shipmentId, user);
  }

  /** GET /api/v1/documents/:id/file – streams the file (only if you can see the shipment) */
  @Get('documents/:id/file')
  async download(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    const { doc, stream } = await this.documentsService.getFile(id, user);
    return new StreamableFile(stream, {
      type: doc.mimeType,
      // inline = open in the browser tab; filename* handles non-English names safely
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      length: doc.sizeBytes,
    });
  }

  /** POST /api/v1/documents/:id/reprocess – put it back in the queue */
  @Roles(Role.Ops, Role.Admin)
  @Post('documents/:id/reprocess')
  @HttpCode(HttpStatus.ACCEPTED)
  reprocess(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.documentsService.reprocess(id, user);
  }
}
