import { Controller, Get, NotFoundException } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** GET /api/v1/users/me – any logged-in user sees their own profile */
  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    const found = await this.usersService.findById(user.id);
    if (!found) throw new NotFoundException('User not found');
    return found;
  }

  /** GET /api/v1/users/shippers – ops/admin pick a customer when booking a shipment */
  @Roles(Role.Ops, Role.Admin)
  @Get('shippers')
  findShippers() {
    return this.usersService.findShippers();
  }

  /** GET /api/v1/users – admin only */
  @Roles(Role.Admin)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }
}
