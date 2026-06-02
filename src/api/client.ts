import axios from 'axios';

// change this when testing | for emulator use http://10.0.2.2:300 (Android)
const BASE_URL = 'http://192.168.100.214:3000';

const client = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000
});

export default client;