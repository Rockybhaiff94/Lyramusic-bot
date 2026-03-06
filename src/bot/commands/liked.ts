import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('liked')
        .setDescription('Displays your recently liked songs.'),

    async execute(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const liked = await api.getLikedSongs(10); // get top 10

            if (!liked.items || liked.items.length === 0) {
                return await interaction.editReply('You don\'t have any liked songs on Spotify!');
            }

            const description = liked.items.map((item: any, i: number) => {
                const track = item.track;
                const artists = track.artists.map((a: any) => a.name).join(', ');
                return `${i + 1}. **[${track.name}](${track.external_urls.spotify})** by ${artists}`;
            }).join('\n');

            const embed = new EmbedBuilder()
                .setTitle('Your Liked Songs')
                .setDescription(description)
                .setColor('#1DB954');

            await interaction.editReply({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while fetching your liked songs.');
            }
        }
    },
};
