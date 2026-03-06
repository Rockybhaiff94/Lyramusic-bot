import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Shows your Spotify profile info.'),

    async execute(interaction: ChatInputCommandInteraction) {
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const profile = await api.getProfile();

            const embed = new EmbedBuilder()
                .setTitle(`${profile.display_name}'s Spotify Profile`)
                .setURL(profile.external_urls.spotify)
                .setThumbnail(profile.images?.[0]?.url || null)
                .addFields(
                    { name: 'Followers', value: profile.followers.total.toString(), inline: true },
                    { name: 'Account Type', value: profile.product === 'premium' ? 'Premium 🌟' : 'Free', inline: true },
                    { name: 'Country', value: profile.country, inline: true }
                )
                .setColor('#1DB954');

            await interaction.editReply({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while fetching your profile.');
            }
        }
    },
};
