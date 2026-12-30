import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
  Dimensions,
  Modal,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  commonAPICall,
  LOGIN_END_POINT,
  SENDOTP,
  SUNKARAMETTAVERIFYOTP,
  myAxios,
  myAxiosLogin,
} from "../utils/utils";
import { login } from "../actions";
import { showErrorToast, showSuccessToast } from "../utils/showToast";
import { useNavigation } from "@react-navigation/native";
import { ToastProvider } from "react-native-sprinkle-toast";
import axios from "axios";
import apfdcllogo from "../../assets/apfdmain.png";
import bgVideo from "../../assets/videoplayback.mov";

const { width } = Dimensions.get("window");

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

const USER_DETAILS_KEY = "apfdcl_user_details";

const storageGet = async (key) => {
  try {
    if (typeof localStorage !== "undefined") return localStorage.getItem(key);
    const AsyncStorage =
      require("@react-native-async-storage/async-storage").default;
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
    const AsyncStorage =
      require("@react-native-async-storage/async-storage").default;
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

const LoginCommon = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();

  // ── Default to department login ──
  const [loginType, setLoginType] = useState("department");

  // ═══════════════════════════════════════════════════════════
  // DEPARTMENT LOGIN STATE
  // ═══════════════════════════════════════════════════════════
  const [deptLoading, setDeptLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaImage, setCaptchaImage] = useState("");
  const [storedCaptchaId, setStoredCaptchaId] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const deptValidationSchema = Yup.object({
    username: Yup.string()
      .required("Username is required")
      .min(4, "Username must be at least 4 characters")
      .max(18, "Username must be less than 18 characters"),
    password: Yup.string()
      .required("Password is required")
      .min(6, "Password must be at least 6 characters"),
    captcha: Yup.string()
      .required("Captcha is required")
      .length(6, "Captcha must be exactly 6 characters"),
  });

  const deptFormik = useFormik({
    initialValues: { username: "", password: "", captcha: "" },
    validationSchema: deptValidationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: handleDeptLogin,
  });

  const generateCaptcha = async () => {
    try {
      setCaptchaLoading(true);
      const response = await axios.get(
        "https://swapi.dev.nidhi.apcfss.in/apfdcl/api/open/generate-captcha"
      );

      // Log full response so we can adapt to the actual shape

      const data = response?.data || {};

      // Support multiple possible field names
      const imageValue =
        data.captcha ||
        data.captchaImage ||
        data.image ||
        data.imageBase64 ||
        data.captchaBase64 ||
        "";

      const idValue =
        data.captchaId ||
        data.storedCaptchaId ||
        data.id ||
        data.captchaKey ||
        "";

      setCaptchaImage(imageValue);
      setStoredCaptchaId(idValue);
      deptFormik.setFieldValue("captcha", "");
    } catch (error) {
      console.log(
        "CAPTCHA ERROR RESPONSE:",
        JSON.stringify(error?.response?.data, null, 2)
      );
      showErrorToast("Failed to load captcha. Please tap refresh.");
    } finally {
      setCaptchaLoading(false);
    }
  };

  useEffect(() => {
    if (loginType === "department") generateCaptcha();
  }, [loginType]);

  async function handleDeptLogin(values) {
    const errors = await deptFormik.validateForm();
    if (Object.keys(errors).length > 0) {
      deptFormik.setTouched({ username: true, password: true, captcha: true });
      return;
    }

    if (!storedCaptchaId) {
      showErrorToast("Captcha expired. Please refresh captcha.");
      generateCaptcha();
      return;
    }

    try {
      setDeptLoading(true);

      // ⚠️ Captcha value trimmed; keep uppercase/whatever user typed,
      //    but many APIs are case-insensitive on captcha. Send as-is.
      const payload = {
        username: values.username.trim(),
        password: btoa(values.password),
        deptCaptcha: values.captcha.trim(),
        storedCaptchaId: storedCaptchaId,
        captchaId: storedCaptchaId, // some APIs expect this name
        latitude: null,
        longitude: null,
        loginSource: "mobile",
      };

      console.log("LOGIN PAYLOAD:", JSON.stringify(payload, null, 2));

      const response = await commonAPICall(
        LOGIN_END_POINT,
        payload,
        "post",
        dispatch
      );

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
        let welcomeMsg =
          currentTime >= 5 && currentTime < 12
            ? "Good morning! Welcome to Coffee Trail Sunkarametta"
            : currentTime >= 12 && currentTime < 18
            ? "Good afternoon! Welcome to Coffee Trail Sunkarametta"
            : "Good evening! Welcome to Coffee Trail Sunkarametta";

        showSuccessToast(welcomeMsg);
        navigation.navigate("Home");
      }
    } catch (error) {
      // Always regenerate captcha on failure — old one is now invalid/expired
      await generateCaptcha();

      if (error.response) {
        showErrorToast(
          error.response?.data?.message || "Please enter valid credentials"
        );
      } else {
        showErrorToast(error.message || "Something went wrong");
      }
    } finally {
      setDeptLoading(false);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // USER LOGIN STATE (OTP)
  // ═══════════════════════════════════════════════════════════
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [userLoading, setUserLoading] = useState(false);
  const [userErrors, setUserErrors] = useState({
    mobile: "",
    email: "",
    visitorName: "",
  });

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef([]);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [pendingVisitorValues, setPendingVisitorValues] = useState(null);

  const player = useVideoPlayer(bgVideo, (player) => {
    player.loop = true;
    player.muted = true;
    player.play();
  });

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

  const validateUserForm = () => {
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

    setUserErrors(newErrors);
    return valid;
  };

  const sendOtp = async () => {
    if (!validateUserForm()) return;
    setUserLoading(true);

    const payload = {
      email: email.trim(),
      visitorName: visitorName.trim(),
      mobileNumber: mobile.trim(),
    };

    try {
      const response = await commonAPICall(SENDOTP, payload, "post", dispatch);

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
    } finally {
      setUserLoading(false);
    }
  };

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
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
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
        error?.response?.data?.message || error.message || "Something went wrong"
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const verifyOtp = async () => {
    const otpCode = otpValues.join("");
    if (otpCode.length !== 6) {
      setOtpError("Please enter the complete 6-digit OTP");
      return;
    }

    setOtpLoading(true);
    setOtpError("");

    try {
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
        await saveUserDetails({
          mobileNumber: pendingVisitorValues.mobileNumber,
          email: pendingVisitorValues.email,
          visitorName: pendingVisitorValues.visitorName,
        });

        showSuccessToast("Login successful!");
        navigation.navigate("Home", { response: response.data });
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

  // ═══════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <View style={styles.screen}>
      <ToastProvider>
        <StatusBar barStyle="light-content" backgroundColor="#000" />

        {/* Background Video */}
        <VideoView
          style={styles.backgroundVideo}
          player={player}
          contentFit="cover"
          nativeControls={false}
        />
        <View style={styles.videoOverlay} />

        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
          enabled
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          >
            {/* ── DEPARTMENT LOGIN FORM ── */}
            {loginType === "department" && (
              <View style={styles.card}>
                <View style={styles.headerSection}>
                  <Image
                    source={apfdcllogo}
                    style={styles.loginLogo}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.toggleBar}>
                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      loginType === "department" && styles.toggleBtnActiveDept,
                    ]}
                    onPress={() => setLoginType("department")}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="business-outline"
                      size={16}
                      color={loginType === "department" ? "#fff" : "#cbd5e1"}
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        loginType === "department" && styles.toggleTextActive,
                      ]}
                    >
                      Department
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      loginType === "user" && styles.toggleBtnActiveUser,
                    ]}
                    onPress={() => setLoginType("user")}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="person-outline"
                      size={16}
                      color={loginType === "user" ? "#fff" : "#cbd5e1"}
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        loginType === "user" && styles.toggleTextActive,
                      ]}
                    >
                      User
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                  {/* Username */}
                  <View style={styles.fieldBlock}>
                    <View
                      style={[
                        styles.inputWrapper,
                        deptFormik.touched.username &&
                          deptFormik.errors.username &&
                          styles.inputWrapperError,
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
                        value={deptFormik.values.username}
                        onChangeText={deptFormik.handleChange("username")}
                        onBlur={deptFormik.handleBlur("username")}
                        maxLength={18}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                      />
                    </View>
                    {deptFormik.touched.username &&
                      deptFormik.errors.username && (
                        <Text style={styles.errorText}>
                          {deptFormik.errors.username}
                        </Text>
                      )}
                  </View>

                  {/* Password */}
                  <View style={styles.fieldBlock}>
                    <View
                      style={[
                        styles.inputWrapper,
                        deptFormik.touched.password &&
                          deptFormik.errors.password &&
                          styles.inputWrapperError,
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
                        value={deptFormik.values.password}
                        onChangeText={deptFormik.handleChange("password")}
                        onBlur={deptFormik.handleBlur("password")}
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
                          name={
                            showPassword ? "eye-outline" : "eye-off-outline"
                          }
                          size={22}
                          color="#64748b"
                        />
                      </TouchableOpacity>
                    </View>
                    {deptFormik.touched.password &&
                      deptFormik.errors.password && (
                        <Text style={styles.errorText}>
                          {deptFormik.errors.password}
                        </Text>
                      )}
                  </View>

                  {/* Captcha */}
                  <View style={styles.fieldBlock}>
                    <View style={styles.captchaRow}>
                      <View
                        style={[
                          styles.captchaInputWrapper,
                          deptFormik.touched.captcha &&
                            deptFormik.errors.captcha &&
                            styles.inputWrapperError,
                        ]}
                      >
                        <TextInput
                          placeholder="Enter Captcha"
                          placeholderTextColor="#9ca3af"
                          style={styles.input}
                          value={deptFormik.values.captcha}
                          onChangeText={(text) =>
                            deptFormik.setFieldValue(
                              "captcha",
                              text.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()
                            )
                          }
                          onBlur={deptFormik.handleBlur("captcha")}
                          autoCapitalize="characters"
                          autoCorrect={false}
                          maxLength={6}
                        />
                      </View>

                      <View style={styles.captchaBox}>
                        {captchaLoading ? (
                          <ActivityIndicator size="small" color="#1b4332" />
                        ) : captchaImage ? (
                          <Image
                            source={{
                              uri: captchaImage.startsWith("data:")
                                ? captchaImage
                                : `data:image/png;base64,${captchaImage}`,
                            }}
                            style={styles.captchaImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={styles.captchaPlaceholderText}>
                            Captcha
                          </Text>
                        )}
                      </View>

                      <TouchableOpacity
                        onPress={generateCaptcha}
                        style={styles.refreshBtn}
                        activeOpacity={0.8}
                        disabled={captchaLoading}
                      >
                        <Ionicons
                          name="refresh-circle"
                          size={34}
                          color={THEME.primary}
                        />
                      </TouchableOpacity>
                    </View>
                    {deptFormik.touched.captcha &&
                      deptFormik.errors.captcha && (
                        <Text style={styles.errorText}>
                          {deptFormik.errors.captcha}
                        </Text>
                      )}
                  </View>

                  {/* Dept Login Button */}
                  <TouchableOpacity
                    style={[
                      styles.loginButton,
                      deptLoading && styles.loginButtonDisabled,
                    ]}
                    onPress={deptFormik.handleSubmit}
                    disabled={deptLoading}
                    activeOpacity={0.85}
                  >
                    {deptLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Text style={styles.loginText}>SIGN IN</Text>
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
            )}

            {/* ── USER LOGIN FORM ── */}
            {loginType === "user" && (
              <View style={styles.card}>
                <View style={styles.headerSection}>
                  <Image
                    source={apfdcllogo}
                    style={styles.loginLogo}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.toggleBar}>
                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      loginType === "department" && styles.toggleBtnActiveDept,
                    ]}
                    onPress={() => setLoginType("department")}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="business-outline"
                      size={16}
                      color={loginType === "department" ? "#fff" : "#cbd5e1"}
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        loginType === "department" && styles.toggleTextActive,
                      ]}
                    >
                      Department
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      loginType === "user" && styles.toggleBtnActiveUser,
                    ]}
                    onPress={() => setLoginType("user")}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="person-outline"
                      size={16}
                      color={loginType === "user" ? "#fff" : "#cbd5e1"}
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        loginType === "user" && styles.toggleTextActive,
                      ]}
                    >
                      User
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                  {/* Mobile */}
                  <View style={styles.fieldBlock}>
                    <View
                      style={[
                        styles.inputWrapper,
                        userErrors.mobile ? styles.inputWrapperError : null,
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
                          if (userErrors.mobile)
                            setUserErrors({ ...userErrors, mobile: "" });
                        }}
                        maxLength={10}
                        keyboardType="phone-pad"
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        blurOnSubmit={false}
                      />
                    </View>
                    {userErrors.mobile ? (
                      <Text style={styles.errorText}>{userErrors.mobile}</Text>
                    ) : null}
                  </View>

                  {/* Email */}
                  <View style={styles.fieldBlock}>
                    <View
                      style={[
                        styles.inputWrapper,
                        userErrors.email ? styles.inputWrapperError : null,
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
                          if (userErrors.email)
                            setUserErrors({ ...userErrors, email: "" });
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        blurOnSubmit={false}
                      />
                    </View>
                    {userErrors.email ? (
                      <Text style={styles.errorText}>{userErrors.email}</Text>
                    ) : null}
                  </View>

                  {/* Name */}
                  <View style={styles.fieldBlock}>
                    <View
                      style={[
                        styles.inputWrapper,
                        userErrors.visitorName
                          ? styles.inputWrapperError
                          : null,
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
                          if (userErrors.visitorName)
                            setUserErrors({ ...userErrors, visitorName: "" });
                        }}
                        maxLength={40}
                        autoCapitalize="words"
                        autoCorrect={false}
                        returnKeyType="done"
                      />
                    </View>
                    {userErrors.visitorName ? (
                      <Text style={styles.errorText}>
                        {userErrors.visitorName}
                      </Text>
                    ) : null}
                  </View>

                  {/* Send OTP Button */}
                  <TouchableOpacity
                    style={[
                      styles.loginButton,
                      userLoading && styles.loginButtonDisabled,
                    ]}
                    onPress={sendOtp}
                    disabled={userLoading}
                    activeOpacity={0.85}
                  >
                    {userLoading ? (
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
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Official card */}
        <View style={styles.officialCard}>
          <View style={styles.officialContent}>
            <Text style={styles.officialTitle}>
              A.P. FOREST DEVELOPMENT CORPORATION LTD {"\n"}Govt of AndhraPradesh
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

        {/* ── OTP MODAL ── */}
        <Modal
          visible={showOtpModal}
          animationType="slide"
          transparent
          onRequestClose={closeOtpModal}
        >
          <KeyboardAvoidingView
            style={styles.flexOne}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.otpModal}>
                <TouchableOpacity
                  style={styles.otpClose}
                  onPress={closeOtpModal}
                >
                  <Text style={{ fontSize: 20, color: "#64748b" }}>✕</Text>
                </TouchableOpacity>
                <Text style={styles.otpTitle}>Verify OTP 🔐</Text>
                <Text style={styles.otpSub}>
                  Enter the 6-digit code sent to{" "}
                  {pendingVisitorValues?.mobileNumber} &{" "}
                  {pendingVisitorValues?.email}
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
                {otpError ? (
                  <Text style={styles.otpError}>{otpError}</Text>
                ) : null}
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
                    <Text style={styles.otpVerifyText}>
                      Verify & Continue
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </ToastProvider>
    </View>
  );
};

