import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('toptracks')
        .setDescription('Shows your most played tracks.')
        .addStringOption(option =>
            option.setName('time_range')
                .setDescription('Time range for the calculation')
                .addChoices(
                    { name: 'Last 4 Weeks', value: 'short_term' },
                    { name: 'Last 6 Months', value: 'medium_term' },
                    { name: 'All Time', value: 'long_term' }
                )
        ),

    async execute(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const timeRange = (interaction.options.getString('time_range') || 'short_term') as 'short_term' | 'medium_term' | 'long_term';

            const topTracks = await api.getTopTracks(timeRange, 10);

            if (!topTracks.items || topTracks.items.length === 0) {
                return await interaction.editReply('Not enough listening history to determine top tracks.');
            }

            const description = topTracks.items.map((track: any, i: number) => {
                const artists = track.artists.map((a: any) => a.name).join(', ');
                return `${i + 1}. **[${track.name}](${track.external_urls.spotify})** by ${artists}`;
            }).join('\n');

            const timeStrMap = { short_term: 'Last 4 Weeks', medium_term: 'Last 6 Months', long_term: 'All Time' };
            const embed = new EmbedBuilder()
                .setTitle(`Your Top Tracks (${timeStrMap[timeRange]})`)
                .setDescription(description)
                .setColor('#1DB954');

            await interaction.editReply({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while fetching your top tracks.');
            }
        }
    },
};
