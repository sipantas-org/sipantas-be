import {
  Body,
  Controller,
  Headers,
  Get,
  Ip,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBasicAuth,
  ApiExtraModels,
  ApiTags,
  ApiOperation,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { BasicAuthGuard } from '../../common/guards/basic-auth.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import {
  LoginAdminResponseDto,
  LoginSurveyorResponseDto,
  UserAdminResponseDto,
  UserSurveyorResponseDto,
} from './dto/response-auth.dto.js';

/** Login admin/surveyor dan profil user yang sedang login. */
@ApiTags('auth')
@ApiBearerAuth('access-token')
@ApiExtraModels(UserAdminResponseDto, UserSurveyorResponseDto)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin/login')
  @UseGuards(BasicAuthGuard)
  @ApiBasicAuth('basic-auth')
  @ApiOperation({
    summary: 'Login Admin',
    description:
      'Endpoint untuk melakukan autentikasi dan login akun administrator',
  })
  @ApiResponse({ status: 201, type: LoginAdminResponseDto })
  @ApiResponse({ status: 401, description: 'Email atau password salah' })
  @ApiResponse({ status: 403, description: 'Akun admin berstatus Inactive' })
  loginAdmin(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.loginAdmin(dto, {
      ipAddress: ip,
      deviceInfo: userAgent,
    });
  }

  @Post('surveyor/login')
  @UseGuards(BasicAuthGuard)
  @ApiBasicAuth('basic-auth')
  @ApiOperation({
    summary: 'Login Surveyor',
    description: 'Endpoint untuk melakukan autentikasi dan login akun surveyor',
  })
  @ApiResponse({ status: 201, type: LoginSurveyorResponseDto })
  @ApiResponse({ status: 401, description: 'Email atau password salah' })
  @ApiResponse({
    status: 403,
    description:
      'Akun surveyor belum Active (masih Pending, Rejected, atau sudah Inactive)',
  })
  loginSurveyor(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.loginSurveyor(dto, {
      ipAddress: ip,
      deviceInfo: userAgent,
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Profil User Login',
    description: 'Mengambil data profil pengguna yang sedang login',
  })
  @ApiResponse({
    status: 200,
    description:
      'UserAdminResponseDto jika login sebagai admin, UserSurveyorResponseDto jika login sebagai surveyor',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UserAdminResponseDto) },
        { $ref: getSchemaPath(UserSurveyorResponseDto) },
      ],
    },
  })
  @ApiResponse({ status: 401, description: 'Token tidak ada atau tidak valid' })
  getProfile(@CurrentUser() user: JwtPayload) {
    return this.authService.getProfile(user);
  }
}
