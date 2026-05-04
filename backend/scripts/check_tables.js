const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTables() {
  console.log('Checking for "users" table...');
  const { data: users, error: usersError } = await supabase.from('users').select('*').limit(1);
  if (usersError) console.log('Users table error:', usersError.message);
  else console.log('Found "users" table!');

  console.log('Checking for "profiles" table...');
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('*').limit(1);
  if (profilesError) console.log('Profiles table error:', profilesError.message);
  else console.log('Found "profiles" table!');
  
  console.log('Checking for "User" (lowercase "user") table...');
  const { data: user, error: userError } = await supabase.from('user').select('*').limit(1);
  if (userError) console.log('User table error:', userError.message);
  else console.log('Found "user" table!');
}

checkTables();
