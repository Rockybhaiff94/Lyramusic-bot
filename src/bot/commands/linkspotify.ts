import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

export default {
    data: new SlashCommandBuilder()
        .setName('linkspotify')
        .setDescription('Connect your Spotify account to the bot.'),

    async execute(interaction: ChatInputCommandInteraction) {
        const scopes = [
            'user-read-private',
            'user-read-email',
            'user-read-playback-state',
            'user-read-currently-playing',
            'user-top-read',
            'user-library-read',
            'playlist-read-private',
            'playlist-read-collaborative',
            'user-follow-read'
        ];

        const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
        // In local development you can use localhost, but ideally you use your production domain
        const REDIRECT_URI = process.env.REDIRECT_URI || `http://localhost:${process.env.PORT || 3000}/api/auth/callback/spotify`;
        const discordId = interaction.user.id;

        const authUrl = `https://accounts.spotify.com/authorize?response_type=code&client_id=${SPOTIFY_CLIENT_ID}&scope=${encodeURIComponent(scopes.join(' '))}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&state=${discordId}`;

        const embed = new EmbedBuilder()
            .setTitle('Connect Spotify Account')
            .setDescription(`Click [here](${authUrl}) to authorize the bot to read your Spotify data.\nThis link is unique to you!`)
            .setColor('#1DB954'); // Spotify Green

        // Ephemeral so nobody else sees their unique link
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
