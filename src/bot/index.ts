import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { Player } from 'discord-player';
import { DefaultExtractors } from '@discord-player/extractor';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import '../config/env'; // Validate env on startup

dotenv.config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences
    ]
});

// @ts-ignore
client.commands = new Collection();

const player = new Player(client);
player.extractors.loadMulti(DefaultExtractors);

player.events.on('playerStart', (queue, track) => {
    // @ts-ignore
    queue.metadata.channel.send(`🎵 Now playing: **${track.title}** by **${track.author}**`);
});

player.events.on('error', (queue, error) => {
    console.error(`Error emitted from the queue: ${error.message}`);
});

player.events.on('playerError', (queue, error) => {
    console.error(`Error emitted from the connection: ${error.message}`);
});

const loadCommands = () => {
    const commandsPath = path.join(__dirname, 'commands');
    // We will create this directory shortly
    if (!fs.existsSync(commandsPath)) fs.mkdirSync(commandsPath, { recursive: true });

    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath).default;
        if ('data' in command && 'execute' in command) {
            // @ts-ignore
            client.commands.set(command.data.name, command);
        } else {
            console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
        }
    }
};

client.once('ready', () => {
    console.log(`Bot logged in as ${client.user?.tag}`);
    loadCommands();
});

import handlePresenceUpdate from './events/presenceUpdate';
client.on('presenceUpdate', handlePresenceUpdate);

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    // @ts-ignore
    const command = client.commands.get(interaction.commandName);

    if (!command) return;

    try {
        await command.execute(interaction, player);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
