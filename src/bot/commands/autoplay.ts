import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMember } from 'discord.js';
import { Player } from 'discord-player';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('autoplay')
        .setDescription('Automatically queues songs recommended by Spotify based on your listening habits.'),

    async execute(interaction: ChatInputCommandInteraction, player: Player) {
        if (!interaction.member || !(interaction.member as GuildMember).voice.channel) {
            return await interaction.reply({ content: 'You must be in a voice channel!', ephemeral: true });
        }

        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const [topTracks, topArtists] = await Promise.all([
                api.getTopTracks('short_term', 2),
                api.getTopArtists('short_term', 2)
            ]);

            const seedTracks = topTracks.items.slice(0, 2).map((t: any) => t.id);
            const seedArtists = topArtists.items.slice(0, 2).map((a: any) => a.id);
            const seedGenres = ['pop', 'hip-hop']; // basic fallback if needed

            const recommendations = await api.getRecommendations(seedTracks, seedArtists, seedGenres, 20);

            if (!recommendations.tracks || recommendations.tracks.length === 0) {
                return await interaction.editReply('Could not generate any recommendations for you right now.');
            }

            const channel = (interaction.member as GuildMember).voice.channel!;

            await interaction.editReply(`🤖 Generating Autoplay using Spotify's Recommendation API...`);

            const queue = player.nodes.create(interaction.guild!, {
                metadata: { channel: interaction.channel },
                leaveOnEmpty: true,
                leaveOnEnd: true,
            });

            if (!queue.connection) await queue.connect(channel);

            let addedCount = 0;
            for (const track of recommendations.tracks) {
                const query = `${track.name} ${track.artists[0]?.name}`;
                const result = await player.search(query, {
                    requestedBy: interaction.user,
                    searchEngine: 'youtube'
                });

                if (result.hasTracks()) {
                    queue.addTrack(result.tracks[0]);
                    addedCount++;
                }
            }

            if (!queue.isPlaying()) await queue.node.play();

            const embed = new EmbedBuilder()
                .setTitle('✨ Spotify Smart Autoplay')
                .setDescription(`Loaded **${addedCount}** curated recommendations into the queue to play non-stop.`)
                .setColor('#1DB954');

            await interaction.followUp({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while generating recommendations.');
            }
        }
    },
};
