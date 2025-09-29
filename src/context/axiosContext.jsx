import { createContext, useContext, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import axios from "axios";

// Get the API URL from environment variables or use a default
const API_URL = import.meta.env.VITE_BACKEND_URL;

// Create proper typed context
export const axiosContext = createContext(null);
export const useAxios = () => useContext(axiosContext);



export const AxiosProvider = ({ children }) => {
  const { getAccessTokenSilently } = useAuth0();
  const [tokenCache, setTokenCache] = useState(null);
  
  // Create axios instance with default config
  const apiClient = axios.create({
    baseURL: API_URL,
    headers: {
      "Content-Type": "application/json",
    },
    withCredentials: true,
  });

  // Add request interceptor to add auth token to requests
  apiClient.interceptors.request.use(
    async (config) => {
      try {
        // Use cached token if available and not expired
        if (!tokenCache || isTokenExpired(tokenCache.decodedToken)) {
          const token = await getAccessTokenSilently({detailedResponse: true});
          const decodedToken = parseJwt(token.id_token);
          setTokenCache({ token: token.id_token, decodedToken });
        }

        if (tokenCache) {
          config.headers.Authorization = `Bearer ${tokenCache.token}`;
        }
      } catch (error) {
        console.error('Error getting access token:', error);
      }
      
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Helper function to decode JWT token
  const parseJwt = (token) => {
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch (error) {
      console.error('Error parsing JWT token:', error);
      return null;
    }
  };

  // Check if token is expired
  const isTokenExpired = (decodedToken) => {
    if (!decodedToken) return true;
    return decodedToken.exp * 1000 < Date.now();
  };

  return (
    <axiosContext.Provider value={apiClient}>
      {children}
    </axiosContext.Provider>
  );
}; 