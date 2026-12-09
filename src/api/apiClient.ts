import axios, { type AxiosResponse } from "axios";

const API_URL = "http://localhost:8000/api"; 

const headers: Record<string, string> = {
  'Content-Type': 'application/json',
};

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': headers['Content-Type'],
  },
});

// redefine with the appropriate params
export const apiRequest = async <T>(url: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', data?: any): Promise<T> => {
  const response: AxiosResponse<T> = await apiClient({
    url,
    method,
    params: data
  });

  return response.data;
};
