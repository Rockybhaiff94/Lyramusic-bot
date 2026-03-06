import { Presence, EmbedBuilder, TextChannel, ActivityType } from 'discord.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handlePresenceUpdate(oldPresence: Presence | null, newPresence: Presence) {
    if (!newPresence.guild) return;

    try {
        const config = await prisma.guildConfig.findUnique({
            where: { guildId: newPresence.guild.id }
        });

        if (!config) return;

        // Custom Status is ActivityType.Custom (type 4)
        const newCustomStatus = newPresence.activities.find(activity => activity.type === ActivityType.Custom);
        const oldCustomStatus = oldPresence?.activities.find(activity => activity.type === ActivityType.Custom);

        // If the custom status text didn't change, we skip unnecessary processing.
        // This optimizes performance on large servers.
        if (newCustomStatus?.state === oldCustomStatus?.state) return;

        const member = newPresence.member;
        if (!member) return;

        const role = newPresence.guild.roles.cache.get(config.roleId);
        if (!role) return; // The configured role doesn't exist anymore

        // We check bot permissions. If bot lacks permission, we can't do anything.
        const botMember = await newPresence.guild.members.fetch(newPresence.client.user.id);
        if (!botMember.permissions.has('ManageRoles') || botMember.roles.highest.position <= role.position) {
            return;
        }

        const channel = newPresence.guild.channels.cache.get(config.channelId) as TextChannel | undefined;

        const newTargetKeywordExists = newCustomStatus?.state?.toLowerCase().includes(config.keyword.toLowerCase());
        const hasRole = member.roles.cache.has(role.id);

        if (newTargetKeywordExists && !hasRole) {
            await member.roles.add(role);
            if (channel?.isTextBased()) {
                const embed = new EmbedBuilder()
                    .setTitle('Role Added')
                    .setDescription(`Added **${role.name}** role to **${member.user.tag}** because their status contains "${config.keyword}".`)
                    .addFields({ name: 'Detected Status', value: newCustomStatus?.state || 'Unknown' })
                    .setColor('Green')
                    .setTimestamp();
                await channel.send({ embeds: [embed] }).catch(() => null);
            }
        }
        else if (!newTargetKeywordExists && hasRole) {
            await member.roles.remove(role);
            if (channel?.isTextBased()) {
                const embed = new EmbedBuilder()
                    .setTitle('Role Removed')
                    .setDescription(`Removed **${role.name}** role from **${member.user.tag}** because their status no longer contains "${config.keyword}".`)
                    .addFields({ name: 'New Status', value: newCustomStatus?.state || 'Status Cleared' })
                    .setColor('Red')
                    .setTimestamp();
                await channel.send({ embeds: [embed] }).catch(() => null);
            }
        }
    } catch (error) {
        console.error('Error handling presenceUpdate:', error);
    }
}
