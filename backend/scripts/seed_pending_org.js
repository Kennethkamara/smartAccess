const { Client } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

async function seed() {
  try {
    await client.connect();
    const hashedPassword = await bcrypt.hash('TenacitySecure123!', 10);
    
    await client.query(`
      INSERT INTO users (id, email, password, "firstName", "lastName", role, ministry, "isVerified", "isActive", "createdAt", "updatedAt")
      VALUES (
        '25d1547c-e671-4332-98f7-c421693dd535',
        'admin@mining.gov',
        $1,
        'Sahr',
        'Koroma',
        'MINISTRY_ADMIN',
        'Ministry of Mining',
        false,
        true,
        NOW(),
        NOW()
      )
      ON CONFLICT (email) DO NOTHING
    `, [hashedPassword]);
    
    console.log('Pending organization seeded.');
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

seed();
