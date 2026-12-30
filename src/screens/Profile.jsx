
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Image,
  Alert,
  Platform,
  ToastAndroid,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { FontAwesome as Icon } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { LOGOUT_END_POINT, myAxios } from "../utils/utils";
import { hideModal, logOut } from "../actions";

/* ============================================================
   LOCAL STORAGE
   ============================================================ */

const USER_DETAILS_KEY = "apfdcl_user_details";

const storageGet = async (key) => {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(key);
    }
    const AsyncStorage =
      require("@react-native-async-storage/async-storage").default;
    return await AsyncStorage.getItem(key);
  } catch (e) {
    return null;
  }
};

const storageRemove = async (key) => {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(key);
      return true;
    }
    const AsyncStorage =
      require("@react-native-async-storage/async-storage").default;
    await AsyncStorage.removeItem(key);
    return true;
  } catch (e) {
    return false;
  }
};

const getUserDetails = async () => {
  const raw = await storageGet(USER_DETAILS_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

const showToast = (msg) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  } else {
    Alert.alert("", msg);
  }
};

/* ============================================================
   PROFILE SCREEN
   ============================================================ */

const ProfileScreen = ({ navigation, route }) => {
  const [user, setUser] = useState({
    mobileNumber: "",
    email: "",
    visitorName: "",
    dob: "",
    gender: "",
  });


   const state = useSelector((state) => state.LoginReducer || {});
  // Logout modal visibility
  const [logoutVisible, setLogoutVisible] = useState(false);

  const loadUserFromCache = useCallback(async () => {
    const cached = await getUserDetails();
    const params = route?.params || {};

    if (cached || params.mobileNumber || params.email) {
      setUser({
        mobileNumber: cached?.mobileNumber || params.mobileNumber || "",
        email: cached?.email || params.email || "",
        visitorName:
          cached?.visitorName ||
          params.visitorName ||
          params.name ||
          "Visitor",
        dob: cached?.dob || params.dob || "",
        gender: cached?.gender || params.gender || "",
      });
    }
  }, [route?.params]);

  useFocusEffect(
    useCallback(() => {
      loadUserFromCache();
    }, [loadUserFromCache]),
  );

  const handleEdit = () => {
    if (navigation?.navigate) {
      try {
        navigation.navigate("EditProfile", { user });
        return;
      } catch (_e) {
        // fall through
      }
    }

    showToast("Edit profile coming soon");
  };

  // Open logout confirmation modal
  const handleLogout = () => {
    setLogoutVisible(true);
  };
const dispatch = useDispatch();
  // Confirm logout
const confirmLogout = async () => {
  if(state.userId === '0081'){
      await myAxios.get(
        `${LOGOUT_END_POINT}?uuid=${state.uuid}&roleName=${state.roleName}&type=USER`,
        {
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        },
      );
 
      dispatch(logOut());
      setLogoutVisible(false);
      // setProfileMenuVisible(false);
      // setSidebarVisible(false);
      dispatch(hideModal());
      
    
await storageRemove(USER_DETAILS_KEY);
    showToast("Logged out");
    if (navigation?.reset) {
      navigation.reset({ index: 0, routes: [{ name: "Login" }] });
    } else if (navigation?.navigate) {
      navigation.navigate("Login");
    }
   
    
  }
    
  await storageRemove(USER_DETAILS_KEY);
    showToast("Logged out");
    if (navigation?.reset) {
      navigation.reset({ index: 0, routes: [{ name: "Login" }] });
    } else if (navigation?.navigate) {
      navigation.navigate("Login");
    }
   
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This will remove your saved profile details from this device. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await storageRemove(USER_DETAILS_KEY);
            showToast("Account details deleted");

            if (navigation?.reset) {
              navigation.reset({
                index: 0,
                routes: [{ name: "Login" }],
              });
            } else if (navigation?.navigate) {
              navigation.navigate("Login");
            }
          },
        },
      ],
    );
  };

  const displayName = state.userId === '0081'?state?.username:user.visitorName?.trim() || "Visitor";

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#c21e1e"
      />

      {/* ================= HEADER ================= */}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ================= AVATAR / PROFILE CARD ================= */}

        <View style={styles.topCard}>
          {/* Avatar */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatarOuter}>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/4140/4140048.png",
                }}
                style={styles.avatar}
                resizeMode="cover"
              />
            </View>
          </View>

          {/* Name */}
          <View style={styles.contactRow}>
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: "#219653" },
              ]}
            >
              <Icon name="user" size={18} color="#fff" />
            </View>

            <Text style={styles.contactText}>
              {displayName || "Name"}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Date of Birth */}
          <View style={styles.contactRow}>
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: "#e67e22" },
              ]}
            >
              <Icon name="calendar" size={18} color="#fff" />
            </View>

            <Text style={styles.contactText}>
              {user.dateOfBirth || "Date of Birth"}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Gender */}
          <View style={styles.contactRow}>
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: "#8e44ad" },
              ]}
            >
              <Icon name="venus-mars" size={18} color="#fff" />
            </View>

            <Text style={styles.contactText}>
              {user.gender || "Gender"}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Mobile */}
          <View style={styles.contactRow}>
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: "#f1c40f" },
              ]}
            >
              <Icon name="phone" size={18} color="#fff" />
            </View>

            <Text style={styles.contactText}>
              {user.mobileNumber || "Mobile Number"}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Email */}
          <View style={styles.contactRow}>
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: "#3498db" },
              ]}
            >
              <Icon name="envelope" size={18} color="#fff" />
            </View>

            <Text style={styles.contactText}>
              {user.email || "Email"}
            </Text>
          </View>

          {/* Logout Button */}
           <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.85}
            >
              
              <Text style={styles.logoutText}><Icon name="sign-out" size={16} color="#fff" />{" "}Log Out</Text>
            </TouchableOpacity>
        </View>
        

        {/* ================= PERSONAL INFO ================= */}

        {/* ================= ACTIONS ================= */}
      </ScrollView>

      {/* ================= LOGOUT CONFIRMATION MODAL ================= */}

      <Modal
        visible={logoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Confirm Logout
            </Text>

            <Text style={styles.modalMessage}>
              Are you sure you want to logout?
            </Text>

            <View style={styles.modalButtons}>
              {/* Cancel Button */}
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.cancelButton,
                ]}
                onPress={() => setLogoutVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              {/* Logout Button */}
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.confirmButton,
                ]}
                onPress={confirmLogout}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmButtonText}>
                  Logout
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ProfileScreen;

