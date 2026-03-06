# Lyramusic Bot 🎵 

A complete, production-ready Discord Music bot that deeply integrates with Spotify. Users can link their authentic Spotify accounts with OAuth 2.0 to play their liked songs, playlists, get automated recommendations, and view their personalized listening statistics.

The application splits into a Discord.js bot that streams audio from YouTube (to respect Spotify Terms of Service) and an Express.js server that handles the Spotify OAuth 2.0 flow. All user tokens are securely stored in PostgreSQL using Prisma ORM.

## Setup Instructions 🚀

### 1. Requirements
- **Node.js**: v18 or later.
- **PostgreSQL**: A running database instance.
- **Discord Bot**: A registered app on the [Discord Developer Portal](https://discord.com/developers/applications).
- **Spotify App**: A registered app on the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).

### 2. Discord App Setup
1. Create an application on the Discord portal.
2. Go to **Bot**, enable all **Privileged Gateway Intents** (Presence, Server Members, Message Content).
3. Get the **Token**, **Client ID**, and **Client Secret**.

### 3. Spotify App Setup
1. Create an app on the Spotify portal.
2. Under "Edit Settings", add your **Redirect URI**. For local development, this is usually `http://localhost:3000/api/auth/callback/spotify`.
3. Get the **Client ID** and **Client Secret**.

### 4. Installation
Clone the repository, then install dependencies:
```bash
npm install
```

### 5. Configuration
Rename the `.env.example` file to `.env` and fill in your credentials:
```env
DISCORD_TOKEN="YOUR_DISCORD_BOT_TOKEN_HERE"
CLIENT_ID="YOUR_DISCORD_BOT_CLIENT_ID_HERE"
CLIENT_SECRET="YOUR_DISCORD_BOT_CLIENT_SECRET_HERE"

SPOTIFY_CLIENT_ID="YOUR_SPOTIFY_CLIENT_ID_HERE"
SPOTIFY_CLIENT_SECRET="YOUR_SPOTIFY_CLIENT_SECRET_HERE"
REDIRECT_URI="http://localhost:3000/api/auth/callback/spotify"

DATABASE_URL="postgresql://postgres:password@localhost:5432/mizumusicbot"
PORT=3000
```

### 6. Database Migration
Apply the database schema locally:
```bash
npx prisma db push
```

### 7. Register Discord Commands
Run this script once (and anytime you add new commands) to register them with Discord:
```bash
npm run deploy-commands
```

### 8. Run Locally
To run both the OAuth server and Discord bot in development mode:
```bash
npm run dev
```
Alternatively, for production builds and deployment:
```bash
npm run build
npm start
```

## Available Commands 🛠️
- `/linkspotify`: Generates your unique Spotify OAuth URL to connect your account.
- `/profile`: Shows an embed with your Spotify profile information.
- `/liked`: Displays your recently liked songs.
- `/playliked`: Automatically connects to your Voice Channel and starts playing your liked songs queue.
- `/playlist list`: Gets a list of all your created and followed playlists.
- `/playlist play <name>`: Queues your selected playlist into the voice channel.
- `/toptracks` & `/topartists`: Your most listened to music stats.
- `/recent` & `/nowplaying`: Your current or historical playback stats.
- `/statusrole set`: Configure a keyword to automatically grant a role when detected in a user's custom status.
- `/statusrole remove`: Disable the automatic status role feature.
- `/statusrole view`: View the current status role configuration for your server.

## Deployment (Railway/Render) ☁️
1. Push this repository to GitHub.
2. Create a new service on Railway or Render, linked to your GitHub.
3. Add a PostgreSQL database add-on.
4. Set the exact same environment variables under the deployment platform's Settings tab.
5. Make sure the Spotify Redirect URI under the Spotify dashboard is updated to use your deployed app's URL.
6. The platforms automatically detect the `build` and `start` scripts in the `package.json`.

---
Happy listening! 🎧
