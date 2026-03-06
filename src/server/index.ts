import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import { URLSearchParams } from 'url';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const prisma = new PrismaClient();

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID!;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET!;
const REDIRECT_URI = process.env.REDIRECT_URI || `http://localhost:${PORT}/api/auth/callback/spotify`;

app.get('/api/auth/callback/spotify', async (req, res) => {
    const code = req.query.code as string;
    const discordId = req.query.state as string;

    if (!code || !discordId) {
        return res.status(400).send('Missing code or state parameter.');
    }

    try {
        const tokenResponse = await axios.post(
            'https://accounts.spotify.com/api/token',
            new URLSearchParams({
                grant_type: 'authorization_code',
                code,
                redirect_uri: REDIRECT_URI,
                client_id: SPOTIFY_CLIENT_ID,
                client_secret: SPOTIFY_CLIENT_SECRET,
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            }
        );

        const { access_token, refresh_token, expires_in } = tokenResponse.data;

        // Get Spotify User ID via the access token
        const profileResponse = await axios.get('https://api.spotify.com/v1/me', {
            headers: { Authorization: `Bearer ${access_token}` },
        });

        const spotifyId = profileResponse.data.id;
        const expiry = new Date(Date.now() + expires_in * 1000);

        // Save to Database
        await prisma.user.upsert({
            where: { discordId },
            create: {
                discordId,
                spotifyId,
                accessToken: access_token,
                refreshToken: refresh_token,
                tokenExpiry: expiry,
                linkedAt: new Date(),
            },
            update: {
                spotifyId,
                accessToken: access_token,
                refreshToken: refresh_token,
                tokenExpiry: expiry,
                linkedAt: new Date(),
            },
        });

        res.send('Successfully linked Spotify to your Discord account! You may close this tab.');
    } catch (error) {
        console.error('Error during Spotify OAuth callback:', error);
        res.status(500).send('An error occurred during authentication.');
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
