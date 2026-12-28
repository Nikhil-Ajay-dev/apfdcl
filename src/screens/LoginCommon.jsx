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
  Button,
  Modal,
  Linking,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import {
  commonAPICall,
  EMPLOYEEREG,
  EMPLOYEEREGOTP,
  GENERATE_CAPTCHA,
  LOGIN_END_POINT,
  LOGOUT_END_POINT,
  myAxios,
  myAxiosLogin,
} from "../utils/utils";
import { useDispatch } from "react-redux";
import { login } from "../actions";
import {
  showErrorToast,
  showInfoToast,
  showSuccessToast,
} from "../utils/showToast";
import React, { useEffect, useRef, useState } from "react";
import { ErrorMessage, useFormik } from "formik";
import * as Yup from "yup";
import apfdcllogo from "../../assets/apfdcllogo.png";
import bgVideo from "../../assets/videoplayback.mp4";

const { width } = Dimensions.get("window");

// ─────────────────────────────────────────────────────────────
// APFDCL THEME (Forest Green)
// ─────────────────────────────────────────────────────────────
const THEME = {
  primary: "#1b4332",       // deep forest green
  secondary: "#2d6a4f",     // forest green
  accent: "#95d5b2",        // soft mint
  accentLight: "#d8f3dc",   // very light mint
  overlay: "rgba(12, 38, 26, 0.72)",
  background: "#f4f9f6",
  textDark: "#1f2937",
  textLight: "#6b7280",
};

