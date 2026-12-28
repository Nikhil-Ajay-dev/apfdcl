// utils/checkSession.js
const USER_DETAILS_KEY = "apfdcl_user_details";

export const getStoredUserDetails = async () => {
  try {
    let raw = null;
    if (typeof localStorage !== "undefined") {
      raw = localStorage.getItem(USER_DETAILS_KEY);
    } else {
      const AsyncStorage =
        require("@react-native-async-storage/async-storage").default;
      raw = await AsyncStorage.getItem(USER_DETAILS_KEY);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // A user is considered "logged in" if we have the minimum identity fields
    if (parsed?.mobileNumber && parsed?.email && parsed?.visitorName) {
      return parsed;
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const hasStoredLogin = async () => {
  return Boolean(await getStoredUserDetails());
};