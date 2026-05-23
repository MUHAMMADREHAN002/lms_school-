const { pool } = require('./config/database');

async function updateDb() {
  try {
    await pool.query('UPDATE campuses SET dept_code = "GUL" WHERE id = 9');
    await pool.query('UPDATE campuses SET dept_code = "DHA" WHERE id = 10');
    await pool.query('UPDATE campuses SET dept_code = "BHR" WHERE id = 11');
    await pool.query('UPDATE campuses SET dept_code = "JHR" WHERE id = 12');
    console.log('Campuses updated successfully!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

updateDb();
