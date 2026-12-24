import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { AssignVehicleDto } from './dto/assign-vehicle.dto';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { ListShipmentsQuery } from './dto/list-shipments.query';
import { UpdateStatusDto } from './dto/update-status.dto';
import { ShipmentsService } from './shipments.service';

/**
 * Controller = only HTTP stuff (routes, params, who can call).
 * All business rules live in ShipmentsService.
 */
@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  /** POST /api/v1/shipments – shipper books for self, ops/admin book for a shipper */
  @Post()
  create(@Body() dto: CreateShipmentDto, @CurrentUser() user: AuthUser) {
    return this.shipmentsService.create(dto, user);
  }

  /** GET /api/v1/shipments?status=&search=&page=&limit= */
  @Get()
  findAll(@Query() query: ListShipmentsQuery, @CurrentUser() user: AuthUser) {
    return this.shipmentsService.findAll(query, user);
  }

  /** GET /api/v1/shipments/:id */
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.shipmentsService.findOne(id, user);
  }

  /** PATCH /api/v1/shipments/:id/vehicle – ops/admin assign truck + driver */
  @Roles(Role.Ops, Role.Admin)
  @Patch(':id/vehicle')
  assignVehicle(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AssignVehicleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.shipmentsService.assignVehicle(id, dto, user);
  }

  /** POST /api/v1/shipments/:id/payment-release – ops asks; a DIFFERENT person must approve */
  @Roles(Role.Ops, Role.Admin)
  @Post(':id/payment-release')
  requestPaymentRelease(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.shipmentsService.requestPaymentRelease(id, user);
  }

  /** PATCH /api/v1/shipments/:id/status – ops/admin move it forward */
  @Roles(Role.Ops, Role.Admin)
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.shipmentsService.updateStatus(id, dto, user);
  }
}
