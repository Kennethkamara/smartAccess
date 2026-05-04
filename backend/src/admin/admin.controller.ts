import { Controller, Get, Patch, Delete, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../common/enums';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  async getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('activity')
  @ApiOperation({ summary: 'Get recent activity logs' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRecentActivity(@Query('limit') limit?: number) {
    return this.adminService.getRecentActivity(limit);
  }

  @Get('analytics/visitors')
  @ApiOperation({ summary: 'Get visitor analytics' })
  @ApiQuery({ name: 'startDate', required: true, type: String })
  @ApiQuery({ name: 'endDate', required: true, type: String })
  async getVisitorAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.adminService.getVisitorAnalytics(new Date(startDate), new Date(endDate));
  }

  @Get('analytics/vehicles')
  @ApiOperation({ summary: 'Get vehicle analytics' })
  @ApiQuery({ name: 'startDate', required: true, type: String })
  @ApiQuery({ name: 'endDate', required: true, type: String })
  async getVehicleAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.adminService.getVehicleAnalytics(new Date(startDate), new Date(endDate));
  }

  @Get('organizations')
  // @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  @ApiOperation({ summary: 'Get all organizations' })
  async getOrganizations() {
    return this.adminService.getOrganizations();
  }

  @Patch('organizations/:id/verify')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Verify or reject an organization' })
  async verifyOrganization(
    @Param('id') id: string,
    @Body('isVerified') isVerified: boolean,
  ) {
    return this.adminService.verifyOrganization(id, isVerified);
  }

  @Get('organizations/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  @ApiOperation({ summary: 'Get organization details' })
  async getOrganizationById(@Param('id') id: string) {
    return this.adminService.getOrganizationById(id);
  }

  @Patch('organizations/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  @ApiOperation({ summary: 'Update organization details' })
  async updateOrganization(
    @Param('id') id: string,
    @Body() updateData: any,
  ) {
    return this.adminService.updateOrganization(id, updateData);
  }

  @Delete('organizations/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.MINISTRY_ADMIN)
  @ApiOperation({ summary: 'Delete an organization' })
  async deleteOrganization(@Param('id') id: string) {
    return this.adminService.deleteOrganization(id);
  }
}

