const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

async function audit() {
  try {
    await client.connect();
    console.log('Connected to Database.');
    
    const res = await client.query(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_name ILIKE '%user%' OR table_name ILIKE '%profile%'
    `);
    
    console.log('Tables found:');
    res.rows.forEach(row => console.log(` - ${row.table_schema}.${row.table_name}`));
    
    // Also list all schemas
    const schemaRes = await client.query(`SELECT schema_name FROM information_schema.schemata`);
    console.log('\nAll Schemas:');
    schemaRes.rows.forEach(row => console.log(` - ${row.schema_name}`));

  } catch (err) {
    console.error('Audit failed:', err.message);
  } finally {
    await client.end();
  }
}

audit();
