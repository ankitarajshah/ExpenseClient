import axios from "axios";

// Shared API base URL, derived from the environment with a sane local fallback.
// Every network call in the app should build its URL from this constant
// (or from API_TRANSACTIONS_URL below) instead of hardcoding the host.
export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000/api";

export const API_TRANSACTIONS_URL = `${API_BASE_URL}/transactions`;
export const API_CATEGORIES_URL = `${API_BASE_URL}/categories`;
export const API_ACCOUNTS_URL = `${API_BASE_URL}/accounts`;
export const API_PERSONS_URL = `${API_BASE_URL}/persons`;
export const API_TAGS_URL = `${API_BASE_URL}/tags`;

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
      `${API_TRANSACTIONS_URL}/${transactionId}`,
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
    const response = await axios.get(
      `${API_TRANSACTIONS_URL}/${transactionId}`
    );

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

export const createNewAccount = async (name: string, accNumber: string) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/accounts`, {
      name,
      accNumber,
    });

    return response.data;
  } catch (error) {
    console.error("Error creating account:", error);
    throw new Error("Failed to create account");
  }
};
