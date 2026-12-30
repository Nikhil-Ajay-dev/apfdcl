import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  SectionList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  SafeAreaView,
  Image,
  Modal,
  Platform,
  Pressable,
  Share,
  Alert,
} from "react-native";
import { commonAPICall, MYBOOKINGS } from "../utils/utils";
import { useDispatch } from "react-redux";
import sunkaraimage from "../../assets/image.png";

/* ============================================================
   LOCAL STORAGE (same key used by LoginCommon + SiteLayout + Profile)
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

const getUserDetails = async () => {
  const raw = await storageGet(USER_DETAILS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

const TABS = [
  { key: "all", label: "All", symbol: "📋" },
  { key: "active", label: "Active", symbol: "🟢" },
  { key: "expired", label: "Expired", symbol: "⏳" },
];

const Mybookings = ({ navigation }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedQrBooking, setSelectedQrBooking] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const dispatch = useDispatch();

  const getMobileNumber = useCallback(async () => {
    try {
      const cached = await getUserDetails();
      if (!cached || typeof cached !== "object") return null;

      const mobile =
        cached.mobileNumber ||
        cached.mobile_number ||
        cached.mobile ||
        cached.phone ||
        cached.phoneNumber ||
        cached.MobileNumber ||
        cached?.user?.mobileNumber ||
        cached?.user?.mobile_number ||
        cached?.user?.mobile ||
        cached?.data?.mobileNumber ||
        cached?.data?.mobile;

      if (!mobile) return null;
      return String(mobile);
    } catch (e) {
      return null;
    }
  }, []);

  const fetchBookings = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const mobileNumber = await getMobileNumber();

      if (!mobileNumber) {
        setData([]);
        setError("Mobile number not found. Please log in again.");
        return;
      }

      const url = `${MYBOOKINGS}${mobileNumber}`;
      const res = await commonAPICall(url, {}, "get", dispatch);

      const bookings =
        res?.Sunkaramitta_Complete_Booking_Details ||
        res?.data?.Sunkaramitta_Complete_Booking_Details ||
        res?.bookings ||
        [];

      setData(Array.isArray(bookings) ? bookings : []);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setError("Failed to load bookings. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = useCallback(() => {
    fetchBookings(true);
  }, []);

  const getQrDataUri = (item) => {
    if (!item?.qrCode) return null;
    if (item.qrCode.startsWith("data:image")) return item.qrCode;
    const contentType = item.qrCodeContentType || "image/png";
    return `data:${contentType};base64,${item.qrCode}`;
  };

  const formatVisitDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Date key used for grouping (YYYY-MM-DD)
  const getDateKey = (dateStr) => {
    if (!dateStr) return "unknown";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr).split("T")[0];
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return String(dateStr).split("T")[0];
    }
  };

  const formatSlotTime = (timeStr) => {
    if (!timeStr) return "";
    try {
      const [h, m] = timeStr.split(":");
      const hour = parseInt(h, 10);
      if (isNaN(hour)) return timeStr;
      const ampm = hour >= 12 ? "PM" : "AM";
      const hr12 = hour % 12 || 12;
      return `${String(hr12).padStart(2, "0")}:${m} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  const formatOrderedOn = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;

      const day = String(d.getDate()).padStart(2, "0");
      const month = d.toLocaleString("en-IN", { month: "short" });
      const year = d.getFullYear();

      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const seconds = String(d.getSeconds()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;

      return `Ordered on: ${day} ${month}, ${year} at ${String(hours).padStart(
        2,
        "0",
      )}:${minutes}:${seconds} ${ampm}`;
    } catch {
      return dateStr;
    }
  };

  const isBookingExpired = useCallback((item) => {
    try {
      const visitDate = item?.visit_date;
      if (!visitDate) return false;

      let endDateTime;

      if (item?.slot_end_time) {
        const datePart = String(visitDate).split("T")[0];
        endDateTime = new Date(`${datePart}T${item.slot_end_time}`);
        if (isNaN(endDateTime.getTime())) {
          const [h, m] = String(item.slot_end_time).split(":");
          endDateTime = new Date(`${datePart}T${h}:${m}:00`);
        }
      } else {
        const datePart = String(visitDate).split("T")[0];
        endDateTime = new Date(`${datePart}T23:59:59`);
      }

      if (isNaN(endDateTime.getTime())) return false;
      return endDateTime.getTime() < Date.now();
    } catch {
      return false;
    }
  }, []);

  const categorized = useMemo(() => {
    const all = data.map((item) => ({
      ...item,
      _expired: isBookingExpired(item),
    }));

    const active = all.filter((item) => {
      const bs = (item.booking_status || "").toUpperCase();
      const ps = (item.payment_status || "").toUpperCase();
      const es = (item.entry_status || "").toUpperCase();
      const cancelled =
        bs.includes("CANCEL") || bs.includes("REFUND") || ps.includes("REFUND");
      if (cancelled) return false;
      if (es === "USED" || es === "VERIFIED") return false;
      return !item._expired;
    });

    const expired = all.filter((item) => {
      const bs = (item.booking_status || "").toUpperCase();
      const ps = (item.payment_status || "").toUpperCase();
      const es = (item.entry_status || "").toUpperCase();
      const cancelled =
        bs.includes("CANCEL") || bs.includes("REFUND") || ps.includes("REFUND");
      const used = es === "USED" || es === "VERIFIED";
      return item._expired || cancelled || used;
    });

    return { all, active, expired };
  }, [data, isBookingExpired]);

  const visibleData = useMemo(() => {
    if (activeTab === "active") return categorized.active;
    if (activeTab === "expired") return categorized.expired;
    return categorized.all;
  }, [activeTab, categorized]);

  // ---- Group bookings date-wise, latest date on top ----
  const sections = useMemo(() => {
    const groups = {};

    visibleData.forEach((item) => {
      const key = getDateKey(item.visit_date);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });

    const sortedKeys = Object.keys(groups).sort((a, b) => {
      // 'unknown' goes to the bottom
      if (a === "unknown") return 1;
      if (b === "unknown") return -1;
      // Latest date first
      return b.localeCompare(a);
    });

    return sortedKeys.map((key) => {
      const items = groups[key].slice().sort((a, b) => {
        // Within the same date, latest payment_time first
        const ta = a?.payment_time ? new Date(a.payment_time).getTime() : 0;
        const tb = b?.payment_time ? new Date(b.payment_time).getTime() : 0;
        return tb - ta;
      });

      const sample = items[0];
      const title =
        key === "unknown"
          ? "Unknown Date"
          : formatVisitDate(sample?.visit_date);

      return { title, data: items };
    });
  }, [visibleData]);

  const getStatusConfig = (item) => {
    const bookingStatus = (item.booking_status || "").toUpperCase();
    const paymentStatus = (item.payment_status || "").toUpperCase();
    const entryStatus = (item.entry_status || "").toUpperCase();

    if (
      bookingStatus.includes("CANCEL") ||
      bookingStatus.includes("REFUND") ||
      paymentStatus.includes("REFUND")
    ) {
      return {
        label: "REFUNDED",
        bg: "#1A8738",
        message: "Refund credited to your original payment mode.",
      };
    }

    if (bookingStatus.includes("TEMPORARY") || paymentStatus === "PENDING") {
      return {
        label: "PENDING",
        bg: "#B76E00",
        message: "Payment is pending for this booking.",
      };
    }

    if (entryStatus === "USED" || entryStatus === "VERIFIED") {
      return {
        label: "FINISHED",
        bg: "#6C6C6C",
        message: "Hope you enjoyed the Show!",
      };
    }

    if (bookingStatus.includes("CONFIRMED") || paymentStatus === "SUCCESS") {
      return {
        label: "CONFIRMED",
        bg: "#1A8738",
        message: item.qrCode
          ? "Tap QR code to view full ticket."
          : "Hope you enjoy the Show!",
      };
    }

    return {
      label: bookingStatus || paymentStatus || "CONFIRMED",
      bg: "#6C6C6C",
      message: "Hope you enjoyed the Show!",
    };
  };

  /* ============================================================
     SHARE BOOKING DETAILS
     ============================================================ */
  const handleShareBooking = async (booking) => {
    if (!booking) return;
    try {
      const slotTime =
        booking.slot_start_time && booking.slot_end_time
          ? `${formatSlotTime(booking.slot_start_time)} - ${formatSlotTime(
              booking.slot_end_time,
            )}`
          : booking.slot_name || "";

      const shareMessage = [
        "🎟️ *Sunkarametta Canopy Walk – Booking Ticket*",
        "",
        `Booking ID: ${
          booking.booking_number || booking.booking_id || "—"
        }`,
        `Date: ${formatVisitDate(booking.visit_date)}`,
        slotTime ? `Slot: ${slotTime}` : null,
        `Adults: ${booking.adult_count ?? 0} | Children: ${
          booking.child_count ?? 0
        }`,
        `Amount: ₹${Number(booking.total_amount || 0).toFixed(0)}`,
        "",
        "📍 Sunkarametta Canopy Walk",
        "🌐 https://apfdcl.ap.gov.in/",
        "",
        "Please show this ticket (QR code) at the entry gate.",
      ]
        .filter(Boolean)
        .join("\n");

      const result = await Share.share({
        title: "Sunkarametta Canopy Walk – Booking Ticket",
        message: shareMessage,
      });

      if (result?.action === Share.dismissedAction) {
        // user dismissed; no-op
      }
    } catch (err) {
      console.error("Share error:", err);
      Alert.alert("Share failed", "Unable to share booking details. Please try again.");
    }
  };

  const renderBookingCard = ({ item }) => {
    const statusConfig = getStatusConfig(item);
    const qrUri = getQrDataUri(item);
    const hasQr = Boolean(qrUri);
    const expired = item._expired;

    const slotTime =
      item.slot_start_time && item.slot_end_time
        ? `${formatSlotTime(item.slot_start_time)} - ${formatSlotTime(
            item.slot_end_time,
          )}`
        : item.slot_name || "";

    return (
      <TouchableOpacity
        onPress={() => hasQr && setSelectedQrBooking(item)}
        activeOpacity={0.7}
      >
        <View style={styles.bookingBlock}>
          <View style={[styles.card, expired && styles.cardExpired]}>
            <View style={styles.cardTopRow}>
              <View style={styles.heroWrap}>
                <Image
                  source={sunkaraimage}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
                <View style={styles.heroFade} />
              </View>

              <View style={styles.detailsColumn}>
                <View style={styles.titleRow}>
                  <Text style={styles.movieTitle} numberOfLines={1}>
                    {item.booking_number || `Booking #${item.booking_id}`}
                  </Text>
                  {expired ? (
                    <Text style={styles.expiredTag}>EXPIRED</Text>
                  ) : null}
                </View>

                <View>
                  <Text style={styles.venueText} numberOfLines={1}>
                    {formatVisitDate(item.visit_date)}
                  </Text>

                  {slotTime ? (
                    <Text style={styles.venueText} numberOfLines={1}>
                      {slotTime}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.seatSummaryRow}>
                  <Text style={styles.seatSummaryText} numberOfLines={1}>
                    Adults {item.adult_count ?? 0}, Children{" "}
                    {item.child_count ?? 0}
                  </Text>
                  <Text style={styles.venueShortText}>
                    ₹{Number(item.total_amount || 0).toFixed(0)}
                  </Text>
                </View>
              </View>

              {hasQr ? (
                <TouchableOpacity
                  activeOpacity={0.7}
                  style={styles.smallQrWrapper}
                  onPress={() => setSelectedQrBooking(item)}
                >
                  <Image
                    source={{ uri: qrUri }}
                    style={[styles.smallQrImage, expired && { opacity: 0.45 }]}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.cardBottomRow}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusConfig.bg },
                ]}
              >
                <Text style={styles.statusBadgeText}>{statusConfig.label}</Text>
              </View>

              {item.payment_time && <View style={styles.verticalDivider} />}

              <Text style={styles.statusMessage} numberOfLines={1}>
                {formatOrderedOn(item.payment_time)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F7FB" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2F6FED" />
          <Text style={styles.loadingText}>Loading your bookings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F7FB" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => fetchBookings()}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FB" />

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const count =
            tab.key === "all"
              ? categorized.all.length
              : tab.key === "active"
                ? categorized.active.length
                : categorized.expired.length;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
              activeOpacity={0.8}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.symbol} {tab.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item, index) =>
          String(item.booking_id ?? item.booking_number ?? index)
        }
        renderItem={renderBookingCard}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{section.title}</Text>
            <Text style={styles.sectionHeaderCount}>
              {section.data.length} booking(s)
            </Text>
          </View>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2F6FED"]}
            tintColor="#2F6FED"
          />
        }
        ListFooterComponent={
          sections.length > 0 ? (
            <View style={styles.footerContainer}>
              <Text style={styles.noMoreText}>You have no more bookings</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.noMoreText}>You have no more bookings</Text>
          </View>
        }
      />

      <Modal
        visible={Boolean(selectedQrBooking)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedQrBooking(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setSelectedQrBooking(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {selectedQrBooking ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    Sunkarametta Canopy Walk
                  </Text>
                  <TouchableOpacity
                    onPress={() => setSelectedQrBooking(null)}
                    style={styles.modalCloseBtn}
                  >
                    <Text style={styles.modalCloseText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Image
                  source={{ uri: getQrDataUri(selectedQrBooking) }}
                  style={styles.bigQrImage}
                  resizeMode="contain"
                />

                <Text style={styles.modalBookingId}>
                  BOOKING ID:{" "}
                  {selectedQrBooking.booking_number ||
                    selectedQrBooking.booking_id}
                </Text>

                <Text style={styles.modalSlotText}>
                  {selectedQrBooking.slot_name || "Slot"}
                  {selectedQrBooking.slot_start_time
                    ? ` (${formatSlotTime(
                        selectedQrBooking.slot_start_time,
                      )} - ${formatSlotTime(selectedQrBooking.slot_end_time)})`
                    : ""}
                </Text>

                <Text style={styles.modalDateText}>
                  {formatVisitDate(selectedQrBooking.visit_date)}
                </Text>

                <Text style={styles.modalDateText}>
                  Adult:{selectedQrBooking?.adult_count} | Child:
                  {selectedQrBooking?.child_count}
                </Text>

                <Text style={styles.modalDateText}>
                  Cancellation not available.
                </Text>

                <Text style={styles.modalDateText}>
                  https://apfdcl.ap.gov.in/
                </Text>

                {/* ===== SHARE BUTTON ===== */}
                {/* <TouchableOpacity
                  style={styles.shareButton}
                  activeOpacity={0.8}
                  onPress={() => handleShareBooking(selectedQrBooking)}
                >
                  <Text style={styles.shareButtonText}>📤 Share Ticket</Text>
                </TouchableOpacity> */}
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: { marginTop: 12, fontSize: 15, color: "#556080" },
  errorText: {
    fontSize: 15,
    color: "#C62828",
    textAlign: "center",
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: "#2F6FED",
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 14 : 8,
    paddingBottom: 10,
    backgroundColor: "#F2F4F7",
  },
  backBtn: { marginRight: 12, paddingRight: 6 },
  backArrow: { fontSize: 30, color: "#1B2437", lineHeight: 32 },
  title: { fontSize: 20, fontWeight: "700", color: "#1B2437" },

  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  tabBtnActive: {
    backgroundColor: "#E53935",
    borderColor: "#E53935",
    shadowColor: "#E53935",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#4A5568",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },

  listContent: { paddingHorizontal: 5, paddingBottom: 40 },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 8,
    marginTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  sectionHeaderText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1B2437",
  },
  sectionHeaderCount: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
  },

  bookingBlock: { marginBottom: 16 },
  orderedOnText: {
    fontSize: 12.5,
    color: "#4A5568",
    fontWeight: "500",
    marginBottom: 6,
    marginLeft: 2,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardExpired: {
    opacity: 0.82,
    backgroundColor: "white",
  },
  cardTopRow: {
    flexDirection: "row",
    padding: 12,
    alignItems: "center",
  },
  detailsColumn: { flex: 1, marginLeft: 10 },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  movieTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#1B2437",
    flex: 1,
    marginRight: 6,
  },
  expiredTag: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#B91C1C",
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
    letterSpacing: 0.4,
  },
  venueText: { fontSize: 12, color: "#6B7280", marginTop: 3 },
  seatSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  seatSummaryText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#1B2437",
    flex: 1,
    marginRight: 6,
  },
  heroWrap: {
    height: 70,
    width: 70,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroFade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.03)",
  },
  venueShortText: { fontSize: 13, fontWeight: "700", color: "#1B2437" },
  smallQrWrapper: {
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  smallQrImage: {
    width: 54,
    height: 54,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  tapToZoomText: {
    fontSize: 9,
    color: "#2F6FED",
    fontWeight: "600",
    marginTop: 2,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F2F5",
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 92,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.4,
  },
  verticalDivider: {
    width: 1,
    height: 26,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 12,
  },
  statusMessage: {
    flex: 1,
    fontSize: 12.5,
    color: "#6B7280",
    lineHeight: 17,
  },
  footerContainer: { alignItems: "center", paddingVertical: 24 },
  noMoreText: { fontSize: 14.5, fontWeight: "500", color: "#6B7280" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1B2437",
    flex: 1,
    marginRight: 8,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 18,
    color: "#6B7280",
    fontWeight: "700",
  },
  bigQrImage: {
    width: 240,
    height: 240,
    backgroundColor: "#FFFFFF",
    marginVertical: 8,
  },
  modalSlotText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1B2437",
    marginTop: 8,
    textAlign: "center",
  },
  modalDateText: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
    textAlign: "center",
  },
  modalTicketCount: {
    fontSize: 13,
    color: "#6B7280",
    fontWeight: "500",
    marginTop: 6,
    textAlign: "center",
  },
  modalBookingId: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1B2437",
    marginTop: 6,
    textAlign: "center",
  },
  /* ===== SHARE BUTTON STYLES ===== */
  shareButton: {
    marginTop: 14,
    backgroundColor: "#2F6FED",
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  shareButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});

export default Mybookings;