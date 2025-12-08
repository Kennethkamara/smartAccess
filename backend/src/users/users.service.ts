import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        ministry: true,
        department: true,
        position: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findAll(role?: UserRole, ministry?: string) {
    return this.prisma.user.findMany({
      where: {
        ...(role && { role }),
        ...(ministry && { ministry }),
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        ministry: true,
        department: true,
        position: true,
      },
    });
  }

  async findGovernmentEmployees(ministry?: string) {
    return this.prisma.user.findMany({
      where: {
        role: UserRole.GOVERNMENT_EMPLOYEE,
        ...(ministry && { ministry }),
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        ministry: true,
        department: true,
        position: true,
      },
    });
  }
}

