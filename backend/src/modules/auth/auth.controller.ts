import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import { emailTracker } from '../../common/throttling/throttle-trackers';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

// Brute-force protection: max 5 tries per email per minute, then 429 for 1 minute.
// Counted per EMAIL, not per IP (all traffic comes through the Next.js server's IP).
const AUTH_LIMIT = { default: { limit: 5, ttl: 60_000, blockDuration: 60_000, getTracker: emailTracker } };

@Public() // whole controller is public – you can't need a token to get a token
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** POST /api/v1/auth/register → 201 { accessToken, user } */
  @Throttle(AUTH_LIMIT)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /** POST /api/v1/auth/login → 200 { accessToken, user } */
  @Throttle(AUTH_LIMIT)
  @Post('login')
  @HttpCode(HttpStatus.OK) // POST defaults to 201, but login creates nothing
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
