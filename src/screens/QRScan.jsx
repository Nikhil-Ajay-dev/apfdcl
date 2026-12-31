import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";

import {
  base_url,
  commonAPICall,
  CONTEXT_HEADING,
  myAxios,
  VERIFYQR,
} from "../utils/utils";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";

// ---------- THEME (b71c1c family) ----------
const PRIMARY = "#b71c1c";
const PRIMARY_DARK = "#7f1010";
const PRIMARY_LIGHT = "#ef9a9a";
const PRIMARY_SOFT = "#fdecea";
const SUCCESS = "#1e7e34";
const SUCCESS_SOFT = "#e6f4ea";
const DANGER = "#c82333";
const DANGER_SOFT = "#fde8ea";

export default function QRScan() {
  const [permission, requestPermission] = useCameraPermissions();
  const dispatch = useDispatch();

  const isMountedRef = useRef(true);
  const isProcessingRef = useRef(false);

  const [scannedData, setScannedData] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [scannerActive, setScannerActive] = useState(false);

  // Result state
  const [message, setMessage] = useState("");
  const [msgType, setMsgType] = useState(null); // "success" | "failure"
  const [responseStatus, setResponseStatus] = useState(null);
  const [verification, setVerification] = useState(null);

  // ---- Scan line animation ----
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const [frameHeight, setFrameHeight] = useState(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isProcessingRef.current = false;
    };
  }, []);

  // Animate the scan line while the camera is active
  useEffect(() => {
    if (!scannerActive || frameHeight <= 0) return;

    scanLineAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => loop.stop();
  }, [scannerActive, frameHeight, scanLineAnim]);



const state = useSelector((state) => state.LoginReducer || {});




