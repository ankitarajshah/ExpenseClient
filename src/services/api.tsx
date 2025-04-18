import axios from "axios";

const API_BASE_URL = "http://localhost:8000/api";

export const fetchCategories = async (parentId?: string) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/categories/fetch`, {
      params: { parentId },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }
};

export const createCategory = async (categoryData: {
  name: string;
  parentId?: string | null;
}) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/categories`,
      categoryData
    );
    return response.data;
  } catch (error) {
    console.error("Error creating category:", error);
    throw error;
  }
};

export const updateCategory = async (
  categoryId: string,
  categoryData: { name: string }
) => {
  try {
    const response = await axios.put(
      `${API_BASE_URL}/categories/${categoryId}`,
      categoryData
    );
    return response.data;
  } catch (error) {
    console.error("Error updating category:", error);
    throw error;
  }
};

export const updateTransaction = async (
  transactionId: string,
  updateData: any
) => {
  try {
    const response = await axios.put(
      `/transactions/${transactionId}`,
      updateData
    );
    return response.data;
  } catch (error) {
    console.error("Error updating transaction:", error);
    throw error;
  }
};

export const fetchTransaction = async (transactionId: string) => {
  try {
    const response = await axios.get(`/api/transactions/${transactionId}`);

    return response.data;
  } catch (error) {
    console.error("Error fetching transaction:", error);
    throw error;
  }
};
export const createPerson = async (name: string) => {
  const response = await axios.post(`${API_BASE_URL}/persons`, { name });
  return response.data;
};

export const getPersons = async () => {
  const response = await axios.get(`${API_BASE_URL}/persons`);
  return response.data;
};

export const createNewAccount = async (accountName: string) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/accounts`, {
      accountName,
    });

    return response.data;
  } catch (error) {
    console.error("Error creating account:", error);
    throw new Error("Failed to create account");
  }
};
