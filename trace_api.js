const fs = require('fs');

async function run() {
    try {
        const fetch = (await import('node-fetch')).default;
        
        // 1. Login with the user we created earlier
        const logRes = await fetch('http://localhost:8082/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'nmrevanth945@gmail.com', password: 'password123' }) // Wait, what was the real user's email? nmrevanth945@gmail.com? I don't know the password!
        });
        
    } catch (err) {
        console.error(err);
    }
}
run();
