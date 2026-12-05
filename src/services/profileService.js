import apiRequest from "./api";

// Get current user's profile
export const getMyProfile = async () => {
  return apiRequest("/Profile/ShowProfile", {
    method: "GET",
  });
};

// Update current user's profile
export const updateMyProfile = async (profileData) => {
  const formData = new FormData();

  formData.append("FullName", profileData.fullName);
  formData.append("Phone", profileData.phone);
  formData.append("Gavernate", profileData.gavernate);
  formData.append("City", profileData.city);
  formData.append("gender", profileData.gender);

  if (profileData.image) {
    formData.append("ImageUrl", profileData.image);
  }

  return apiRequest("/Profile/UpdateProfile", {
    method: "PUT",
    body: formData,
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