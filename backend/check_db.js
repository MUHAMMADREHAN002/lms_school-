const { pool } = require('./config/database');

async function checkDb() {
  try {
    const [rows] = await pool.query('SELECT id, name, dept_code FROM campuses');
    console.log(rows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkDb();
