import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
  BackHandler,
  Alert,
  ToastAndroid,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useDispatch, useSelector } from "react-redux";
import {
  hideLoader,
  hideMessage,
  logOut,
  showModal,
  hideModal,
} from "../actions";

import {
  LOGOUT_END_POINT,
  SERVICE_AUTH_END_POINT,
  myAxios,
} from "../utils/utils";

import SessionTime from "./SessionTime";
import UserMessage from "./UserMessage";

import Icon from "react-native-vector-icons/Feather";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { showInfoToast } from "../utils/showToast";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 52) / 4;
const FALLBACK_PROFILE =
  "https://cdn-icons-png.flaticon.com/512/149/149071.png";

// ─────────────────────────────────────────────────────────────
// LOCAL STORAGE (works on web + native) — SAME KEY AS ProfileScreen
// ─────────────────────────────────────────────────────────────
const USER_DETAILS_KEY = "apfdcl_user_details";

const storageGet = async (key) => {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(key);
    }
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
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
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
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

const clearUserDetails = async () => {
  await storageRemove(USER_DETAILS_KEY);
};

const SiteLayout = ({
  children,
  navigation,
  currentScreenName = "HOME",
  showProfile = true,
}) => {
  const dispatch = useDispatch();
  const state = useSelector((s) => s.LoginReducer);
  const insets = useSafeAreaInsets();

  const {
    username,
    userId,
    roleName,
    roleId,
    parents = [],
    photoPath,
    lastLoginTime,
    lastLogoutTime,
    lastFailureAttemptTime,
    loginLocation,
    activeUsers,
    token,
    uuid,
  } = state;

  // ── Stored visitor details (SAME SHAPE AS ProfileScreen) ──
  const [storedUser, setStoredUser] = useState({
    mobileNumber: "",
    email: "",
    visitorName: "",
    dob: "",
    gender: "",
  });

  const displayName = state.userId === '0081'?state?.username:storedUser.visitorName || "Guest";

  const [selectedParent, setSelectedParent] = useState(null);
  const [selectedChild, setSelectedChild] = useState(null);
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [servicesVisible, setServicesVisible] = useState(false);

  const [activeUsersCount, setActiveUsersCount] = useState(
    Number(activeUsers || 0)
  );
  const [remainingTime, setRemainingTime] = useState(0);
  const [randomTrigger, setRandomTrigger] = useState(Math.random());

  const intervalRef = useRef(null);

  const profileSource = useMemo(() => {
    if (photoPath && typeof photoPath === "string") {
      return { uri: photoPath };
    }
    return { uri: FALLBACK_PROFILE };
  }, [photoPath]);

  useEffect(() => {
    dispatch(hideLoader());
    dispatch(hideMessage());
  }, []);

  // ── Load stored visitor details on mount (SAME KEYS AS ProfileScreen) ──
  useEffect(() => {
    (async () => {
      const saved = await getUserDetails();
      if (saved) {
        setStoredUser({
          mobileNumber: saved.mobileNumber || "",
          email: saved.email || "",
          visitorName: saved.visitorName || "",
          // Accept both dob and dateOfBirth (same fallback as ProfileScreen)
          dob: saved.dob || saved.dateOfBirth || "",
          gender: saved.gender || "",
        });
      }
    })();
  }, []);

  const formatSimpleHtmlText = (value) => {
    if (!value) return "-";
    return String(value)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?[^>]+(>|$)/g, "");
  };

  const serviceAuthentication = useCallback(async () => {
    try {
      const response = await myAxios.get(SERVICE_AUTH_END_POINT);
      if (response.status === 200) {
        const usersCount = parseInt(
          response?.data?.activeusers?.count || 0,
          10
        );
        const remainingSeconds = parseInt(response.data.remainingSeconds);

        setActiveUsersCount(usersCount);
        setRemainingTime(remainingSeconds);
        setRandomTrigger(Math.random());
      }
    } catch (error) {}
  }, []);

  const concurrentLoginDetection = useCallback(async () => {
    try {
      const response = await myAxios.get(SERVICE_AUTH_END_POINT);
      if (response.status === 200) {
        const activeCount = parseInt(
          response?.data?.activeusers?.count || 0,
          10
        );
        setActiveUsersCount(activeCount);
      }
    } catch (error) {
      navigation?.reset?.({
        index: 0,
        routes: [{ name: "Login" }],
      });
    }
  }, [navigation]);

  const showToast = (msg) => {
    if (Platform.OS === "android") ToastAndroid.show(msg, ToastAndroid.SHORT);
    else Alert.alert("", msg);
  };
