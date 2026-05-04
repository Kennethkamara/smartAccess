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
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    console.log('Tables found in public schema:');
    res.rows.forEach(row => console.log(` - ${row.table_name}`));
    
  } catch (err) {
    console.error('Audit failed:', err.message);
  } finally {
    await client.end();
  }
}

audit();
