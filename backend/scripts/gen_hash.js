const bcrypt = require('bcryptjs');

async function gen() {
  const hash = await bcrypt.hash('TenacitySecure123!', 10);
  console.log('HASH:', hash);
}

gen();
