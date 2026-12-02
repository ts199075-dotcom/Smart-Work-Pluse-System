import apiRequest from "./api";

const FINE_ENDPOINT = "/Fine";

export const getAllFines = async () => {
  return apiRequest(`${FINE_ENDPOINT}/GetAllFine`, {
    method: "GET",
  });
};

export const getFineById = async (id) => {
  return apiRequest(`${FINE_ENDPOINT}/GetFineById/${id}`, {
    method: "GET",
  });
};