/* ============================================================
   STYLES
   ============================================================ */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    // backgroundColor: "#f4f5f7",
  },

  /* HEADER */

  header: {
    backgroundColor: "#c21e1e",
    paddingHorizontal: 14,
    textAlign: "center",
    height: 40,
    display: "flex",
    justifyContent: "center",
    alignContent: "center",
  },

  headerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  headerLangText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#c21e1e",
    lineHeight: 13,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  /* TOP CARD */

  topCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "flex-start",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  avatarWrap: {
    width: "100%",
    alignItems: "center",
  },

  avatarOuter: {
    width: 100,
    height: 100,
    borderRadius: 70,
    backgroundColor: "#eef2f6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    overflow: "hidden",
  },

  avatar: {
    width: "100%",
    height: "100%",
  },

  nameText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    marginTop: 12,
  },

  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fdecec",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-end",
    marginTop: 10,
  },

  editBtnText: {
    color: "#b52b2b",
    fontSize: 14,
    fontWeight: "700",
  },

  /* SECTION HEADERS */

  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 10,
  },

  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#fdecec",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },

  /* PERSONAL INFO CARD */

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  personalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  tile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },

  tileBlue: {
    backgroundColor: "#eef5fb",
    marginRight: 8,
  },

  tilePink: {
    backgroundColor: "#fdeeee",
    marginLeft: 8,
  },

  tileIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  tileLabel: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "600",
    flexShrink: 1,
  },

  /* CONTACT CARD */

  contactCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },

  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },

  contactText: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "600",
    flex: 1,
  },

  divider: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginLeft: 58,
  },

  /* ACTION CARD */

  actionCard: {
    // backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    elevation: 2,
    // shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    
  },

  logoutBtn: {
    display:"flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1245a8",
    paddingVertical: 13,
    borderRadius: 10,
    alignSelf:"flex"
  },

  logoutText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 8,
    textAlign:"center",
    width:100
  },

  deleteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fdecec",
    paddingVertical: 13,
    borderRadius: 10,
    marginLeft: 8,
  },

  deleteText: {
    color: "#d9534f",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 8,
  },

  /* LOGOUT MODAL */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
  },

  modalContent: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 22,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#222",
    textAlign: "center",
    marginBottom: 12,
  },

  modalMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
  },

  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },

  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButton: {
    backgroundColor: "#eeeeee",
  },

  cancelButtonText: {
    color: "#444",
    fontSize: 14,
    fontWeight: "700",
  },

  confirmButton: {
    backgroundColor: "red",
  },

  confirmButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },

  /* BOTTOM BAR */

  bottomBar: {
    backgroundColor: "#c21e1e",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 8,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: Platform.OS === "ios" ? 22 : 8,
  },

  bottomItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },

  bottomLabel: {
    color: "#ffd7d7",
    fontSize: 11,
    marginTop: 3,
    fontWeight: "600",
  },

  bottomLabelActive: {
    color: "#fff",
    fontWeight: "800",
  },
});