// ---------------------------------------------------------
// API: VERIFY QR
// ---------------------------------------------------------
const verifyScanner = async (ticketToken) => {
  setLoading(true);
  setError("");
  setMessage("");
  setMsgType(null);
  setResponseStatus(null);
  setVerification(null);

  let msg = null;
  let type = null;
  let status = null;
  let data = null;

  console.log("Redux token:", state.token);
  console.log("API URL:", VERIFYQR);

  try {
    const response = await axios.post(
      base_url+VERIFYQR,
      {
        ticketToken: ticketToken,
      },
      {
        headers: {
          Authorization: `Bearer ${state.token}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    console.log("API response:", response.data);

    if (response.data.status === 'success') {
      status = response.status;
      msg = response.data?.message ?? "Operation completed successfully.";
      type = "success";
      data = response.data ?? null;
    }else{
      status = response.status;
      msg = response.data?.message ?? "Operation completed successfully.";
      type = "failure";
      data = response.data ?? null;
    }
  } catch (err) {
    type = "failure";

    console.log("Error message:", err.message);
    console.log("Error code:", err.code);
    console.log("Error response:", err.response?.data);
    console.log("Error status:", err.response?.status);
    console.log("Request URL:", err.config?.url);

    if (err.response) {
      msg = err.response.data?.message
        ? `${err.response.data.message} (${err.response.data.status})`
        : "An error occurred";

      status = err.response.status;
    } else {
      msg = `Network error: ${err.message}`;
      status = 9999;
    }
  }

  if (isMountedRef.current) {
    setMessage(msg || "");
    setMsgType(type);
    setResponseStatus(status);

    if (data) {
      setVerification(data);
    }

    setLoading(false);
  }

  isProcessingRef.current = false;
};

  // ---------------------------------------------------------
  // QR SCAN HANDLER
  // ---------------------------------------------------------
  const handleBarCodeScanned = async (result) => {
    if (isProcessingRef.current || !isMountedRef.current) return;

    const { type, data } = result || {};
    if (!data) return;
    if (type && String(type).toLowerCase() !== "qr") return;

    isProcessingRef.current = true;

    setScannedData(data);
    setError("");
    setMessage("");
    setMsgType(null);
    setResponseStatus(null);
    setVerification(null);
    setScannerActive(false);

    await verifyScanner(data);
  };

  // ---------------------------------------------------------
  // ENABLE SCANNER
  // ---------------------------------------------------------
  const enableScanner = async () => {
    if (loading) return;

    if (!permission?.granted) {
      const res = await requestPermission?.();
      if (!res?.granted) {
        Alert.alert(
          "Permission Required",
          "Camera permission is required to scan QR codes."
        );
        return;
      }
    }

    setScannedData("");
    setError("");
    setMessage("");
    setMsgType(null);
    setResponseStatus(null);
    setVerification(null);
    isProcessingRef.current = false;
    setScannerActive(true);
  };

  // ---------------------------------------------------------
  // CLOSE SCANNER
  // ---------------------------------------------------------
  const closeScanner = () => {
    isProcessingRef.current = false;
    setScannerActive(false);
  };

  // ---------------------------------------------------------
  // SCAN NEXT TICKET  →  reopen camera directly
  // ---------------------------------------------------------
  const scanNext = async () => {
    if (loading) return;

    // Reset result state first
    setScannedData("");
    setError("");
    setMessage("");
    setMsgType(null);
    setResponseStatus(null);
    setVerification(null);
    isProcessingRef.current = false;

    // Ensure permission, then open scanner immediately
    if (!permission?.granted) {
      const res = await requestPermission?.();
      if (!res?.granted) {
        Alert.alert(
          "Permission Required",
          "Camera permission is required to scan QR codes."
        );
        return;
      }
    }

    setScannerActive(true);
  };

  // ---------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------
  const hasResult = !!msgType;
  const isSuccess = msgType === "success";
  const isFailure = msgType === "failure";


  const getSlotTime = (slotId) => {
  const slots = [
    { slot_id: 1, start_time: "08:00 AM", end_time: "09:30 AM" },
    { slot_id: 2, start_time: "10:00 AM", end_time: "11:30 AM" },
    { slot_id: 3, start_time: "12:00 PM", end_time: "01:30 PM" },
    { slot_id: 4, start_time: "02:00 PM", end_time: "03:30 PM" },
    { slot_id: 5, start_time: "04:00 PM", end_time: "05:30 PM" },
  ];

  const slot = slots.find(
    (item) => item.slot_id === Number(slotId)
  );

  return slot
    ? `${slot.start_time} - ${slot.end_time}`
    : "N/A";
};

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {!scannerActive && !hasResult && (
          // ---------- DEFAULT: SQUARE QR BOX ----------
          <View style={styles.qrBox}>
            <Ionicons name="qr-code-outline" size={250} color={PRIMARY}  onPress={enableScanner} />
          </View>
        )}

        {scannerActive && (
          // ---------- ACTIVE: CAMERA SCANNER ----------
          <View style={styles.cameraBox}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={handleBarCodeScanned}
            />

            {/* Moving scan line */}
            <View style={styles.scanOverlay} pointerEvents="none">
              <View
                style={styles.scanFrame}
                onLayout={(e) =>
                  setFrameHeight(e.nativeEvent.layout.height)
                }
              >
                {frameHeight > 0 && (
                  <Animated.View
                    style={[
                      styles.scanLine,
                      {
                        transform: [
                          {
                            translateY: scanLineAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, frameHeight - 3],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                )}
              </View>
            </View>

            {/* Close scanner button */}
            <TouchableOpacity
              style={styles.closeScannerBtn}
              onPress={closeScanner}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        {/* LOADING */}
        {loading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={PRIMARY} />
            <Text style={styles.loadingText}>Verifying Ticket...</Text>
          </View>
        )}

        {/* RESULT MESSAGE CARD */}

        
        {!loading && hasResult && (
  <View
    style={[
      styles.resultCard,
      isSuccess ? styles.resultSuccess : styles.resultFailure,
    ]}
  >
    {/* Icon + Label */}
    <View
      style={[
        styles.resultIconBox,
        isSuccess ? styles.resultIconSuccess : styles.resultIconFailure,
      ]}
    >
      <Text style={styles.resultIconText}>{isSuccess ? "✓" : "✕"}</Text>
    </View>

    <Text
      style={[
        styles.resultLabel,
        isSuccess ? styles.labelSuccess : styles.labelFailure,
      ]}
    >
      {isSuccess ? "Verified" : "Not Verified"}
    </Text>

    <Text style={styles.resultMessage}>
      {message || (isSuccess ? "Entry allowed" : "Verification failed")}
    </Text>

    {verification?.visitDate ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Visit Date:</Text>
            <Text style={styles.infoValue}>{verification.visitDate}</Text>
          </View>
        ) : null}

        {verification?.slotId != null ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Slot:</Text>
           <Text style={styles.infoValue}>
  {getSlotTime(verification.slotId)}
</Text>
          </View>
        ) : null}

    {/* ---- Booking info: always show booking number if present ---- */}
    {verification?.bookingNumber ? (
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Booking No:</Text>
        <Text style={styles.infoValue}>{verification.bookingNumber}</Text>
      </View>
    ) : null}

    {/* ---- Full details ONLY when ticket is active/valid ---- */}
    {isSuccess && (
      <>
        {verification?.visitDate ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Visit Date:</Text>
            <Text style={styles.infoValue}>{verification.visitDate}</Text>
          </View>
        ) : null}

        {verification?.slotId != null ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Slot:</Text>
           <Text style={styles.infoValue}>
  {getSlotTime(verification.slotId)}
</Text>
          </View>
        ) : null}

        {verification?.adultCount != null && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Adults:</Text>
            <Text style={styles.infoValue}>{verification.adultCount}</Text>
          </View>
        )}

        {verification?.childCount != null && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Children:</Text>
            <Text style={styles.infoValue}>{verification.childCount}</Text>
          </View>
        )}

        {verification?.totalCount != null && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Visitors:</Text>
            <Text style={styles.infoValue}>{verification.totalCount}</Text>
          </View>
        )}

        {verification?.bookingStatus ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Booking Status:</Text>
            <Text style={styles.infoValue}>{verification.bookingStatus}</Text>
          </View>
        ) : null}

        {verification?.paymentStatus ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Payment:</Text>
            <Text style={styles.infoValue}>{verification.paymentStatus}</Text>
          </View>
        ) : null}
      </>
    )}
  </View>
)}

        {/* ERROR */}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* START SCANNER BUTTON */}
        {/* {!scannerActive && !hasResult && (
          <TouchableOpacity
            style={[styles.startBtn, loading && styles.startBtnDisabled]}
            onPress={enableScanner}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Ionicons name="qr-code-outline" size={20} color="#fff" />
            <Text style={styles.startBtnText}>Start Scanner</Text>
          </TouchableOpacity>
        )} */}

        {/* SCAN NEXT TICKET BUTTON */}
        {!loading && hasResult && (
          <TouchableOpacity
            style={styles.scanNextBtn}
            onPress={scanNext}
            activeOpacity={0.85}
          >
            <Ionicons name="qr-code-outline" size={20} color="#fff" />
            <Text style={styles.scanNextBtnText}>Scan Next Ticket</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------
// STYLES
// ---------------------------------------------------------
const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  // DEFAULT SQUARE QR BOX
  qrBox: {
    width: 300,
    height: 300,
    borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: PRIMARY_LIGHT,
    elevation: 4,
    shadowColor: PRIMARY_DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    marginBottom: 24,
  },

  // ACTIVE CAMERA BOX
  cameraBox: {
    width: 300,
    height: 300,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000",
    marginBottom: 24,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  scanLine: {
    position: "absolute",
    top: 0,
    left: 10,
    right: 10,
    height: 3,
    backgroundColor: "#ef4444",
    borderRadius: 2,
    shadowColor: "#ef4444",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 6,
  },
  closeScannerBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  // RESULT CARD
  resultCard: {
    width: "100%",
    borderRadius: 16,
    padding: 20,
    marginBottom: 9,
    alignItems: "center",
    borderLeftWidth: 5,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  resultSuccess: {
    backgroundColor: SUCCESS_SOFT,
    borderLeftColor: SUCCESS,
  },
  resultFailure: {
    backgroundColor: DANGER_SOFT,
    borderLeftColor: DANGER,
  },
  resultIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  resultIconSuccess: { backgroundColor: SUCCESS },
  resultIconFailure: { backgroundColor: DANGER },
  resultIconText: {
    fontSize: 18,
    fontWeight: "900",
    color: "#fff",
  },
  resultLabel: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  labelSuccess: { color: SUCCESS },
  labelFailure: { color: DANGER },
  resultMessage: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    textAlign: "center",
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  infoLabel: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "600",
  },
  infoValue: {
    fontSize: 14,
    color: "#1f2937",
    fontWeight: "800",
  },
  statusText: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 10,
    fontWeight: "600",
  },

  // ERROR
  errorBox: {
    backgroundColor: "#f8d7da",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: DANGER,
    width: "100%",
  },
  errorText: {
    color: "#721c24",
    textAlign: "center",
    fontWeight: "600",
  },

  // LOADING
  loadingBox: {
    alignItems: "center",
    marginBottom: 16,
  },
  loadingText: {
    marginTop: 10,
    color: PRIMARY_DARK,
    fontWeight: "600",
  },

  // START BUTTON
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PRIMARY,
    paddingVertical: 15,
    paddingHorizontal: 36,
    borderRadius: 14,
    gap: 8,
    elevation: 3,
    shadowColor: PRIMARY_DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  startBtnDisabled: { opacity: 0.6 },
  startBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  // SCAN NEXT BUTTON
  scanNextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PRIMARY,
    paddingVertical: 15,
    paddingHorizontal: 36,
    borderRadius: 14,
    gap: 8,
    elevation: 3,
    shadowColor: PRIMARY_DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  scanNextBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});