// ─────────────────────────────────────────────────────────────
// DIRECT APFDCL LOGIN (no role selection)
// ─────────────────────────────────────────────────────────────
const LoginCommon = ({ navigation, onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [deptCaptcha, setDeptCaptcha] = useState("");
  const [storedCaptchaId, setStoredCaptchaId] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({
    username: "",
    password: "",
    deptCaptcha: "",
  });

  const dispatch = useDispatch();

  // ── expo-video player ──
  const player = useVideoPlayer(bgVideo, (player) => {
    player.loop = true;
    player.muted = false;
    player.play();
  });

  const encodeBase64 = (value) => {
    try {
      if (typeof btoa === "function") return btoa(value);
      if (global?.btoa) return global.btoa(value);
      return value;
    } catch {
      return value;
    }
  };

  const validateForm = () => {
    const newErrors = { username: "", password: "", deptCaptcha: "" };
    let valid = true;

    if (!username.trim()) {
      newErrors.username = "Username is required";
      valid = false;
    } else if (username.trim().length < 4) {
      newErrors.username = "Username must be at least 4 characters";
      valid = false;
    } else if (username.trim().length > 18) {
      newErrors.username = "Username must be less than 18 characters";
      valid = false;
    }

    if (!password.trim()) {
      newErrors.password = "Password is required";
      valid = false;
    } else if (password.trim().length < 6) {
      newErrors.password = "Password must be at least 6 characters";
      valid = false;
    }

    if (!deptCaptcha.trim()) {
      newErrors.deptCaptcha = "Captcha is required";
      valid = false;
    } else if (deptCaptcha.trim().length !== 6) {
      newErrors.deptCaptcha = "Captcha must be exactly 6 characters";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const generateCaptcha = async () => {
    try {
      const response = await commonAPICall(GENERATE_CAPTCHA, {}, "get", dispatch);
      setCaptchaImage(response?.data?.captcha || "");
      setStoredCaptchaId(response?.data?.captchaId || "");
    } catch (error) {
      console.log("Captcha error:", error);
    }
  };

  const logoutUser = async () => {
    try {
      await myAxios.get(`${LOGOUT_END_POINT}?type=HOMEPAGE`);
    } catch (error) {
      console.log("Logout skipped:", error?.message);
    }
  };

  useEffect(() => {
    logoutUser();
    generateCaptcha();
  }, []);

  const getLogin = async () => {
    if (!validateForm()) return;
    setLoading(true);

    const values = {
      username: username.trim(),
      password: encodeBase64(password),
      deptCaptcha: deptCaptcha.trim(),
      storedCaptchaId,
      latitude: null,
      longitude: null,
      loginSource: "mobile",
    };

    try {
      const response = await myAxiosLogin.post(LOGIN_END_POINT, values);

      if (response.status === 200) {
        const payload = {
          isLoggedIn: true,
          isDefaultPassword: response.data.isDefaultPassword,
          isProfileUpdated: response.data.isProfileUpdated,
          officerName: response.data.officerName,
          mobile: response.data.mobile,
          parents: response.data.parents,
          services: response.data.services,
          roleId: response.data.roleId,
          userId: response.data.userId,
          username: response.data.username,
          token: response.data.token,
          roleName: response.data.roleName,
          photoPath: response.data.photoPath,
          lastLoginTime: response.data.lastLoginTime,
          uuid: response.data.uuid,
          lastLogoutTime: response.data.lastLogoutTime,
          lastFailureAttemptTime: response.data.lastFailureAttemptTime,
          passwordSinceUpdated: response.data.passwordSinceUpdated,
          latitude: response.data.latitude,
          longitude: response.data.longitude,
          loginLocation: response.data.location,
        };

        dispatch(login(payload));

        const currentTime = new Date().getHours();
        let welcomeMsg = "";
        if (currentTime >= 5 && currentTime < 12) {
          welcomeMsg = "Good morning! Welcome to APFDCL — together we grow greener!";
        } else if (currentTime >= 12 && currentTime < 18) {
          welcomeMsg = "Good afternoon! Welcome to APFDCL — nurturing forests for a better tomorrow.";
        } else {
          welcomeMsg = "Good evening! Welcome to APFDCL — protecting nature, empowering communities.";
        }
        showSuccessToast(welcomeMsg);

        if (
          parseInt(response?.data?.passwordSinceUpdated) >= 85 &&
          parseInt(response?.data?.passwordSinceUpdated) < 90
        ) {
          showInfoToast(
            `Your password will expire in ${
              90 - response.data.passwordSinceUpdated
            } days. Please update it soon.`
          );
        }

        if (onLoginSuccess) {
          onLoginSuccess();
        } else {
          navigation.navigate("Home");
        }
      } else {
        showErrorToast("Please enter valid credentials");
      }
    } catch (error) {
      if (error.response) {
        setCaptchaImage(error.response?.data?.captcha || "");
        setStoredCaptchaId(error.response?.data?.captchaId || "");
        showErrorToast(error.response?.data?.message || "Please enter valid credentials");
      } else {
        showErrorToast(error.message || "Something went wrong");
      }
      console.log("Error during authentication:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* ── Background Video (expo-video) ── */}
      <VideoView
        style={styles.backgroundVideo}
        player={player}
        contentFit="cover"
        nativeControls={false}
      />
      {/* ── Dark overlay so the card stays readable ── */}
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
          {/* APFDCL sign-in */}
          <View style={styles.card}>
            <View style={styles.headerSection}>
              <Image source={apfdcllogo} style={styles.loginLogo} resizeMode="contain" />
              {/* <Text style={styles.title}>Login</Text> */}
              {/* <Text style={styles.subtitle}>
                Sign in with your username and password
              </Text> */}
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
              
              {/* USERNAME */}
              <View style={styles.fieldBlock}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.username ? styles.inputWrapperError : null,
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={THEME.secondary}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    placeholder="Username"
                    placeholderTextColor="#9ca3af"
                    style={styles.input}
                    value={username}
                    onChangeText={(text) => {
                      setUsername(text);
                      if (errors.username) setErrors({ ...errors, username: "" });
                    }}
                    maxLength={18}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    blurOnSubmit={false}
                  />
                </View>
                {errors.username ? (
                  <Text style={styles.errorText}>{errors.username}</Text>
                ) : null}
              </View>

              {/* PASSWORD
              <View style={styles.fieldBlock}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.password ? styles.inputWrapperError : null,
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={THEME.secondary}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    placeholder="Password"
                    placeholderTextColor="#9ca3af"
                    style={styles.input}
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (errors.password) setErrors({ ...errors, password: "" });
                    }}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color={THEME.textLight}
                    />
                  </TouchableOpacity>
                </View>
                {errors.password ? (
                  <Text style={styles.errorText}>{errors.password}</Text>
                ) : null}
              </View>

              CAPTCHA
              <View style={styles.fieldBlock}>
                <View style={styles.captchaRow}>
                  <View
                    style={[
                      styles.captchaInputWrapper,
                      errors.deptCaptcha ? styles.inputWrapperError : null,
                    ]}
                  >
                    <TextInput
                      placeholder="Captcha"
                      placeholderTextColor="#9ca3af"
                      style={styles.input}
                      value={deptCaptcha}
                      onChangeText={(text) => {
                        setDeptCaptcha(text);
                        if (errors.deptCaptcha) setErrors({ ...errors, deptCaptcha: "" });
                      }}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={6}
                    />
                  </View>

                  <View style={styles.captchaBox}>
                    {captchaImage ? (
                      <Image
                        source={{ uri: captchaImage }}
                        style={styles.captchaImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Text style={styles.captchaPlaceholderText}>Loading...</Text>
                    )}
                  </View>

                  <TouchableOpacity
                    onPress={generateCaptcha}
                    style={styles.refreshBtn}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="refresh" size={20} color={THEME.primary} />
                  </TouchableOpacity>
                </View>
                {errors.deptCaptcha ? (
                  <Text style={styles.errorText}>{errors.deptCaptcha}</Text>
                ) : null}
              </View> */}

              {/* LOGIN BUTTON */}
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  loading ? styles.loginButtonDisabled : null,
                ]}
                onPress={getLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.loginText}>Login</Text>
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

            <Text style={styles.footerNote}>Government of Andhra Pradesh</Text>
          </View>

          <View style={styles.bottomSpacing} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginCommon;

// ─────────────────────────────────────────────────────────────
// STYLES (Merged: Premium Login + Original Registration)
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flexOne: { flex: 1 },

  screen: { flex: 1, backgroundColor: "#000" },

  // ── Video background ──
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
    // backgroundColor: "rgba(12, 38, 26, 0.55)",
  },

  submitButtonText: { color: "white" },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
    position: "relative",
    overflow: "hidden",
  },

  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    opacity: 0.85,
  },

  apfdclOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(12, 38, 26, 0.75)",
  },

  // Generic overlay (used by registration screen)
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(30, 58, 95, 0.85)",
  },

  backgroundLayerTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "42%",
    backgroundColor: "#1e3a5f",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },

  backgroundLayerMiddle: {
    position: "absolute",
    top: "24%",
    left: -20,
    right: -20,
    height: 180,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 50,
    transform: [{ rotate: "-6deg" }],
  },

  // 🌿 Decorative shapes
  topDecorationOne: {
    position: "absolute",
    top: -35,
    right: -25,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(149, 213, 178, 0.18)",
  },
  topDecorationTwo: {
    position: "absolute",
    top: 95,
    left: -48,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(45, 106, 79, 0.35)",
  },
  bottomDecoration: {
    position: "absolute",
    bottom: 55,
    right: -45,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(149, 213, 178, 0.15)",
  },
  bottomDecorationTwo: {
    position: "absolute",
    bottom: 10,
    left: -35,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(45, 106, 79, 0.3)",
  },

  // 🌿 Card — semi-transparent so the video peeks through softly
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

  cardGlow: {
    position: "absolute",
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(27, 67, 50, 0.10)",
  },

  headerSection: {
    alignItems: "center",
    marginBottom: 24,
  },

  loginLogo: { width: "82%", height: 150, marginBottom: 18 },

  logoWrapper: { alignItems: "center", marginBottom: 10 },

  logoOuterRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(149, 213, 178, 0.18)",
    justifyContent: "center",
    alignItems: "center",
  },

  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "#1b4332",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1b4332",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 6,
  },

  deptName: {
    fontSize: 22,
    fontWeight: "900",
    color: THEME.primary,
    letterSpacing: 4,
    marginBottom: 8,
    textAlign: "center",
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    textAlign: "left",
    alignSelf: "stretch",
    color: "white",
    marginBottom: 8,
    letterSpacing: 0.3,
  },

  subtitle: {
    fontSize: 15,
    color: "white",
    textAlign: "left",
    alignSelf: "stretch",
    lineHeight: 22,
    fontWeight: "500",
    marginBottom: 10,
  },

  subtitleEn: {
    fontSize: 12,
    color: "#9ca3af",
  },

  formSection: {
    marginBottom: 10,
  },

  fieldBlock: { marginBottom: 18 },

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

  captchaInputWrapper: {
    flex: 1.2,
    height: 54,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    justifyContent: "center",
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

  eyeButton: { padding: 8, marginLeft: 4 },

  captchaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  captchaBox: {
    flex: 1.2,
    height: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    overflow: "hidden",
  },

  captchaImage: { width: "100%", height: 40 },

  captchaPlaceholderText: {
    color: THEME.textLight,
    fontSize: 12,
    fontWeight: "600",
  },

  refreshBtn: {
    width: 46,
    height: 54,
    borderRadius: 8,
    backgroundColor: "#e8f5e9",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.accent,
  },

  loginButton: {
    width: "100%",
    height: 54,
    backgroundColor: "#008b19",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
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

  optionCard: {
    minHeight: 74,
    borderRadius: 18,
    backgroundColor: "#f8fbff",
    borderWidth: 1,
    borderColor: "#d7e3ff",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 14,
  },

  optionIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#eaf1ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  optionTextWrap: { flex: 1 },

  optionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 3,
  },

  optionSubTitle: { fontSize: 12, color: "#64748b" },

  actionButtonPrimary: {
    height: 56,
    backgroundColor: "#1b4332",
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    marginTop: 10,
  },

  actionButtonPrimaryText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 8,
  },

  actionButtonSecondary: {
    height: 56,
    backgroundColor: "#d8f3dc",
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#95d5b2",
    marginTop: 4,
  },

  actionButtonSecondaryText: {
    color: "#1b4332",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 8,
  },

  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 14,
  },

  backBtnText: {
    color: "#1b4332",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 6,
  },

  eshramButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
    borderRadius: 12,
    marginTop: 1,
  },

  eshramText: {
    fontSize: 16,
    fontWeight: "700",
    color: "blue",
    textAlign: "center",
    textDecorationLine: "underline",
  },

  termsContainer: { marginBottom: 20, paddingHorizontal: 4 },

  checkboxWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#1b4332",
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  checkboxChecked: {
    backgroundColor: "#1b4332",
    borderColor: "#1b4332",
  },

  termsText: {
    flex: 1,
    fontSize: 13,
    color: "#2d3a5e",
    lineHeight: 18,
  },

  termsLink: {
    color: "#1b4332",
    fontWeight: "600",
    textDecorationLine: "underline",
  },

  sendOtpButton: {
    backgroundColor: "#2ecc71",
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    marginTop: 10,
  },

  sendOtpButtonDisabled: { opacity: 0.7 },

  sendOtpText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  otpContainer: { marginBottom: 20, marginTop: 10 },

  otpLabel: {
    fontSize: 14,
    color: "#2d3a5e",
    marginBottom: 10,
    fontWeight: "500",
  },

  otpInputsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 8,
  },

  otpInput: {
    width: 45,
    height: 50,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    color: "#1e293b",
    backgroundColor: "#f8fafc",
  },

  otpInputError: {
    borderColor: "#ef4444",
    borderWidth: 2,
  },

  resendOtpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },

  resendOtpText: { fontSize: 14, color: "#64748b" },

  resendOtpLink: {
    fontSize: 14,
    color: "#1b4332",
    fontWeight: "600",
  },

  resendOtpDisabled: { color: "#94a3b8" },

  loginButtonHidden: { opacity: 0.5 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  modalHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1b4332",
  },

  modalCloseButton: { padding: 4 },

  modalSubtitle: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 24,
    textAlign: "center",
  },

  modalOtpContainer: { marginBottom: 24 },

  modalSubmitButton: {
    backgroundColor: "#1b4332",
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },

  submitButtonDisabled: { opacity: 0.7 },

  footerNote: {
    marginTop: 24,
    textAlign: "center",
    fontSize: 11,
    color: "#9ca3af",
    letterSpacing: 0.5,
    fontWeight: "500",
  },
});