import { createContext, useContext } from "react";
import axios from "axios";

// Get the API URL from environment variables or use a default
const API_URL = import.meta.env.VITE_BACKEND_URL;

// Create proper typed context
export const axiosContext = createContext(null);
export const useAxios = () => useContext(axiosContext);

export const AxiosProvider = ({ children }) => {
  // Create axios instance with default config
  const apiClient = axios.create({
    baseURL: API_URL,
    headers: {
      "Content-Type": "application/json",
    },
    withCredentials: true,
  });

  return (
    <axiosContext.Provider value={apiClient}>
      {children}
    </axiosContext.Provider>
  );
}; 