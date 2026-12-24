import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { ApprovalsService } from './approvals.service';
import { ApproveDto, ListApprovalsQuery, RejectDto } from './dto/approvals.dto';

@Roles(Role.Ops, Role.Admin) // shippers never approve anything
@Controller('approvals')
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  /** GET /api/v1/approvals?status=pending */
  @Get()
  list(@Query() query: ListApprovalsQuery) {
    return this.approvalsService.list(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.approvalsService.findOne(id);
  }

  /** POST /api/v1/approvals/:id/approve  { note? } */
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  approve(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: ApproveDto, @CurrentUser() user: AuthUser) {
    return this.approvalsService.approve(id, user, dto.note);
  }

  /** POST /api/v1/approvals/:id/reject  { note } – note required */
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  reject(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: RejectDto, @CurrentUser() user: AuthUser) {
    return this.approvalsService.reject(id, user, dto.note);
  }
}
