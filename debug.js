const mysql = require('mysql2/promise');

async function main() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: 'resume_analyser'
    });
    const [rows] = await connection.execute('SELECT analysis_result FROM resumes ORDER BY uploaded_at DESC LIMIT 1');
    if (rows.length > 0) {
        console.log(JSON.stringify(rows[0].analysis_result, null, 2));
    } else {
        console.log("No rows found");
    }
    await connection.end();
}
main().catch(console.error);
