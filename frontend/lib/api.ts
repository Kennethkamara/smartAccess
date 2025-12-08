import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

console.log('API Base URL:', baseURL); // Debug log

const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Build error details with explicit property assignment
    const errorDetails: Record<string, any> = {};
    
    // Basic error info
    errorDetails.message = error?.message || 'Unknown error';
    errorDetails.code = error?.code || 'NO_CODE';
    errorDetails.name = error?.name || 'Error';

    // Add response details if available
    if (error?.response) {
      errorDetails.status = error.response.status;
      errorDetails.statusText = error.response.statusText;
      errorDetails.data = error.response.data;
    } else {
      errorDetails.status = 'N/A';
    }

    // Add request details if available
    if (error?.config) {
      errorDetails.url = error.config.url || 'N/A';
      errorDetails.baseURL = error.config.baseURL || 'N/A';
      errorDetails.method = error.config.method?.toUpperCase() || 'N/A';
    } else {
      errorDetails.url = 'N/A';
      errorDetails.baseURL = 'N/A';
      errorDetails.method = 'N/A';
    }

    // Add network error details
    if (error?.code === 'ECONNABORTED') {
      errorDetails.type = 'TIMEOUT';
    } else if (error?.code === 'ERR_NETWORK') {
      errorDetails.type = 'NETWORK_ERROR';
    } else if (!error?.response) {
      errorDetails.type = 'NO_RESPONSE';
    } else {
      errorDetails.type = 'HTTP_ERROR';
    }

    // Log error details in a readable format
    console.error('🚨 API Error:', errorDetails.message);
    console.error('📍 Request:', `${errorDetails.method} ${errorDetails.baseURL}${errorDetails.url}`);
    console.error('🔍 Error Type:', errorDetails.type);
    console.error('📋 Full Details:', errorDetails);
    
    // Provide helpful message for network errors
    if (errorDetails.type === 'NETWORK_ERROR' || errorDetails.type === 'NO_RESPONSE') {
      console.error('💡 Tip: Make sure the backend server is running at', errorDetails.baseURL);
    }
    
    if (error?.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

