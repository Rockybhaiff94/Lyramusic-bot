import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMember } from 'discord.js';
import { Player } from 'discord-player';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('playliked')
        .setDescription('Plays your Spotify liked songs in the voice channel.'),

    async execute(interaction: ChatInputCommandInteraction, player: Player) {
        if (!interaction.member || !(interaction.member as GuildMember).voice.channel) {
            return await interaction.reply({ content: 'You must be in a voice channel to play music!', ephemeral: true });
        }

        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            // Fetch multiple pages of liked songs or a single large chunk (e.g., 50)
            const liked = await api.getLikedSongs(50);

            if (!liked.items || liked.items.length === 0) {
                return await interaction.editReply('You don\'t have any liked songs on Spotify!');
            }

            const channel = (interaction.member as GuildMember).voice.channel!;

            await interaction.editReply(`🔍 Loading ${liked.items.length} liked songs...`);

            // To play a list of songs, we iterate and add them to the queue
            // discord-player handles YouTube search automatically via extractors
            const queue = player.nodes.create(interaction.guild!, {
                metadata: {
                    channel: interaction.channel
                },
                leaveOnEmpty: true,
                leaveOnEmptyCooldown: 300000,
                leaveOnEnd: true,
                leaveOnEndCooldown: 300000,
            });

            if (!queue.connection) await queue.connect(channel);

            let addedCount = 0;
            // Iterate over the tracks and search for them on YouTube
            for (const item of liked.items) {
                const track = item.track;
                const query = `${track.name} ${track.artists[0].name}`; // Best query format for accuracy
                const result = await player.search(query, {
                    requestedBy: interaction.user,
                    searchEngine: 'youtube' // Explicitly use youtube source to get audio
                });

                if (result.hasTracks()) {
                    queue.addTrack(result.tracks[0]);
                    addedCount++;
                }
            }

            if (!queue.isPlaying()) await queue.node.play();

            const embed = new EmbedBuilder()
                .setTitle('🎶 Liked Songs Loaded')
                .setDescription(`Successfully added **${addedCount}** songs to the queue.`)
                .setColor('#1DB954');

            await interaction.followUp({ embeds: [embed] });
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred while trying to play your liked songs.');
            }
        }
    },
};
