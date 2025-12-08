import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create Admin User
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@government.sl' },
    update: {},
    create: {
      email: 'admin@government.sl',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'SUPER_ADMIN',
      ministry: 'State House',
      department: 'IT Department',
      position: 'System Administrator',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // Create Ministry Admin
  const ministryAdminPassword = await bcrypt.hash('admin123', 10);
  const ministryAdmin = await prisma.user.upsert({
    where: { email: 'ministry.admin@health.gov.sl' },
    update: {},
    create: {
      email: 'ministry.admin@health.gov.sl',
      password: ministryAdminPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'MINISTRY_ADMIN',
      ministry: 'Ministry of Health',
      department: 'Administration',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Created ministry admin:', ministryAdmin.email);

  // Create Security Personnel
  const securityPassword = await bcrypt.hash('admin123', 10);
  const security = await prisma.user.upsert({
    where: { email: 'security@government.sl' },
    update: {},
    create: {
      email: 'security@government.sl',
      password: securityPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: 'SECURITY_PERSONNEL',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Created security personnel:', security.email);

  // Create Government Employee
  const employeePassword = await bcrypt.hash('admin123', 10);
  const employee = await prisma.user.upsert({
    where: { email: 'employee@government.sl' },
    update: {},
    create: {
      email: 'employee@government.sl',
      password: employeePassword,
      firstName: 'Mary',
      lastName: 'Johnson',
      role: 'GOVERNMENT_EMPLOYEE',
      ministry: 'Ministry of Health',
      department: 'IT Department',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Created employee:', employee.email);

  // Create Desks
  const desks = await Promise.all([
    prisma.desk.upsert({
      where: {
        floor_block_deskNumber_building: {
          floor: 'Ground Floor',
          block: 'Block A',
          deskNumber: 'D-101',
          building: 'Main Building',
        },
      },
      update: {},
      create: {
        floor: 'Ground Floor',
        block: 'Block A',
        deskNumber: 'D-101',
        building: 'Main Building',
        isAvailable: true,
        amenities: ['monitor', 'phone', 'power'],
      },
    }),
    prisma.desk.upsert({
      where: {
        floor_block_deskNumber_building: {
          floor: 'Ground Floor',
          block: 'Block A',
          deskNumber: 'D-102',
          building: 'Main Building',
        },
      },
      update: {},
      create: {
        floor: 'Ground Floor',
        block: 'Block A',
        deskNumber: 'D-102',
        building: 'Main Building',
        isAvailable: true,
        amenities: ['monitor', 'power'],
      },
    }),
    prisma.desk.upsert({
      where: {
        floor_block_deskNumber_building: {
          floor: '1st Floor',
          block: 'Block B',
          deskNumber: 'D-201',
          building: 'Main Building',
        },
      },
      update: {},
      create: {
        floor: '1st Floor',
        block: 'Block B',
        deskNumber: 'D-201',
        building: 'Main Building',
        isAvailable: true,
        amenities: ['monitor', 'phone', 'power', 'webcam'],
      },
    }),
  ]);
  console.log('✅ Created', desks.length, 'desks');

  // Create Meeting Rooms
  const rooms = await Promise.all([
    prisma.meetingRoom.upsert({
      where: {
        name_building_floor: {
          name: 'Conference Room A',
          building: 'Main Building',
          floor: '2nd Floor',
        },
      },
      update: {},
      create: {
        name: 'Conference Room A',
        building: 'Main Building',
        floor: '2nd Floor',
        capacity: 20,
        isAvailable: true,
        videoEnabled: true,
        amenities: ['projector', 'whiteboard', 'video', 'phone'],
      },
    }),
    prisma.meetingRoom.upsert({
      where: {
        name_building_floor: {
          name: 'Board Room',
          building: 'Main Building',
          floor: '3rd Floor',
        },
      },
      update: {},
      create: {
        name: 'Board Room',
        building: 'Main Building',
        floor: '3rd Floor',
        capacity: 15,
        isAvailable: true,
        videoEnabled: true,
        amenities: ['projector', 'whiteboard', 'video'],
      },
    }),
    prisma.meetingRoom.upsert({
      where: {
        name_building_floor: {
          name: 'Small Meeting Room 1',
          building: 'Annex Building',
          floor: '1st Floor',
        },
      },
      update: {},
      create: {
        name: 'Small Meeting Room 1',
        building: 'Annex Building',
        floor: '1st Floor',
        capacity: 8,
        isAvailable: true,
        videoEnabled: true,
        amenities: ['whiteboard', 'video'],
      },
    }),
  ]);
  console.log('✅ Created', rooms.length, 'meeting rooms');

  // Create Vehicle
  const vehicle = await prisma.vehicle.upsert({
    where: { licensePlate: 'ABC-1234' },
    update: {},
    create: {
      licensePlate: 'ABC-1234',
      vehicleType: 'car',
      make: 'Toyota',
      model: 'Camry',
      year: 2020,
      color: 'Blue',
      ownerName: 'John Doe',
      ownerEmail: 'john.doe@government.sl',
      ownerPhone: '+23212345678',
      ministry: 'Ministry of Health',
      department: 'Administration',
      status: 'APPROVED',
      expiryDate: new Date('2025-12-31'),
    },
  });
  console.log('✅ Created vehicle:', vehicle.licensePlate);

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📝 Login Credentials:');
  console.log('   Admin: admin@government.sl / admin123');
  console.log('   Ministry Admin: ministry.admin@health.gov.sl / admin123');
  console.log('   Security: security@government.sl / admin123');
  console.log('   Employee: employee@government.sl / admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

