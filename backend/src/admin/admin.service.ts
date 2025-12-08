import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalVisitors,
      pendingVisitors,
      checkedInVisitors,
      totalVehicles,
      approvedVehicles,
      totalDesks,
      availableDesks,
      totalMeetingRooms,
      availableMeetingRooms,
      totalAppointments,
      pendingAppointments,
      approvedAppointments,
    ] = await Promise.all([
      this.prisma.visitorRegistration.count(),
      this.prisma.visitorRegistration.count({ where: { status: 'PENDING' } }),
      this.prisma.visitorRegistration.count({ where: { status: 'CHECKED_IN' } }),
      this.prisma.vehicle.count(),
      this.prisma.vehicle.count({ where: { status: 'APPROVED' } }),
      this.prisma.desk.count(),
      this.prisma.desk.count({ where: { isAvailable: true } }),
      this.prisma.meetingRoom.count(),
      this.prisma.meetingRoom.count({ where: { isAvailable: true } }),
      this.prisma.appointment.count(),
      this.prisma.appointment.count({ where: { status: 'PENDING' } }),
      this.prisma.appointment.count({ where: { status: 'APPROVED' } }),
    ]);

    return {
      visitors: {
        total: totalVisitors,
        pending: pendingVisitors,
        checkedIn: checkedInVisitors,
      },
      vehicles: {
        total: totalVehicles,
        approved: approvedVehicles,
      },
      desks: {
        total: totalDesks,
        available: availableDesks,
      },
      meetingRooms: {
        total: totalMeetingRooms,
        available: availableMeetingRooms,
      },
      appointments: {
        total: totalAppointments,
        pending: pendingAppointments,
        approved: approvedAppointments,
      },
    };
  }

  async getRecentActivity(limit = 50) {
    const auditLogs = await this.prisma.auditLog.findMany({
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return auditLogs;
  }

  async getVisitorAnalytics(startDate: Date, endDate: Date) {
    const visitors = await this.prisma.visitorRegistration.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        status: true,
        createdAt: true,
        ministry: true,
      },
    });

    // Group by status
    const statusCounts = visitors.reduce((acc, visitor) => {
      acc[visitor.status] = (acc[visitor.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by ministry
    const ministryCounts = visitors.reduce((acc, visitor) => {
      acc[visitor.ministry] = (acc[visitor.ministry] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by date
    const dateCounts = visitors.reduce((acc, visitor) => {
      const date = visitor.createdAt.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      statusCounts,
      ministryCounts,
      dateCounts,
      total: visitors.length,
    };
  }

  async getVehicleAnalytics(startDate: Date, endDate: Date) {
    const verifications = await this.prisma.vehicleVerification.findMany({
      where: {
        entryTime: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        vehicle: {
          select: {
            ministry: true,
            vehicleType: true,
          },
        },
      },
    });

    // Group by ministry
    const ministryCounts = verifications.reduce((acc, verification) => {
      const ministry = verification.vehicle.ministry;
      acc[ministry] = (acc[ministry] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by vehicle type
    const typeCounts = verifications.reduce((acc, verification) => {
      const type = verification.vehicle.vehicleType;
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      ministryCounts,
      typeCounts,
      total: verifications.length,
    };
  }
}

