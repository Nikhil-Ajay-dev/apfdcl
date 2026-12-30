import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Modal,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import {
  commonAPICall,
  CREATESUNKARAMETTABOOKING,
  GENERATE_CAPTCHA,
  LOGOUT_END_POINT,
  myAxios,
  myAxiosLogin,
  SENDOTP,
  SUNKARAMETTAVERIFYOTP,
} from "../utils/utils";
import { useDispatch } from "react-redux";
import { login } from "../actions";
import { showErrorToast, showSuccessToast } from "../utils/showToast";
import React, { useEffect, useRef, useState } from "react";
import apfdcllogo from "../../assets/apfdmain.png";
import bgVideo from "../../assets/videoplayback.mov";

const { width } = Dimensions.get("window");

// ─────────────────────────────────────────────────────────────
// APFDCL THEME (Forest Green)
// ─────────────────────────────────────────────────────────────
const THEME = {
  primary: "#1b4332",
  secondary: "#2d6a4f",
  accent: "#95d5b2",
  accentLight: "#d8f3dc",
  overlay: "rgba(12, 38, 26, 0.72)",
  background: "#f4f9f6",
  textDark: "#1f2937",
  textLight: "#6b7280",
};

// ─────────────────────────────────────────────────────────────
// LOCAL STORAGE (works on web + native)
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

const storageSet = async (key, value) => {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
      return true;
    }
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    await AsyncStorage.setItem(key, value);
    return true;
  } catch (e) {
    return false;
  }
};

