import { Controller, Get, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../common/enums';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all users (Admin only)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  @ApiQuery({ name: 'ministry', required: false, type: String })
  async findAll(@Query('role') role?: UserRole, @Query('ministry') ministry?: string) {
    return this.usersService.findAll(role, ministry);
  }

  @Get('officials')
  @ApiOperation({ summary: 'Get government employees (for appointment booking)' })
  @ApiQuery({ name: 'ministry', required: false, type: String })
  async getOfficials(@Query('ministry') ministry?: string) {
    return this.usersService.findGovernmentEmployees(ministry);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }
}