const handleLogout = async () => {
  if(state.userId === '0081'){
      await myAxios.get(
        `${LOGOUT_END_POINT}?uuid=${uuid}&roleName=${roleName}&type=USER`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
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

  /* ── Hardware back button -> logout popup ── */
  useEffect(() => {
    const onBackPress = () => {
      if (logoutVisible) {
        setLogoutVisible(false);
        return true;
      }
      if (profileMenuVisible) {
        setProfileMenuVisible(false);
        return true;
      }
      if (servicesVisible) {
        if (selectedChild) {
          setSelectedChild(null);
        } else if (selectedParent) {
          setSelectedParent(null);
        } else {
          setServicesVisible(false);
        }
        return true;
      }
      // Default: show logout confirmation
      setLogoutVisible(true);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [
    logoutVisible,
    profileMenuVisible,
    servicesVisible,
    selectedParent,
    selectedChild,
  ]);

  const getIconName = (menuName) => {
    const iconMap = {
      Home: "home",
      "Grievance Registration": "alert-circle",
      "Trade Union Registration": "users",
      "Online Cess Payment": "credit-card",
      "Skill Development": "briefcase",
      "Worker Registration": "user-plus",
      "Establishment Registration": "building",
      "User Services": "user",
      "Change Password": "lock",
      "Profile Update": "edit",
    };
    return iconMap[menuName] || "grid";
  };

  const parentColors = [
    "#4F46E5",
    "#0EA5E9",
    "#10B981",
    "#F97316",
    "#EC4899",
    "#14B8A6",
    "#8B5CF6",
    "#E11D48",
    "#06B6D4",
    "#84CC16",
  ];

  const handleParentPress = (parent) => {
    const hasChildren = parent.childs && parent.childs.length > 0;
    if (hasChildren) {
      setSelectedParent(parent);
      setSelectedChild(null);
    } else if (parent.targeturl) {
      setServicesVisible(false);
      if (parent.targeturl.startsWith("https")) {
        navigation.navigate("WebViewScreen", { url: parent.targeturl });
      } else {
        navigation.navigate(parent.targeturl);
      }
    }
  };

  const handleChildPress = (child) => {
    setSelectedChild(child);
    if (child?.targeturl_c) {
      setServicesVisible(false);
      if (child.targeturl_c.startsWith("https")) {
        navigation.navigate("WebViewScreen", { url: child.targeturl_c });
      } else {
        navigation.navigate(child.targeturl_c);
      }
    }
  };

  const goBackToParents = () => {
    setSelectedParent(null);
    setSelectedChild(null);
  };

  const goBackToChildren = () => {
    setSelectedChild(null);
  };

  const openLogoutPopup = () => {
    setProfileMenuVisible(false);
    setLogoutVisible(true);
  };

  const handleBottomTabPress = (tabId) => {
    if (tabId === "Contact") {
      setServicesVisible(false);
      navigation?.navigate?.("Contact");
      return;
    }
    if (tabId === "Home") {
      setServicesVisible(false);
      setSelectedParent(null);
      setSelectedChild(null);
      navigation?.navigate?.("Home");
      return;
    }
    if (tabId === "MyBookings") {
      setServicesVisible(false);
      navigation?.navigate?.("MyBookings");
      return;
    }
    if (tabId === "Profile") {
      setServicesVisible(false);
      navigation?.navigate?.("Profile");
      return;
    }
  };

const BOTTOM_TABS = [
  { id: "Home", label: "Home", icon: "home-outline" },
  ...(userId === "0081"
    ? []
    : [{ id: "MyBookings", label: "My Bookings", icon: "ticket-outline" }]),
  { id: "Profile", label: "Profile", icon: "person-outline" },
  { id: "Contact", label: "Contact", icon: "person-circle-outline" },
];

  const isChildSelected = !!selectedChild;
  const isParentSelected = !!selectedParent && !selectedChild;

  const getBackButtonText = () => {
    if (isChildSelected) return "Back to Services";
    if (isParentSelected) return "Back to Main Menu";
    return "";
  };

  // ── Header should only be shown on Home ──
  const isHomeScreen =
    currentScreenName === "Home" ||
    currentScreenName === "HOME" ||
    currentScreenName === "SunkaramettaBooking" ||
    currentScreenName === "TicketBooking";

  // ── Back / Home buttons only appear when NOT on Home ──
  const showNavButtons = !isHomeScreen;

  const handleNavBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const handleNavHome = () => {
    setServicesVisible(false);
    setSelectedParent(null);
    setSelectedChild(null);
    navigation?.navigate?.("Home");
  };

  // Bottom safe-area inset (fallback to 0 on web)
  const bottomInset = insets?.bottom || 0;

  return (
    <LinearGradient
      colors={["#d4f5e0", "#ffffff", "#ffffff", "#ffffff"]}
      locations={[0, 0.28, 0.55, 1]}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.gradientBg}
    >
      <StatusBar backgroundColor="transparent" translucent barStyle="dark-content" />

      {/* Include bottom edge so content respects home indicator */}
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <View style={styles.container}>
          {/* ================= TOP HEADER ================= */}
          {isHomeScreen ? (
            <View style={styles.topHeader}>
              <View style={styles.topHeaderCopy}>
                <Text style={styles.hiText}>Hi {displayName}</Text>
                <Text style={styles.welcomeTitle}>
                  Andhra Pradesh Forest Development Corporation Limited
                </Text>
              </View>
            </View>
          ) : showNavButtons ? (
            <>
            <View style={styles.topHeader}>
              <View style={styles.topHeaderCopy}>
                <Text style={styles.hiText}>Hi {displayName}</Text>
                <Text style={styles.welcomeTitle}>
                  Andhra Pradesh Development Corporation Limited
                </Text>
              </View>
            </View>
            <View style={styles.navHeader}>
              <TouchableOpacity
                style={styles.navHeaderBtn}
                onPress={handleNavBack}
                activeOpacity={0.8}
              >
                <Icon name="arrow-left" size={16} color="#000" />
                <Text style={styles.navHeaderBtnText}>Back</Text>
              </TouchableOpacity>

              <Text style={styles.navHeaderTitle}>
                {currentScreenName || ""}
              </Text>

              <TouchableOpacity
                style={styles.navHeaderBtn}
                onPress={handleNavHome}
                activeOpacity={0.8}
              >
                <Icon name="home" size={16} color="#000" />
                <Text style={styles.navHeaderBtnText}>Home</Text>
              </TouchableOpacity>
            </View>
            </>
          ) : null}

          {/* PROFILE MENU */}
          {profileMenuVisible && (
            <View style={styles.profileMenu}>
              <TouchableOpacity
                style={styles.profileMenuItem}
                onPress={() =>
                  dispatch(
                    showModal(
                      <View>
                        <Text style={styles.modalTitle}>Profile Details</Text>
                        <Image
                          source={profileSource}
                          style={styles.modalImage}
                        />
                        <Text style={styles.profileText}>
                          USER ID : {userId || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Name : {storedUser.visitorName || username || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Mobile : {storedUser.mobileNumber || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Email : {storedUser.email || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Date of Birth : {storedUser.dob || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Gender : {storedUser.gender || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Role : {roleName || "-"}
                        </Text>
                        <Text style={styles.profileText}>
                          Last Login : {formatSimpleHtmlText(lastLoginTime)}
                        </Text>
                        <Text style={styles.profileText}>
                          Last Logout : {formatSimpleHtmlText(lastLogoutTime)}
                        </Text>
                        <Text style={styles.profileText}>
                          Last Failure Attempt :{" "}
                          {formatSimpleHtmlText(lastFailureAttemptTime)}
                        </Text>
                        {!!loginLocation && roleId === 1 && (
                          <Text style={styles.profileText}>
                            Login Location : {loginLocation}
                          </Text>
                        )}
                      </View>
                    )
                  )
                }
              >
                <Icon name="user" size={18} color="#111827" />
                <Text style={styles.profileMenuText}>Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.profileMenuItem}
                onPress={openLogoutPopup}
              >
                <Icon name="log-out" size={18} color="#DC2626" />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          )}

          <UserMessage />

          {/* ================= MIDDLE CHILD SCREEN ================= */}
          <ScrollView
            style={styles.body}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.bodyContent,
              // Extra padding so content isn't hidden behind bottom nav
              { paddingBottom: 24 + bottomInset },
            ]}
          >
            {servicesVisible && (
              <View style={styles.servicesDrawer}>
                <View style={styles.servicesHeader}>
                  <Text style={styles.servicesTitle}>Services</Text>
                  <TouchableOpacity onPress={() => setServicesVisible(false)}>
                    <Ionicons name="close" size={22} color="#0F172A" />
                  </TouchableOpacity>
                </View>

                {(selectedParent || selectedChild) && (
                  <TouchableOpacity
                    style={styles.backBtn}
                    onPress={
                      selectedChild ? goBackToChildren : goBackToParents
                    }
                  >
                    <Ionicons name="arrow-back" size={18} color="#fff" />
                    <Text style={styles.backBtnText}>{getBackButtonText()}</Text>
                  </TouchableOpacity>
                )}

                {!selectedParent && (
                  <View style={styles.parentGrid}>
                    {parents.map((parent, index) => {
                      const bg = parentColors[index % parentColors.length];
                      const hasChildren =
                        parent.childs && parent.childs.length > 0;

                      return (
                        <TouchableOpacity
                          key={index}
                          style={[styles.parentCard, { backgroundColor: bg }]}
                          onPress={() => handleParentPress(parent)}
                          activeOpacity={0.85}
                        >
                          <View style={styles.parentIconWrap}>
                            <Icon
                              name={getIconName(parent.menuitemname)}
                              size={18}
                              color="#fff"
                            />
                          </View>
                          <Text style={styles.parentCardText} numberOfLines={2}>
                            {parent.menuitemname}
                          </Text>
                          {hasChildren && (
                            <View style={styles.countBadge}>
                              <Text style={styles.countBadgeText}>
                                {parent.childs.length}
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {selectedParent && !selectedChild && (
                  <>
                    <View style={styles.parentHeaderCard}>
                      <Text style={styles.parentHeaderText}>
                        {selectedParent.menuitemname}
                      </Text>
                    </View>
                    <View style={styles.childrenGrid}>
                      {selectedParent?.childs?.map((child, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.childCard}
                          onPress={() => handleChildPress(child)}
                          activeOpacity={0.85}
                        >
                          <View style={styles.childLeft}>
                            <View style={styles.childIcon}>
                              <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#4F46E5"
                              />
                            </View>
                            <Text style={styles.childText} numberOfLines={2}>
                              {child.menuitemname_c}
                            </Text>
                          </View>
                          <Ionicons
                            name="open-outline"
                            size={18}
                            color="#94A3B8"
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            <View style={styles.childrenWrapper}>{children}</View>
          </ScrollView>

          {/* ================= BOTTOM RED NAVIGATION ================= */}
          <View
            style={[
              styles.bottomNav,
              // Add bottom inset padding so nav isn't cut off by gesture bar
              { height: 76 },
            ]}
          >
            {BOTTOM_TABS.map((tab) => {
              const active =
                (currentScreenName === "SunkaramettaBooking" ||
                  currentScreenName === "TicketBooking" ||
                  currentScreenName === "HOME" ||
                  currentScreenName === "Home") &&
                tab.id === "Home";

              return (
                <TouchableOpacity
                  key={tab.id}
                  style={styles.navItem}
                  activeOpacity={0.8}
                  onPress={() => handleBottomTabPress(tab.id)}
                >
                  <Ionicons
                    name={tab.icon}
                    size={26}
                    color={active ? "#ffffff" : "#ffe4e6"}
                  />
                  <Text
                    style={[styles.navLabel, active && styles.navLabelActive]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </SafeAreaView>

      {/* LOGOUT CONFIRMATION MODAL */}
      <Modal
        visible={logoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Logout</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setLogoutVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleLogout}
              >
                <Text style={styles.confirmButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default SiteLayout;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "transparent",
  },
  gradientBg: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },

  /* TOP PROFILE HEADER (Home only) */
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 14 : 8,
    paddingBottom: -2,
    backgroundColor: "transparent",
    gap: 10,
  },
  topLogo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#ffffff",
  },
  topHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  hiText: {
    fontSize: 16,
    color: "#1f2937",
    fontWeight: "500",
  },
  welcomeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "green",
    marginTop: 2,
  },
  welcomeSubtitle: {
    fontSize: 12,
    color: "#374151",
    marginTop: 3,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roundActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    position: "relative",
  },
  langPrimary: {
    fontSize: 16,
    fontWeight: "800",
    color: "#b91c1c",
  },
  langSecondary: {
    fontSize: 13,
    fontWeight: "700",
    color: "#b91c1c",
    marginLeft: 1,
  },
  bellDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#ef4444",
  },

  /* NAV HEADER (non-Home: Back / title / Home) — transparent, black text */
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    paddingTop: Platform.OS === "android" ? 14 : 8,
    zIndex: 10,
  },
  navHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  navHeaderBtnText: {
    color: "#000",
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 6,
  },
  navHeaderTitle: {
    color: "#000",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  /* PROFILE MENU */
  profileMenu: {
    position: "absolute",
    top: 92,
    right: 14,
    backgroundColor: "#fff",
    width: 180,
    borderRadius: 18,
    paddingVertical: 10,
    zIndex: 999,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  profileMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  profileMenuText: {
    color: "#111827",
    fontWeight: "600",
  },
  logoutText: {
    color: "#DC2626",
    fontWeight: "700",
  },

  /* BODY */
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 24,
  },

  /* SERVICES DRAWER */
  servicesDrawer: {
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  servicesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  servicesTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  parentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  parentCard: {
    width: CARD_WIDTH,
    minHeight: 95,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 10,
    justifyContent: "space-between",
    alignItems: "center",
  },
  parentIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  parentCardText: {
    color: "#fff",
    fontWeight: "700",
    textAlign: "center",
    fontSize: 11,
  },
  countBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "#fff",
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  countBadgeText: {
    color: "#111827",
    fontWeight: "800",
    fontSize: 10,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F172A",
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 12,
    gap: 6,
  },
  backBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  parentHeaderCard: {
    backgroundColor: "#4F46E5",
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
  },
  parentHeaderText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  childrenGrid: {
    gap: 10,
  },
  childCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  childLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  childIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  childText: {
    flex: 1,
    color: "#0F172A",
    fontWeight: "700",
    fontSize: 13,
  },

  childrenWrapper: {
    minHeight: 200,
  },

  /* BOTTOM RED NAV */
  bottomNav: {
    backgroundColor: "#d32019",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -3 },
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  navLabel: {
    fontSize: 12,
    color: "#ffe4e6",
    fontWeight: "600",
    marginTop: 3,
  },
  navLabelActive: {
    color: "#ffffff",
    fontWeight: "800",
  },

  /* MODALS */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: width - 48,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 14,
    color: "#111827",
  },
  modalImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignSelf: "center",
    marginBottom: 16,
  },
  profileText: {
    fontSize: 14,
    color: "#334155",
    marginBottom: 10,
    fontWeight: "500",
  },
  modalMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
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
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f5f5f5",
  },
  confirmButton: {
    backgroundColor: "#DC2626",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});