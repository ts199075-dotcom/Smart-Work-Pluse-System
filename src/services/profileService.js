import apiRequest from "./api";

// Get current user's profile
export const getMyProfile = async () => {
  return apiRequest("/Profile/ShowProfile", {
    method: "GET",
  });
};

// Update current user's profile.
// The backend action binds [FromQuery] UpdateProfileResponse, so the fields go
// in the query string. It also marks ImageUrl (IFormFile) as required, which a
// query string can never satisfy; that is a backend fix, not a frontend one.
export const updateMyProfile = async (profileData) => {
  const params = new URLSearchParams({
    FullName: profileData.fullName ?? "",
    Phone: profileData.phone ?? "",
    Gavernate: profileData.gavernate ?? "",
    City: profileData.city ?? "",
    gender: String(profileData.gender ?? ""),
  });

  return apiRequest(`/Profile/UpdateProfile?${params.toString()}`, {
    method: "PUT",
  });
};

// Update current user's password
export const updateMyPassword = async (passwordData) => {
  return apiRequest("/Profile/UpdatePassword", {
    method: "PUT",
    body: JSON.stringify({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword,
      confirmPassword: passwordData.confirmPassword,
    }),
  });
};