import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMember } from 'discord.js';
import { Player } from 'discord-player';
import { SpotifyAPI } from '../../spotify';

export default {
    data: new SlashCommandBuilder()
        .setName('playlist')
        .setDescription('Manage your Spotify playlists.')
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('Shows all your Spotify playlists.')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('play')
                .setDescription('Plays a specific Spotify playlist by exact name or ID.')
                .addStringOption(option =>
                    option.setName('target')
                        .setDescription('Name or Spotify ID/Link of the playlist')
                        .setRequired(true)
                )
        ),

    async execute(interaction: ChatInputCommandInteraction, player: Player) {
        const subcommand = interaction.options.getSubcommand();
        await interaction.deferReply();

        try {
            const api = new SpotifyAPI(interaction.user.id);
            const playlistsResponse = await api.getPlaylists(50);

            if (!playlistsResponse.items || playlistsResponse.items.length === 0) {
                return await interaction.editReply('You don\'t have any Spotify playlists!');
            }

            if (subcommand === 'list') {
                const description = playlistsResponse.items.map((pl: any, i: number) => {
                    return `${i + 1}. **[${pl.name}](${pl.external_urls.spotify})** - ${pl.tracks.total} tracks`;
                }).join('\n');

                const embed = new EmbedBuilder()
                    .setTitle('Your Spotify Playlists')
                    .setDescription(description.slice(0, 4096)) // Discord limit
                    .setColor('#1DB954');

                await interaction.editReply({ embeds: [embed] });
            }
            else if (subcommand === 'play') {
                if (!interaction.member || !(interaction.member as GuildMember).voice.channel) {
                    return await interaction.editReply('You must be in a voice channel to play music!');
                }

                const target = interaction.options.getString('target')!;
                // Find Playlist by Name or URL ID Match
                const playlist = playlistsResponse.items.find((pl: any) => pl.name.toLowerCase() === target.toLowerCase() || target.includes(pl.id));

                if (!playlist) {
                    return await interaction.editReply(`Could not find a playlist named/matching "${target}". Make sure it's in your Spotify library.`);
                }

                const channel = (interaction.member as GuildMember).voice.channel!;

                // Fetch the actual tracks of the playlist since getPlaylists only returns basic info
                const fullPlaylistResponse = await fetch(playlist.href, {
                    headers: {
                        Authorization: `Bearer ${await api['getValidToken']()}` // using private method hack
                    }
                }).then(res => res.json());

                const tracks = fullPlaylistResponse.tracks.items.map((t: any) => t.track);

                await interaction.editReply(`🔍 Loading Playlist **${playlist.name}** (${tracks.length} tracks)...`);

                const queue = player.nodes.create(interaction.guild!, {
                    metadata: { channel: interaction.channel },
                    leaveOnEmpty: true,
                    leaveOnEnd: true,
                });

                if (!queue.connection) await queue.connect(channel);

                let addedCount = 0;
                for (const track of tracks) {
                    if (!track || !track.name || !track.artists) continue;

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
                    .setTitle('🎶 Playlist Loaded')
                    .setDescription(`Started playing **[${playlist.name}](${playlist.external_urls.spotify})**.\n\nSuccessfully added **${addedCount}** songs to the queue.`)
                    .setThumbnail(playlist.images?.[0]?.url || null)
                    .setColor('#1DB954');

                await interaction.followUp({ embeds: [embed] });
            }
        } catch (error: any) {
            if (error.message === 'User has not linked their Spotify account.') {
                await interaction.editReply('You have not linked your Spotify account yet! Use `/linkspotify` first.');
            } else {
                console.error(error);
                await interaction.editReply('An error occurred. Check the console for details.');
            }
        }
    },
};
