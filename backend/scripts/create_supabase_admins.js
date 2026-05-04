const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdmin(email, password, firstName, lastName, role, ministry = null) {
  console.log(`Creating ${role}: ${email}...`);

  // 1. Create user in Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: email,
    password: password,
    email_confirm: true,
    user_metadata: {
      firstName,
      lastName,
      role
    }
  });

  if (authError) {
    if (authError.message.includes('already exists')) {
      console.log(`User ${email} already exists in Auth.`);
    } else {
      console.error(`Error creating auth user ${email}:`, authError.message);
      return;
    }
  }

  const userId = authData?.user?.id;

  // 2. Upsert into Public User table (if you have one)
  // Most Supabase setups use a trigger, but we'll do it manually to be safe
  if (userId) {
    const { error: dbError } = await supabase
      .from('User') // Note: Prisma uses PascalCase 'User' table
      .upsert({
        id: userId,
        email,
        firstName,
        lastName,
        role,
        ministry,
        isActive: true,
        isVerified: true
      });

    if (dbError) {
      console.error(`Error upserting into public.User table:`, dbError.message);
    } else {
      console.log(`Successfully set up ${role} profile for ${email}`);
    }
  }
}

async function main() {
  const defaultPassword = 'TenacitySecure123!';

  // Create Super Admin
  await createAdmin(
    'superadmin@tenacity.gov', 
    defaultPassword, 
    'Global', 
    'SuperAdmin', 
    'SUPER_ADMIN'
  );

  // Create Ministry Admin
  await createAdmin(
    'admin@education.gov', 
    defaultPassword, 
    'Education', 
    'Admin', 
    'MINISTRY_ADMIN',
    'Ministry of Education'
  );

  console.log('\nRegistration Complete!');
  console.log('Password for both: ', defaultPassword);
}

main();
