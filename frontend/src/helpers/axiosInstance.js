import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: '/api/master-interface', // Set your API base URL here
  timeout: 10000, // Optional: set a timeout for requests
  headers: {
    'Content-Type': 'application/json',
  },
});

export default axiosInstance;
