import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('nowplaying')
        .setDescription('Shows what you are currently listening to on Spotify.'),

    async execute(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const currentlyPlaying = await api.getCurrentlyPlaying();

            if (!currentlyPlaying || !currentlyPlaying.item) {
                return await interaction.editReply('You are not currently listening to anything on Spotify.');
            }

            const track = currentlyPlaying.item;
            const artists = track.artists.map((a: any) => a.name).join(', ');
            const progressMs = currentlyPlaying.progress_ms;
            const durationMs = track.duration_ms;

            const progressStr = `${Math.floor(progressMs / 60000)}:${((progressMs % 60000) / 1000).toFixed(0).padStart(2, '0')}`;
            const durationStr = `${Math.floor(durationMs / 60000)}:${((durationMs % 60000) / 1000).toFixed(0).padStart(2, '0')}`;

            const embed = new EmbedBuilder()
                .setTitle('Now Playing on Spotify 🎧')
                .setDescription(`**[${track.name}](${track.external_urls.spotify})**\nby **${artists}**\n\nAlbum: *${track.album.name}*`)
                .setThumbnail(track.album.images[0]?.url || null)
                .addFields({ name: 'Progress', value: `${progressStr} / ${durationStr}`, inline: true })
                .setColor('#1DB954');

            await interaction.editReply({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while fetching your currently playing track.');
            }
        }
    },
};
