import dotenv from 'dotenv';
import 'fs';

dotenv.config();

function validateEnv() {
    const requiredVars = [
        'DISCORD_TOKEN',
        'CLIENT_ID',
        'SPOTIFY_CLIENT_ID',
        'SPOTIFY_CLIENT_SECRET',
        'DATABASE_URL'
    ];

    const missing = requiredVars.filter(envVar => !process.env[envVar]);

    if (missing.length > 0) {
        console.error('❌ Missing the following critical environment variables:');
        console.error(missing.join(', '));
        console.error('Please create a .env file and provide these variables.');
        process.exit(1);
    }
}

validateEnv();
