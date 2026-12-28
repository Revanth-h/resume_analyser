const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

async function run() {
    try {
        const fetch = (await import('node-fetch')).default;
        
        // 1. Create a dummy pdf
        fs.writeFileSync('test.pdf', 'dummy content');

        // 2. Upload to Python AI Engine directly
        const formData = new FormData();
        formData.append('file', fs.createReadStream('test.pdf'));
        const upRes = await fetch('http://127.0.0.1:8082/api/resumes/upload', {
            method: 'POST',
            body: formData
        });
        const uploadData = await upRes.json();
        
        console.log("=== FINAL RESPONSE FROM PYTHON ===");
        console.log(uploadData);

    } catch (err) {
        console.error(err);
    }
}
run();
