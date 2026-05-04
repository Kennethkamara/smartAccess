const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function listTables() {
  const { data, error } = await supabase.rpc('get_tables_info');
  
  if (error) {
    // If RPC doesn't exist, try a direct query to information_schema
    console.log('RPC failed, trying direct query...');
    const { data: tables, error: queryError } = await supabase
      .from('_prisma_migrations') // Check if prisma even exists
      .select('*')
      .limit(1);
      
    if (queryError) {
      console.log('Could not find _prisma_migrations. Tables might not be created by Prisma.');
    }

    // Try to get all table names
    const { data: allTables, error: listError } = await supabase
      .rpc('exec_sql', { sql_query: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'" });

    if (listError) {
      console.error('Final attempt failed:', listError.message);
    } else {
      console.log('Tables found:', allTables);
    }
  } else {
    console.log('Tables:', data);
  }
}

listTables();
