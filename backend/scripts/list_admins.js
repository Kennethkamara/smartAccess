const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

async function list() {
  try {
    await client.connect();
    const res = await client.query(`
      SELECT id, email, ministry, "isVerified", "isActive" 
      FROM users 
      WHERE role = 'MINISTRY_ADMIN'
    `);
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

list();
