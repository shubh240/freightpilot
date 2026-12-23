import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

/**
 * Checks that a route param like /shipments/:id is a real MongoDB id.
 * Without this, "/shipments/abc" makes Mongoose throw a CastError → 500.
 * With it, the client gets a clean 400.
 *
 *   findOne(@Param('id', ParseObjectIdPipe) id: string)
 */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidObjectId(value)) {
      throw new BadRequestException(`"${value}" is not a valid id`);
    }
    return value;
  }
}
