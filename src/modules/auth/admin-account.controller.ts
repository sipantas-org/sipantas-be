import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { AdminRoleGuard } from '../../common/guards/admin-role.guard.js';
import { AdminRoles } from '../../common/decorators/admin-roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { AdminRole } from '../../generated/prisma/enums.js';
import { AdminAccountService } from './admin-account.service.js';
import { RegisterAdminDto } from './dto/register-admin.dto.js';
import { ListAdminDto } from './dto/list-admin.dto.js';
import { UpdateAdminProfileDto } from './dto/update-admin-profile.dto.js';
import { UpdateAdminStatusDto } from './dto/update-admin-status.dto.js';
import {
  PaginatedAdminResponseDto,
  UserAdminResponseDto,
} from './dto/response-auth.dto.js';

/** Endpoint akun admin di bawah `/auth/admin`. */
@ApiTags('auth')
@ApiBearerAuth('access-token')
@Controller('auth')
export class AdminAccountController {
  constructor(private readonly adminAccountService: AdminAccountService) {}

  @Post('admin/register')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator)
  @ApiOperation({
    summary: 'Registrasi Admin Baru',
    description:
      'Endpoint untuk mendaftarkan akun admin baru oleh administrator',
  })
  @ApiResponse({ status: 201, type: UserAdminResponseDto })
  @ApiResponse({ status: 401, description: 'Token tidak ada atau tidak valid' })
  @ApiResponse({
    status: 403,
    description: 'Hanya administrator yang boleh mendaftarkan admin baru',
  })
  @ApiResponse({ status: 409, description: 'NIP atau email sudah terdaftar' })
  registerAdmin(@Body() dto: RegisterAdminDto) {
    return this.adminAccountService.registerAdmin(dto);
  }

  @Patch('admin/profile')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @ApiOperation({
    summary: 'Perbarui Profil Admin',
    description:
      'Memperbarui nomor telepon, email, atau password untuk akun admin yang sedang login. Mengganti password wajib menyertakan currentPassword yang valid.',
  })
  @ApiResponse({ status: 200, type: UserAdminResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Token tidak valid, atau currentPassword salah',
  })
  @ApiResponse({ status: 403, description: 'Token bukan milik akun admin' })
  @ApiResponse({ status: 409, description: 'Email sudah dipakai akun lain' })
  updateAdminProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateAdminProfileDto,
  ) {
    return this.adminAccountService.updateAdminProfile(user, dto);
  }

  @Patch('admin/status/:id')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator)
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOperation({
    summary: 'Perbarui Status Akun Admin Monitoring',
    description:
      'Mengubah status akun admin role Monitoring (Active atau Inactive) oleh administrator',
  })
  @ApiResponse({ status: 200, type: UserAdminResponseDto })
  @ApiResponse({
    status: 400,
    description: 'status harus Active atau Inactive',
  })
  @ApiResponse({
    status: 403,
    description:
      'Hanya administrator yang boleh mengubah status admin, dan target harus admin role Monitoring',
  })
  @ApiResponse({ status: 404, description: 'Admin tidak ditemukan' })
  updateAdminStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdminStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.adminAccountService.updateAdminStatus(id, dto, user);
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator)
  @ApiOperation({
    summary: 'Daftar Admin Monitoring',
    description:
      'Mengambil daftar admin dengan role Monitoring secara terpaginasi, dengan filter status, untuk administrator',
  })
  @ApiResponse({ status: 200, type: PaginatedAdminResponseDto })
  @ApiResponse({
    status: 403,
    description: 'Hanya administrator yang boleh mengakses daftar admin',
  })
  listAdmins(@Query() query: ListAdminDto) {
    return this.adminAccountService.listAdmins(query);
  }
}
