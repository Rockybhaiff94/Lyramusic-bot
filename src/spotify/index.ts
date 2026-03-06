import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID!;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET!;

export class SpotifyAPI {
    private discordId: string;

    constructor(discordId: string) {
        this.discordId = discordId;
    }

    /**
     * Gets a valid access token for the user, refreshing it if necessary.
     */
    private async getValidToken(): Promise<string> {
        const user = await prisma.user.findUnique({
            where: { discordId: this.discordId },
        });

        if (!user || !user.accessToken || !user.refreshToken) {
            throw new Error('User has not linked their Spotify account.');
        }

        // If the token is still valid (give 1 minute buffer), return it
        if (user.tokenExpiry && user.tokenExpiry.getTime() > Date.now() + 60000) {
            return user.accessToken;
        }

        // Otherwise, refresh the token
        const response = await axios.post(
            'https://accounts.spotify.com/api/token',
            new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: user.refreshToken,
                client_id: SPOTIFY_CLIENT_ID,
                client_secret: SPOTIFY_CLIENT_SECRET,
            }).toString(),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            }
        );

        const { access_token, refresh_token, expires_in } = response.data;
        const newExpiry = new Date(Date.now() + expires_in * 1000);
        const newRefreshToken = refresh_token || user.refreshToken; // Sometimes Spotify doesn't return a new refresh token

        await prisma.user.update({
            where: { discordId: this.discordId },
            data: {
                accessToken: access_token,
                refreshToken: newRefreshToken,
                tokenExpiry: newExpiry,
            },
        });

        return access_token;
    }

    /**
     * Generic GET request to Spotify API.
     */
    private async get<T>(endpoint: string): Promise<T> {
        const token = await this.getValidToken();

        const response = await axios.get(`https://api.spotify.com/v1${endpoint}`, {
            headers: { Authorization: `Bearer ${token}` },
        });

        return response.data;
    }

    /* === API Methods === */

    public async getProfile() {
        return this.get<any>('/me');
    }

    public async getLikedSongs(limit = 50) {
        return this.get<any>(`/me/tracks?limit=${limit}`);
    }

    public async getPlaylists(limit = 50) {
        return this.get<any>(`/me/playlists?limit=${limit}`);
    }

    public async getTopTracks(timeRange: 'short_term' | 'medium_term' | 'long_term' = 'short_term', limit = 50) {
        return this.get<any>(`/me/top/tracks?time_range=${timeRange}&limit=${limit}`);
    }

    public async getTopArtists(timeRange: 'short_term' | 'medium_term' | 'long_term' = 'short_term', limit = 50) {
        return this.get<any>(`/me/top/artists?time_range=${timeRange}&limit=${limit}`);
    }

    public async getRecentlyPlayed(limit = 50) {
        return this.get<any>(`/me/player/recently-played?limit=${limit}`);
    }

    public async getCurrentlyPlaying() {
        return this.get<any>('/me/player/currently-playing');
    }

    public async getRecommendations(seedTracks: string[], seedArtists: string[], seedGenres: string[], limit = 20) {
        const params = new URLSearchParams();
        if (seedTracks.length) params.append('seed_tracks', seedTracks.join(','));
        if (seedArtists.length) params.append('seed_artists', seedArtists.join(','));
        if (seedGenres.length) params.append('seed_genres', seedGenres.join(','));
        params.append('limit', limit.toString());

        return this.get<any>(`/recommendations?${params.toString()}`);
    }

    /**
     * Cache the basic user profile data to reduce API calls on frequent commands
     */
    public async cacheUserData() {
        try {
            const [liked, playlists, topTracks, topArtists] = await Promise.all([
                this.getLikedSongs(20),
                this.getPlaylists(20),
                this.getTopTracks('short_term', 20),
                this.getTopArtists('short_term', 20)
            ]);

            await prisma.spotifyCache.upsert({
                where: { discordId: this.discordId },
                create: {
                    discordId: this.discordId,
                    likedSongs: liked.items,
                    playlists: playlists.items,
                    topTracks: topTracks.items,
                    topArtists: topArtists.items,
                    lastUpdated: new Date()
                },
                update: {
                    likedSongs: liked.items,
                    playlists: playlists.items,
                    topTracks: topTracks.items,
                    topArtists: topArtists.items,
                    lastUpdated: new Date()
                }
            });
        } catch (error) {
            console.error(`Failed to cache Spotify data for ${this.discordId}:`, error);
        }
    }
}
