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
  ApiBasicAuth,
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { BasicAuthGuard } from '../../common/guards/basic-auth.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { AdminRoleGuard } from '../../common/guards/admin-role.guard.js';
import { AdminRoles } from '../../common/decorators/admin-roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { AdminRole } from '../../generated/prisma/enums.js';
import { SurveyorAccountService } from './surveyor-account.service.js';
import { RegisterSurveyorDto } from './dto/register-surveyor.dto.js';
import { ApproveSurveyorDto } from './dto/approve-surveyor.dto.js';
import { ListSurveyorDto } from './dto/list-surveyor.dto.js';
import { UpdateSurveyorProfileDto } from './dto/update-surveyor-profile.dto.js';
import { UpdateSurveyorStatusDto } from './dto/update-surveyor-status.dto.js';
import {
  ApprovalUserResponseDto,
  PaginatedSurveyorResponseDto,
  UserSurveyorResponseDto,
} from './dto/response-auth.dto.js';

/** Endpoint akun surveyor di bawah `/auth/surveyor`. */
@ApiTags('auth')
@ApiBearerAuth('access-token')
@Controller('auth')
export class SurveyorAccountController {
  constructor(
    private readonly surveyorAccountService: SurveyorAccountService,
  ) {}

  @Post('surveyor/register')
  @UseGuards(BasicAuthGuard)
  @ApiBasicAuth('basic-auth')
  @ApiOperation({
    summary: 'Registrasi Surveyor Baru',
    description:
      'Endpoint publik untuk pendaftaran akun surveyor baru dengan status pending',
  })
  @ApiResponse({ status: 201, type: UserSurveyorResponseDto })
  @ApiResponse({ status: 409, description: 'NIP atau email sudah terdaftar' })
  registerSurveyor(@Body() dto: RegisterSurveyorDto) {
    return this.surveyorAccountService.registerSurveyor(dto);
  }

  @Patch('surveyor/profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Perbarui Profil Surveyor',
    description:
      'Memperbarui nomor telepon, email, password, provinsi, atau kabupaten/kota untuk akun surveyor yang sedang login. Mengganti password wajib menyertakan currentPassword yang valid.',
  })
  @ApiResponse({ status: 200, type: UserSurveyorResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Token tidak valid, atau currentPassword salah',
  })
  @ApiResponse({ status: 403, description: 'Token bukan milik akun surveyor' })
  @ApiResponse({ status: 409, description: 'Email sudah dipakai akun lain' })
  updateSurveyorProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateSurveyorProfileDto,
  ) {
    return this.surveyorAccountService.updateSurveyorProfile(user, dto);
  }

  @Patch('surveyor/status/:id')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator, AdminRole.Monitoring)
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOperation({
    summary: 'Perbarui Status Akun Surveyor',
    description:
      'Mengubah status akun surveyor (Active atau Inactive) oleh administrator',
  })
  @ApiResponse({ status: 200, type: UserSurveyorResponseDto })
  @ApiResponse({
    status: 400,
    description: 'status harus Active atau Inactive',
  })
  @ApiResponse({ status: 404, description: 'Surveyor tidak ditemukan' })
  updateSurveyorStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSurveyorStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.surveyorAccountService.updateSurveyorStatus(id, dto, user);
  }

  @Patch('surveyor/approval/:id')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator, AdminRole.Monitoring)
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOperation({
    summary: 'Persetujuan Registrasi Surveyor',
    description:
      'Menyetujui (Approved) atau menolak (Rejected) pendaftaran surveyor oleh admin',
  })
  @ApiResponse({ status: 200, type: ApprovalUserResponseDto })
  @ApiResponse({ status: 404, description: 'Surveyor tidak ditemukan' })
  @ApiResponse({
    status: 409,
    description: 'Surveyor tidak sedang berstatus Pending',
  })
  approveSurveyor(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveSurveyorDto,
    @CurrentUser() admin: JwtPayload,
  ) {
    return this.surveyorAccountService.approveSurveyor(id, dto, admin);
  }

  @Get('surveyor')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @AdminRoles(AdminRole.Administrator, AdminRole.Monitoring)
  @ApiOperation({
    summary: 'Daftar Surveyor',
    description:
      'Mengambil daftar surveyor secara terpaginasi dengan filter status untuk administrator',
  })
  @ApiResponse({ status: 200, type: PaginatedSurveyorResponseDto })
  listSurveyors(@Query() query: ListSurveyorDto) {
    return this.surveyorAccountService.listSurveyors(query);
  }
}
