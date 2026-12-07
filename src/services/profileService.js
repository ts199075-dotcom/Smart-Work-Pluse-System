import apiRequest from "./api";

// Get current user's profile
export const getMyProfile = async () => {
  return apiRequest("/Profile/ShowProfile", {
    method: "GET",
  });
};

// Update current user's profile.
// The backend action binds [FromForm] UpdateProfileResponse and its ImageUrl is
// an optional IFormFile, so this has to be multipart. The picture is only sent
// when one was picked: an empty file field would arrive as the string "null"
// and fail binding.
export const updateMyProfile = async (profileData) => {
  const formData = new FormData();

  formData.append("FullName", profileData.fullName ?? "");
  formData.append("Phone", profileData.phone ?? "");
  formData.append("Gavernate", profileData.gavernate ?? "");
  formData.append("City", profileData.city ?? "");
  formData.append("gender", String(profileData.gender ?? 0));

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
