import axios from 'axios';

const API_BASE_URL = 'http://YOUR_IP_ADDRESS:5000/api/material'; // Replace with your local IP

export const addMaterial = async (materialData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/add`, materialData);
    return response.data;
  } catch (error) {
    console.error("API Error:", error.message);
    throw error;
  }
};
