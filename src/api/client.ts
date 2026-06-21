import axios from 'axios';

const client = axios.create({
    baseURL: process.env.EXPO_PUBLIC_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 35000, // Render free tier can take ~30s to cold-start
});

export default client;