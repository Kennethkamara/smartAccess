const fs = require('fs');
const path = require('path');

const filesToFix = [
  'src/visitors/visitors.controller.ts',
  'src/visitors/dto/update-visitor-status.dto.ts',
  'src/vehicles/vehicles.controller.ts',
  'src/users/users.controller.ts',
  'src/meetings/meetings.controller.ts',
  'src/desks/desks.controller.ts',
  'src/auth/guards/roles.guard.ts',
  'src/auth/dto/register.dto.ts',
  'src/auth/decorators/roles.decorator.ts',
  'src/appointments/dto/update-appointment-status.dto.ts',
  'src/appointments/appointments.controller.ts',
  'src/admin/admin.controller.ts'
];

filesToFix.forEach(file => {
  const fullPath = path.join(process.cwd(), file);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Calculate relative path to src/common/enums.ts
    const depth = file.split('/').length - 1;
    const relPrefix = '../'.repeat(depth - 1) + 'common/enums';
    
    content = content.replace(/import\s*{([^}]+)}\s*from\s*['"]@prisma\/client['"]/g, (match, p1) => {
      return `import {${p1}} from '${relPrefix}'`;
    });
    
    fs.writeFileSync(fullPath, content);
    console.log(`Fixed ${file}`);
  }
});
