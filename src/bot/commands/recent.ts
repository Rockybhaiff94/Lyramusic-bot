import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('recent')
        .setDescription('Shows your recently played songs.'),

    async execute(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const recent = await api.getRecentlyPlayed(10);

            if (!recent.items || recent.items.length === 0) {
                return await interaction.editReply('No recently played songs found.');
            }

            const description = recent.items.map((item: any, i: number) => {
                const track = item.track;
                const artists = track.artists.map((a: any) => a.name).join(', ');
                const playedAt = new Date(item.played_at).toLocaleString();
                return `${i + 1}. **[${track.name}](${track.external_urls.spotify})** by ${artists} \n*(Played at: ${playedAt})*`;
            }).join('\n\n');

            const embed = new EmbedBuilder()
                .setTitle('Recently Played Tracks')
                .setDescription(description)
                .setColor('#1DB954');

            await interaction.editReply({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while fetching your recent tracks.');
            }
        }
    },
};
