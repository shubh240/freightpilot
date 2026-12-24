import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuditService } from './audit.service';
import { ListAuditQuery } from './dto/list-audit.query';

@Roles(Role.Ops, Role.Admin) // shippers never see the internal diary
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  /** GET /api/v1/audit?entityType=shipment&entityId=...&page=1 */
  @Get()
  list(@Query() query: ListAuditQuery) {
    return this.auditService.list(query);
  }
}
