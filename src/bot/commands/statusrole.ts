import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default {
    data: new SlashCommandBuilder()
        .setName('statusrole')
        .setDescription('Configure the status role system.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Set the configuration for status roles.')
                .addStringOption(option =>
                    option.setName('keyword')
                        .setDescription('Text that must appear in the status')
                        .setRequired(true))
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('Role to assign')
                        .setRequired(true))
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Log channel')
                        .setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove the configuration for the server.')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View the current configuration.')
        ),

    async execute(interaction: ChatInputCommandInteraction) {
        if (!interaction.guild) {
            return await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
        }

        const subcommand = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        try {
            if (subcommand === 'set') {
                const keyword = interaction.options.getString('keyword')!;
                const role = interaction.options.getRole('role')!;
                const channel = interaction.options.getChannel('channel')!;

                // Check bot hierarchy
                const botMember = await interaction.guild.members.fetch(interaction.client.user.id);
                if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
                    return await interaction.editReply('❌ I need the **Manage Roles** permission to assign roles.');
                }

                // Compare highest role position (since role is API type, we need to cast or get from cache)
                const guildRole = interaction.guild.roles.cache.get(role.id);
                if (guildRole && botMember.roles.highest.position <= guildRole.position) {
                    return await interaction.editReply(`❌ My highest role must be placed higher than **${guildRole.name}** in the server hierarchy to assign it.`);
                }

                await prisma.guildConfig.upsert({
                    where: { guildId: interaction.guild.id },
                    create: {
                        guildId: interaction.guild.id,
                        roleId: role.id,
                        channelId: channel.id,
                        keyword: keyword
                    },
                    update: {
                        roleId: role.id,
                        channelId: channel.id,
                        keyword: keyword
                    }
                });

                const embed = new EmbedBuilder()
                    .setTitle('✅ Status Role Configured')
                    .setDescription(`Users with **"${keyword}"** in their custom status will now receive the <@&${role.id}> role. Logs will be sent to <#${channel.id}>.`)
                    .setColor('Green');

                await interaction.editReply({ embeds: [embed] });
            }
            else if (subcommand === 'remove') {
                const existing = await prisma.guildConfig.findUnique({ where: { guildId: interaction.guild.id } });
                if (!existing) {
                    return await interaction.editReply('❌ There is no status role configured for this server.');
                }

                await prisma.guildConfig.delete({ where: { guildId: interaction.guild.id } });
                await interaction.editReply('✅ The status role configuration has been removed.');
            }
            else if (subcommand === 'view') {
                const config = await prisma.guildConfig.findUnique({ where: { guildId: interaction.guild.id } });
                if (!config) {
                    return await interaction.editReply('There is no active status role configuration for this server.');
                }

                const embed = new EmbedBuilder()
                    .setTitle('⚙️ Current Status Role Configuration')
                    .addFields(
                        { name: 'Keyword', value: `"${config.keyword}"`, inline: true },
                        { name: 'Role', value: `<@&${config.roleId}>`, inline: true },
                        { name: 'Log Channel', value: `<#${config.channelId}>`, inline: true }
                    )
                    .setColor('Blue');

                await interaction.editReply({ embeds: [embed] });
            }
        } catch (error) {
            console.error(error);
            await interaction.editReply('An error occurred while configuring the status role.');
        }
    },
};