const saveUserDetails = async (details) => {
  const payload = {
    mobileNumber: details.mobileNumber || details.mobile || "",
    email: details.email || "",
    visitorName: details.visitorName || "",
    updatedAt: new Date().toISOString(),
  };
  await storageSet(USER_DETAILS_KEY, JSON.stringify(payload));
  return payload;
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

const LoginCommon = ({ navigation, onLoginSuccess }) => {
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({
    mobile: "",
    email: "",
    visitorName: "",
  });

  // ── OTP modal state ──
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef([]);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [pendingVisitorValues, setPendingVisitorValues] = useState(null);

  const dispatch = useDispatch();

  // ── expo-video player ──
  const player = useVideoPlayer(bgVideo, (player) => {
    player.loop = true;
    player.muted = true;
    player.play();
  });

  // ── Prefill form from stored details ──
  useEffect(() => {
    (async () => {
      const saved = await getUserDetails();
      if (saved) {
        if (saved.mobileNumber) setMobile(saved.mobileNumber);
        if (saved.email) setEmail(saved.email);
        if (saved.visitorName) setVisitorName(saved.visitorName);
      }
    })();
  }, []);

  const validateForm = () => {
    const newErrors = { mobile: "", email: "", visitorName: "" };
    let valid = true;

    const trimmedMobile = mobile.trim();
    if (!trimmedMobile) {
      newErrors.mobile = "Mobile number is required";
      valid = false;
    } else if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
      newErrors.mobile = "Enter a valid 10-digit mobile number";
      valid = false;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Email is required";
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Enter a valid email address";
      valid = false;
    }

    const trimmedName = visitorName.trim();
    if (!trimmedName) {
      newErrors.visitorName = "Name is required";
      valid = false;
    } else if (trimmedName.length < 3) {
      newErrors.visitorName = "Name must be at least 3 characters";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  // const logoutUser = async () => {
  //   try {
  //     await myAxios.get(`${LOGOUT_END_POINT}?type=HOMEPAGE`);
  //   } catch (error) {
  //     console.log("Logout skipped:", error?.message);
  //   }
  // };

  // useEffect(() => {
  //   logoutUser();
  // }, []);

  // ── Send OTP ──
  const sendOtp = async () => {
    if (!validateForm()) return;
    setLoading(true);

    const payload = {
      email: email.trim(),
      visitorName: visitorName.trim(),
      mobileNumber: mobile.trim(),
    };

    // Persist details to localStorage so SiteLayout + booking can reuse them

    try {
      const response = await commonAPICall(SENDOTP, payload,"post",dispatch);

      if (response.status === 200) {
       

        setPendingVisitorValues(payload);
        setOtpValues(["", "", "", "", "", ""]);
        setOtpError("");
        setShowOtpModal(true);
      } else {
        showErrorToast(
          response?.data?.message || "Failed to send OTP. Please try again."
        );
      }
    } catch (error) {
      if (error.response) {
        showErrorToast(
          error.response?.data?.message ||
            "Failed to send OTP. Please try again."
        );
      } else {
        showErrorToast(error.message || "Something went wrong");
      }
      console.log("Error during send OTP:", error);
    } finally {
      setLoading(false);
    }
  };

  // ── OTP modal handlers ──
  const closeOtpModal = () => {
    setShowOtpModal(false);
    setOtpError("");
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value;
    setOtpValues(newOtp);
    setOtpError("");

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.nativeEvent.key === "Backspace" && !otpValues[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const resendOtp = async () => {
    if (!pendingVisitorValues) return;
    setOtpLoading(true);
    try {
      const response = await myAxiosLogin.post(SENDOTP, pendingVisitorValues);
      if (response.status === 200) {
        showSuccessToast("OTP resent successfully");
        setOtpValues(["", "", "", "", "", ""]);
        setOtpError("");
      } else {
        showErrorToast(response?.data?.message || "Failed to resend OTP");
      }
    } catch (error) {
      showErrorToast(
        error?.response?.data?.message ||
          error.message ||
          "Something went wrong"
      );
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Verify OTP + create booking ──
  const verifyOtp = async () => {
    const otpCode = otpValues.join("");
    if (otpCode.length !== 6) {
      setOtpError("Please enter the complete 6-digit OTP");
      return;
    }

    setOtpLoading(true);
    setOtpError("");

    try {
      // Booking payload — matches the API contract
      const bookingPayload = {
        visitorName: pendingVisitorValues.visitorName,
        mobileNumber: pendingVisitorValues.mobileNumber,
        email: pendingVisitorValues.email,
        otp: otpCode,
      };

      const response = await myAxios.post(
        SUNKARAMETTAVERIFYOTP,
        bookingPayload
      );

      if (response.status === 200 || response.status === 201) {
        setShowOtpModal(false);

    // await saveUserDetails(payload);


        // Keep the stored details in sync after successful verification
        await saveUserDetails({
          mobileNumber: pendingVisitorValues.mobileNumber,
          email: pendingVisitorValues.email,
          visitorName: pendingVisitorValues.visitorName,
        });

        if (onLoginSuccess) {
          onLoginSuccess({ ...pendingVisitorValues, response: response.data });
        } else {
          navigation.navigate("Home", { response: response.data });
        }
      } else {
        setOtpError(
          response?.data?.message || "Invalid OTP. Please try again."
        );
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error.message ||
        "OTP verification failed";
      setOtpError(msg);
      showErrorToast(msg);
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* ── Background Video ── */}
      <VideoView
        style={styles.backgroundVideo}
        player={player}
        contentFit="cover"
        nativeControls={false}
      />
      <View style={styles.videoOverlay} />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 20}
        enabled
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.card}>
            <View style={styles.headerSection}>
              <Image
                source={apfdcllogo}
                style={styles.loginLogo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.formSection}>
              {/* MOBILE NUMBER */}
              <View style={styles.fieldBlock}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.mobile ? styles.inputWrapperError : null,
                  ]}
                >
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={THEME.secondary}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    placeholder="Mobile Number"
                    placeholderTextColor="#9ca3af"
                    style={styles.input}
                    value={mobile}
                    onChangeText={(text) => {
                      setMobile(text.replace(/[^0-9]/g, ""));
                      if (errors.mobile) setErrors({ ...errors, mobile: "" });
                    }}
                    maxLength={10}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    blurOnSubmit={false}
                  />
                </View>
                {errors.mobile ? (
                  <Text style={styles.errorText}>{errors.mobile}</Text>
                ) : null}
              </View>

              {/* EMAIL */}
              <View style={styles.fieldBlock}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.email ? styles.inputWrapperError : null,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={THEME.secondary}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    placeholder="Email"
                    placeholderTextColor="#9ca3af"
                    style={styles.input}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (errors.email) setErrors({ ...errors, email: "" });
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    blurOnSubmit={false}
                  />
                </View>
                {errors.email ? (
                  <Text style={styles.errorText}>{errors.email}</Text>
                ) : null}
              </View>

              {/* NAME */}
              <View style={styles.fieldBlock}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.visitorName ? styles.inputWrapperError : null,
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={THEME.secondary}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    placeholder="Name"
                    placeholderTextColor="#9ca3af"
                    style={styles.input}
                    value={visitorName}
                    onChangeText={(text) => {
                      setVisitorName(text);
                      if (errors.visitorName)
                        setErrors({ ...errors, visitorName: "" });
                    }}
                    maxLength={40}
                    autoCapitalize="words"
                    autoCorrect={false}
                    returnKeyType="done"
                  />
                </View>
                {errors.visitorName ? (
                  <Text style={styles.errorText}>{errors.visitorName}</Text>
                ) : null}
              </View>

              {/* SEND OTP BUTTON */}
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  loading ? styles.loginButtonDisabled : null,
                ]}
                onPress={sendOtp}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.loginText}>Send OTP</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color="#fff"
                      style={{ marginLeft: 8 }}
                    />
                  </>
                )}
              </TouchableOpacity>
            </View>

        