export default LoginCommon;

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
    paddingBottom: 60,
    position: "relative",
    overflow: "hidden",
  },

  // ── Top toggle ──
  toggleBar: {
    flexDirection: "row",
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    alignSelf: "center",
    width: "100%",
    maxWidth: 450,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 10,
    gap: 6,
  },
  toggleBtnActiveDept: {
    backgroundColor: "#1b4332",
  },
  toggleBtnActiveUser: {
    backgroundColor: "#008b19",
  },
  toggleText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  toggleTextActive: {
    color: "#fff",
  },

  // ── Card ──
  card: {
    backgroundColor: "transparent",
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    width: "100%",
    maxWidth: 450,
    alignSelf: "center",
    overflow: "hidden",
  },

  headerSection: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 200,
  },

  loginLogo: { width: "82%", height: 120, marginBottom: 12 },

  formSection: { marginBottom: 10 },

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

  captchaInputWrapper: {
    flex: 1.2,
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
    borderColor: "#be1111",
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

  eyeButton: { paddingLeft: 10, paddingVertical: 6 },

  captchaRow: { flexDirection: "row", alignItems: "center", gap: 8 },

  captchaBox: {
    flex: 1,
    height: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },

  captchaImage: { width: "100%", height: 42 },

  captchaPlaceholderText: {
    color: "#94a3b8",
    fontWeight: "600",
    fontSize: 13,
  },

  refreshBtn: {
    width: 54,
    height: 54,
    borderRadius: 8,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#d1d5db",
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
    color: "#be1111",
    marginTop: 6,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "600",
  },

  // ── OTP modal ──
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

  otpClose: { alignSelf: "flex-end", padding: 4 },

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

  otpRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },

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

  otpVerifyText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  // ── Official card ──
  officialCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderWidth: 0.8,
    borderColor: "#BBF7D0",
    paddingVertical: 10,
    borderRadius: 10,
    marginHorizontal: 10,
    marginBottom: 40,
  },

  officialContent: {
    flex: 1,
    marginHorizontal: 10,
    fontSize: 8,
  },

  officialTitle: { fontSize: 9, fontWeight: "700", color: "#166534" },

  officialSubtitle: { fontSize: 12, color: "#334155", marginTop: 2 },

  officialWarning: {
    fontSize: 11,
    color: "#C2410C",
    marginTop: 4,
    lineHeight: 13,
  },
});