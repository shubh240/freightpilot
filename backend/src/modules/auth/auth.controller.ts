import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Public() // whole controller is public – you can't need a token to get a token
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** POST /api/v1/auth/register → 201 { accessToken, user } */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /** POST /api/v1/auth/login → 200 { accessToken, user } */
  @Post('login')
  @HttpCode(HttpStatus.OK) // POST defaults to 201, but login creates nothing
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