</View>

          <View style={styles.bottomSpacing} />
          
        </ScrollView>
        <View style={styles.officialCard}>
  <View style={styles.officialIcon}>
    <Ionicons name="shield-checkmark" size={25} color="#15803D" />
  </View>

  <View style={styles.officialContent}>
    <Text style={styles.officialTitle}>
     A.P. FOREST DEVELOPMENT CORPORATION LTD Govt of AndhraPradesh 
    </Text>
     <Text style={styles.officialTitle}>
     Official Mobile App(Website:https://apfdcl.ap.gov.in/)
     </Text>
    <Text style={styles.officialSubtitle}>
      Sunkarametta Wooden Bridge
    </Text>
    <Text style={styles.officialWarning}>
      Beware of fake apps. Download only from official sources.
    </Text>
  </View>
</View> 
        
      </KeyboardAvoidingView>

      {/* ── OTP MODAL ── */}
      <Modal
        visible={showOtpModal}
        animationType="slide"
        transparent
        onRequestClose={closeOtpModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.otpModal}>
            <TouchableOpacity style={styles.otpClose} onPress={closeOtpModal}>
              <Text style={{ fontSize: 20, color: "#64748b" }}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.otpTitle}>Verify OTP 🔐</Text>
            <Text style={styles.otpSub}>
              Enter the 6-digit code sent to {pendingVisitorValues?.mobileNumber}{" "}
              & {pendingVisitorValues?.email}
            </Text>
            <View style={styles.otpRow}>
              {otpValues.map((digit, idx) => (
                <TextInput
                  key={idx}
                  ref={(el) => (otpRefs.current[idx] = el)}
                  style={[
                    styles.otpBox,
                    otpError && { borderColor: "#dc3545" },
                  ]}
                  value={digit}
                  onChangeText={(v) => handleOtpChange(idx, v)}
                  onKeyPress={(e) => handleOtpKeyDown(idx, e)}
                  keyboardType="number-pad"
                  maxLength={1}
                />
              ))}
            </View>
            {otpError ? <Text style={styles.otpError}>{otpError}</Text> : null}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginTop: 12,
              }}
            >
              <TouchableOpacity onPress={resendOtp}>
                <Text style={{ color: "#0d7a63", fontWeight: "600" }}>
                  Resend OTP
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={closeOtpModal}>
                <Text style={{ color: "#64748b" }}>Change Mail</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.otpVerifyBtn}
              onPress={verifyOtp}
              disabled={otpLoading}
            >
              {otpLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.otpVerifyText}>Verify & Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default LoginCommon;

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flexOne: { flex: 1 },

  screen: { flex: 1, backgroundColor: "#000" },

  backgroundVideo: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },

  videoOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
    position: "relative",
    overflow: "hidden",
  },

  card: {
    backgroundColor: "transparent",
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    width: "100%",
    maxWidth: 450,
    alignSelf: "center",
    overflow: "hidden",
  },

  headerSection: {
    alignItems: "center",
    marginBottom: 24,
    marginTop:150
  },

  loginLogo: { width: "82%", height: 150, marginBottom: 18 },

  formSection: {
    marginBottom: 10,
  },

  fieldBlock: { marginBottom: 5 },

  inputWrapper: {
    height: 54,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#d1d5db",
    flexDirection: "row",
    alignItems: "center",
  },

  inputWrapperError: {
    borderColor: "#ef4444",
    backgroundColor: "#fef2f2",
  },

  leftIcon: { marginRight: 12 },

  input: {
    flex: 1,
    color: THEME.textDark,
    fontSize: 15,
    fontWeight: "500",
    height: "100%",
  },

  loginButton: {
    width: "100%",
    height: 54,
    backgroundColor: "#008b19",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
    flexDirection: "row",
    shadowColor: "#006b15",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },

  loginButtonDisabled: { opacity: 0.7 },

  loginText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.5,
  },

  errorText: {
    color: "#ef4444",
    marginTop: 6,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "600",
  },

  bottomSpacing: { height: 20 },

  footerNote: {
    marginTop: 24,
    textAlign: "center",
    fontSize: 11,
    color: "#9ca3af",
    letterSpacing: 0.5,
    fontWeight: "500",
  },

  // ── OTP modal styles ──
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  otpModal: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },

  otpClose: {
    alignSelf: "flex-end",
    padding: 4,
  },

  otpTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.textDark,
    textAlign: "center",
    marginTop: 4,
  },

  otpSub: {
    fontSize: 13,
    color: THEME.textLight,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
    lineHeight: 18,
  },

  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },

  otpBox: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: "#d1d5db",
    borderRadius: 8,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: THEME.textDark,
    backgroundColor: "#f9fafb",
  },

  otpError: {
    color: "#dc3545",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },

  otpVerifyBtn: {
    height: 50,
    backgroundColor: THEME.primary,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },

  otpVerifyText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  footerCard: {
  marginHorizontal: 20,
  marginTop: 12,
  paddingVertical: 9,
  paddingHorizontal: 12,
  backgroundColor: '#F8FAFC',
  borderWidth: 0.6,
  borderColor: '#E2E8F0',
  borderRadius: 8,
  alignItems: 'center',
},

footerNote: {
  fontSize: 11,
  fontWeight: '500',
  color: '#334155',
},

footerWarning: {
  fontSize: 10,
  color: '#DC6B45',
  marginTop: 3,
},
officialCard: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#F0FDF4',
  borderWidth: 0.8,
  borderColor: '#BBF7D0',
  paddingVertical: 10,
marginBottom:50,
borderRadius:10,
position:"fixed",
  marginHorizontal:10
  // paddingHorizontal: 12,
  // marginHorizontal: 20,
},

officialIcon: {
  width: 38,
  height: 38,
  borderRadius: 20,
  backgroundColor: '#DCFCE7',
  justifyContent: 'center',
  alignItems: 'center',
  marginRight: 10,
},

officialContent: {
  flex: 1,
},

officialTitle: {
  fontSize: 12,
  fontWeight: '700',
  color: '#166534',
},

officialSubtitle: {
  fontSize: 12,
  color: '#334155',
  marginTop: 2,
},

officialWarning: {
  fontSize: 11,
  color: '#C2410C',
  marginTop: 4,
  lineHeight: 13,
},
});