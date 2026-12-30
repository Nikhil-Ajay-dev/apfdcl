import React, { useState, useEffect, useCallback, useRef } from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Image,
  Share,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
  ToastAndroid,
  Dimensions,
  PixelRatio,
} from "react-native";

import { FormikProvider, useFormik } from "formik";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";

import * as Print from "expo-print";
import * as Device from "expo-device";
import * as Application from "expo-application";

import Constants from "expo-constants";

import { FontAwesome as Icon } from "@expo/vector-icons";

import sunkaraimage from "../../assets/image.png";

import {
  AVIALBILETICKETS,
  commonAPICall,
  SENDOTP,
  SUNKARAMETTAVERIFYOTP,
  CREATESUNKARAMETTABOOKING,
  SUNKARAMETTAPAYMENT,
  SUNKARAMETTA_PAYMENT_CALLBACK_URL,
  SUBMIT_FEEDBACK,
  base_url,
} from "../utils/utils";

import { Picker } from "@react-native-picker/picker";

const HERO_IMAGE =
  "https://apfdcl.ap.gov.in/uploads/dashboard/images/gallery/Eucalyptus.jpeg";

/* ============================================================
   LOCAL STORAGE (same key used by LoginCommon + SiteLayout)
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

const getUserDetails = async () => {
  const raw = await storageGet(USER_DETAILS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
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

/* ============================================================
   Terms & Conditions content (points 1–26)
   ============================================================ */
const TERMS_AND_CONDITIONS = [
  {
    title: "Advance Booking",
    text: "Visitors shall book their tickets in advance through the official online booking facility. Tickets are also issued at the ticket counter, subject to the availability of slots.",
  },
  {
    title: "Selection of Trail Slot",
    text: "Visitors shall select their preferred date and available trail entry slot at the time of booking.",
  },
  {
    title: "Slot-wise Visitor Limit",
    text: "A maximum of 400–500 visitors is permitted in each slot. Once the prescribed limit is reached, further bookings for that particular slot are automatically restricted.",
  },
  {
    title: "Reporting Time",
    text: "Visitors shall report at the entrance / ticket verification counter at least 15 minutes before the commencement of their allotted slot to facilitate ticket verification and orderly entry. (If a visitor comes 15 minutes late, the allowed time remains the same as per the slot booked and no additional time is given.)",
  },
  {
    title: "Validity of Tickets",
    text: "Tickets are valid only for the date and time slot specified therein. Entry during any other slot is not permitted.",
  },
  {
    title: "Late Arrival",
    text: "Visitors arriving after the commencement or closure of their allotted entry slot are denied entry. No automatic extension of ticket validity is allowed.",
  },
  {
    title: "No Overcrowding",
    text: "Entry is regulated strictly according to the allotted slot and prescribed visitor capacity. Visitors are not permitted to enter the trail in excess of the approved capacity under any circumstances.",
  },
  {
    title: "Vehicle Parking",
    text: "Parking of tourist vehicles is permitted only in the designated parking areas. Visitors shall follow the instructions of the staff and parking personnel to ensure systematic parking and prevent obstruction to the main road. Vehicles shall not be parked on the main road or at unauthorised locations. Parking time is allotted as per slot booked timings.",
  },
  {
    title: "Ticket Verification",
    text: "Online tickets are verified through QR codes / barcodes / other digital verification methods at the entry point. Tickets issued at the counter are also verified before admission.",
  },
  {
    title: "Non-transferability",
    text: "Tickets shall not be transferred or resold to other persons without the approval of the management. Duplicate use of the same ticket is not permitted.",
  },
  {
    title: "Cancellation, Rescheduling and Refund",
    text: "There is no cancellation, rescheduling and refund of tickets which will be displayed on the dashboard before booking.",
    important: true,
  },
  {
    title: "Closure Due to Unforeseen Circumstances",
    text: "APFDC reserves the right to suspend or temporarily close the Coffee Trail due to heavy rainfall, landslides, adverse weather conditions, safety concerns, maintenance works or any other unforeseen circumstances. In such cases, rescheduling or refund is not given.",
    important: true,
  },
  {
    title: "Safety Instructions",
    text: "Visitors shall strictly follow the safety instructions and directions issued by APFDC. Running, pushing, climbing over railings, entering restricted areas and engaging in any activity that may endanger themselves or others are strictly prohibited.",
  },
  {
    title: "Protection of Forest and Environment",
    text: "Visitors shall not litter, damage trees, plants, coffee bushes, structures or other property within the Coffee Trail. Disposal of plastic waste and other garbage shall be made only in designated dustbins.",
  },
  {
    title: "Restricted Activities",
    text: "Consumption of alcohol, smoking, use of intoxicating substances, carrying of inflammable materials and any other prohibited or unsafe activities are not permitted within the Coffee Trail.",
  },
  {
    title: "Children and Senior Citizens",
    text: "Children shall remain under the supervision of their parents or guardians. Senior citizens and visitors requiring assistance shall follow the safety instructions issued by the staff.",
  },
  {
    title: "Photography and Commercial Shoots",
    text: "Photography, videography and commercial / pre-wedding shoots are governed by the rates, permissions and conditions prescribed separately by APFDC.",
  },
  {
    title: "Staff Instructions",
    text: "Visitors shall cooperate with APFDC personnel, security staff and other authorised officials in connection with ticket verification, entry regulation, parking arrangements and movement within the trail.",
  },
  {
    title: "Right of Admission",
    text: "APFDC reserves the right to refuse or regulate entry to any visitor in the interest of public safety, maintenance of discipline, protection of the eco-tourism facility and effective visitor management.",
  },
  {
    title: "Acceptance of Conditions",
    text: "Booking or purchasing a ticket shall imply acceptance of the above terms and conditions by the visitor.",
  },
  {
    title: "Separate Tickets for Children",
    text: "Separate tickets shall be obtained for children as per the tariff prescribed by APFDC. Children are not permitted entry without a valid ticket (age limit 12 years).",
  },
  {
    title: "Outside Food Prohibited",
    text: "Carrying outside food, eatables and beverages into the Coffee Trail is not permitted. Visitors may utilise the designated food and refreshment facilities, wherever available inside the premises.",
  },
  {
    title: "Plastic Bottles Prohibited",
    text: "Carrying plastic water bottles and other single-use plastic containers into the Coffee Trail is strictly prohibited in the interest of maintaining environmental cleanliness and protecting the natural surroundings.",
  },
  {
    title: "No Littering",
    text: "Visitors shall not throw waste, wrappers, food packets or any other materials along the trail. All waste shall be deposited only in designated dustbins.",
  },
  {
    title: "Protection of Coffee Plants and Produce",
    text: "Plucking, picking, removing or damaging coffee leaves, flowers, green berries, ripe coffee berries or any other plant material from the coffee plantations within the Coffee Trail premises is strictly prohibited. Visitors shall not damage or interfere with coffee plants, trees and other vegetation in any manner. Any violation shall be dealt with as per the rules and instructions prescribed by APFDC.",
  },
  {
    title: "Weekly Maintenance Day",
    text: "The Coffee Trail, Sunkarametta, shall remain CLOSED to visitors every Tuesday for routine maintenance and upkeep. No online bookings or counter ticket bookings are permitted for Tuesdays. However, APFDC reserves the right to modify the maintenance day or close the trail on any other day, if required, in the interest of maintenance, safety and administration.",
  },
];

/* ============================================================
   Helpers
   ============================================================ */
const formatDateForAPI = (date) => {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const parseTicketPrices = (ticketPricesRaw, visitDate) => {
  const fallback = { adult: 0, child: 0 };
  if (!ticketPricesRaw) return fallback;

  let parsed = ticketPricesRaw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return fallback;
    }
  }
  if (!Array.isArray(parsed)) return fallback;

  const visitISO = formatDateForAPI(visitDate);

  const isApplicableOnVisitDate = (item) => {
    const from = item?.effective_from
      ? String(item.effective_from).slice(0, 10)
      : null;
    const to = item?.effective_to
      ? String(item.effective_to).slice(0, 10)
      : null;
    if (from && visitISO < from) return false;
    if (to && visitISO > to) return false;
    return true;
  };

  const pickPrice = (type) => {
    const candidates = parsed.filter(
      (p) => String(p?.ticket_type || "").toUpperCase() === type,
    );
    if (!candidates.length) return 0;
    const applicable = candidates.filter(isApplicableOnVisitDate);
    const chosen = applicable.length
      ? applicable[applicable.length - 1]
      : candidates[candidates.length - 1];
    const price = Number(chosen?.price);
    return Number.isFinite(price) ? price : 0;
  };

  return { adult: pickPrice("ADULT"), child: pickPrice("CHILD") };
};

const showToast = (msg) => {
  if (Platform.OS === "android") ToastAndroid.show(msg, ToastAndroid.SHORT);
  else Alert.alert("", msg);
};

/* ============================================================
   Main Component
   ============================================================ */
const SunkaramettaPublicTicketing = () => {
  const today = new Date();
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();
  const { encodedData } = route.params || {};

  const [data, setData] = useState({});
  const [modalStatus, setModalStatus] = useState(false);
  const [modalText, setModalText] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [activeTab, setActiveTab] = useState("booking");

  const getInitialSelectedDate = () => {
    const d = new Date();
    if (d.getDay() === 2) d.setDate(d.getDate() + 1);
    return d;
  };

  const [selectedDate, setSelectedDate] = useState(getInitialSelectedDate);
  const [showCalendar, setShowCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [bookingData, setBookingData] = useState(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // ── Stored visitor details from localStorage ──
  const [storedUser, setStoredUser] = useState({
    mobileNumber: "",
    email: "",
    visitorName: "",
  });
  const [userDetailsLoaded, setUserDetailsLoaded] = useState(false);

  // ── Feedback state ──
  const [fbRating, setFbRating] = useState("");
  const [fbRemarks, setFbRemarks] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSubmitted, setFbSubmitted] = useState(false);

  // ticking "now"
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  // OTP state (kept but unused since OTP is skipped)
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [pendingVisitorValues, setPendingVisitorValues] = useState(null);
  const otpRefs = useRef([]);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  /* ============================================================
     Load stored visitor details on mount
     ============================================================ */
  useEffect(() => {
    (async () => {
      const saved = await getUserDetails();
      if (saved) {
        const loaded = {
          mobileNumber: saved.mobileNumber || "",
          email: saved.email || "",
          visitorName: saved.visitorName || "",
        };
        setStoredUser(loaded);
        if (loaded.mobileNumber)
          visitorFormik.setFieldValue("mobile", loaded.mobileNumber);
        if (loaded.email) visitorFormik.setFieldValue("email", loaded.email);
        if (loaded.visitorName)
          visitorFormik.setFieldValue("visitorName", loaded.visitorName);
      }
      setUserDetailsLoaded(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ============================================================
     Decode payment callback (fallback — normal flow goes via WebView)
     ============================================================ */
  useEffect(() => {
    if (!encodedData) return;
    try {
      let base64 = encodedData.replace(/-/g, "+").replace(/_/g, "/");
      while (base64.length % 4 !== 0) base64 += "=";
      const decodedString = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
      const parsedData = JSON.parse(decodedString);
      setData(parsedData);

      const callbackStatus = String(parsedData?.status || "").toLowerCase();
      const paymentStatus = String(
        parsedData?.paymentStatus || parsedData?.payment_status || "",
      ).toLowerCase();

      const isSuccess =
        callbackStatus === "success" &&
        !["failed", "failure", "cancelled", "canceled"].includes(paymentStatus);
      const isFailure =
        callbackStatus === "failure" ||
        callbackStatus === "failed" ||
        ["failed", "failure", "cancelled", "canceled"].includes(paymentStatus);

      if (isSuccess) {
        setModalStatus(false);
        setModalText("");
        setCurrentStep(4);
      } else if (isFailure) {
        setModalText(
          parsedData?.message ||
            "Your payment was not successful. Please verify the payment status before trying again.",
        );
        setModalStatus(true);
      } else {
        setModalText(
          parsedData?.message ||
            "We could not confirm your payment status. Please contact support and quote the order ID.",
        );
        setModalStatus(true);
      }
    } catch (_error) {
      setData({});
      setModalText(
        "We could not read the payment response. Please contact support before making another payment.",
      );
      setModalStatus(true);
    }
  }, [encodedData]);

  /* ============================================================
     Date helpers
     ============================================================ */
  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${day}-${month}-${date.getFullYear()}`;
  };

  const formatDateSlash = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${day}/${month}/${date.getFullYear()}`;
  };

  const isPastDate = (day) => {
    const candidate = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day,
    );
    const todayMidnight = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    return candidate < todayMidnight;
  };

  const isClosedTuesday = (day) => {
    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day,
    );
    return date.getDay() === 2;
  };

  const isToday = (date = selectedDate) =>
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  const parseTime = (str) => {
    if (!str) return null;
    const cleaned = String(str).trim().toUpperCase();
    const m = cleaned.match(
      /^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*(AM|PM)?$/,
    );
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ampm = m[4];
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return { hours: h, minutes: min };
  };

  const buildDateTime = (timeStr) => {
    const t = parseTime(timeStr);
    if (!t) return null;
    return new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      t.hours,
      t.minutes,
      0,
      0,
    );
  };

  const getSlotTimes = (slot) => {
    const parts = (slot.time || "").split(/\s*[–\-]\s*/);
    return { start: parts[0]?.trim() || "", end: parts[1]?.trim() || "" };
  };

  const SLOT_BOOKING_GRACE_MINUTES = 15;
  const isPastSlot = (slot) => {
    if (!isToday(selectedDate)) return false;
    const { start } = getSlotTimes(slot);
    const startDate = buildDateTime(start);
    if (!startDate) return false;
    const cutoff = startDate.getTime() + SLOT_BOOKING_GRACE_MINUTES * 60 * 1000;
    return now.getTime() >= cutoff;
  };

  /* ============================================================
     Formik #1
     ============================================================ */
  const formik = useFormik({
    initialValues: { adults: 0, childerns: 0, slot: "", timming: "" },
    validate: (values) => {
      const errors = {};
      const totalTickets = Number(values.adults) + Number(values.childerns);
      if (totalTickets === 0)
        errors.adults = "Please select at least one Adult or Children ticket";
      if (!values.slot) errors.slot = "Select Slot";
      return errors;
    },
    onSubmit: (values) => {
      const totalTickets = Number(values.adults) + Number(values.childerns);
      if (totalTickets === 0) {
        Alert.alert("", "Please select at least one Adult or Children ticket.");
        return;
      }
      if (!values.slot) {
        Alert.alert("", "Please select a time slot.");
        return;
      }
      const selectedSlot = slots.find(
        (s) => String(s.id) === String(values.slot),
      );
      const adultPrice = Number(selectedSlot?.adultPrice) || 0;
      const childPrice = Number(selectedSlot?.childPrice) || 0;
      const summary = {
        ...values,
        visitDate: formatDate(selectedDate),
        totalAmount:
          Number(values.adults) * adultPrice +
          Number(values.childerns) * childPrice,
      };
      setBookingData(summary);
      setCurrentStep(2);
    },
  });

  const { values, setFieldValue } = formik;

  const selectedSlot = slots.find((s) => String(s.id) === String(values.slot));
  const adultPrice = Number(selectedSlot?.adultPrice) || 0;
  const childPrice = Number(selectedSlot?.childPrice) || 0;

  /* ============================================================
     Fetch slots
     ============================================================ */
  const fetchAvailableTickets = useCallback(
    async (date) => {
      setSlotsLoading(true);
      const visitDate = formatDateForAPI(date);
      const response = await commonAPICall(
        `${AVIALBILETICKETS}visitDate=${visitDate}`,
        {},
        "GET",
        dispatch,
      );

      if (response.status === 200 && response.data) {
        const list = response.data?.Sunkaramitta_Slot_Availability || [];
        const mappedSlots = list.map((item) => {
          const prices = parseTicketPrices(item.ticket_prices, date);
          return {
            id: item.slot_id,
            time: `${item.start_time} – ${item.end_time}`,
            start_time: item.start_time,
            end_time: item.end_time,
            available: item.available_tickets,
            capacity: item.capacity,
            isAvailable: item.available,
            slotName: item.slot_name,
            adultPrice: prices.adult,
            childPrice: prices.child,
          };
        });
        setSlots(mappedSlots);

        const firstAvailable = mappedSlots.find(
          (s) => s.isAvailable && !isPastSlot(s),
        );
        if (firstAvailable) {
          formik.setFieldValue("slot", String(firstAvailable.id));
          formik.setFieldValue("timming", firstAvailable.time);
        } else {
          formik.setFieldValue("slot", "");
          formik.setFieldValue("timming", "");
        }
      } else {
        setSlots([]);
      }
      setSlotsLoading(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [dispatch],
  );

  useEffect(() => {
    fetchAvailableTickets(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  useEffect(() => {
    if (!values.slot) return;
    const current = slots.find((s) => String(s.id) === String(values.slot));
    if (current && isPastSlot(current)) {
      setFieldValue("slot", "");
      setFieldValue("timming", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const totalAmount =
    Number(values.adults) * adultPrice + Number(values.childerns) * childPrice;

  const changeMonth = (direction) => {
    const next = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + direction,
      1,
    );
    const currentMonthStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      1,
    );
    if (next < currentMonthStart) return;
    setCurrentMonth(next);
  };

  const getCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  };

  const updateCount = (field, change) => {
    const current = Number(values[field]) || 0;
    setFieldValue(field, Math.max(0, current + change));
  };

  const selectSlot = (slot) => {
    if (!slot.isAvailable) return;
    if (isPastSlot(slot)) return;
    setFieldValue("slot", String(slot.id));
    setFieldValue("timming", slot.time);
  };

  const isSameDate = (day) =>
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === currentMonth.getMonth() &&
    selectedDate.getFullYear() === currentMonth.getFullYear();

  /* ============================================================
     OTP helpers (kept for compatibility, but OTP flow is skipped)
     ============================================================ */
  const resetOtpInputs = (message = "") => {
    setOtpValues(["", "", "", "", "", ""]);
    setOtpError(message);
  };

  const sendOtp = async (values) => {
    try {
      setSendingOtp(true);
      const { mobile, ...rest } = values;
      const payload = { ...rest, mobileNumber: mobile };
      const response = await commonAPICall(SENDOTP, payload, "post", dispatch);
      if (response.status === 200) {
        setShowOtpModal(true);
        setOtpValues(["", "", "", "", "", ""]);
        setOtpError("");
      } else {
        Alert.alert(
          "",
          response?.data?.message || "Failed to send OTP. Please try again.",
        );
      }
    } catch (err) {
      Alert.alert("", err?.message || "Failed to send OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };




  const getDeviceMetadata = async () => {
  return {
    platform: Platform.OS,
    osName: Device.osName,
    osVersion: Device.osVersion,
    osBuildId: Device.osBuildId,
    deviceName: Device.deviceName,
    deviceType: Device.deviceType,
    brand: Device.brand,
    manufacturer: Device.manufacturer,
    modelName: Device.modelName,
    modelId: Device.modelId,
    deviceYearClass: Device.deviceYearClass,

    appName: Application.applicationName,
    appVersion: Application.nativeApplicationVersion,
    appBuildNumber: Application.nativeBuildVersion,
    applicationId: Application.applicationId,

    isDevice: Device.isDevice,
    appOwnership: Constants?.appOwnership ?? null,
  };
};

  const createSunkaramettaBooking = async (values) => {
    const response = await commonAPICall(
      CREATESUNKARAMETTABOOKING,
      values,
      "post",
      dispatch,
    );

    console.log("payload",values,`${base_url}${CREATESUNKARAMETTABOOKING}`)

    if (response.status === 200) return { success: true, data: response.data };
    return {
      success: false,
      message: response?.data?.message || "Booking failed. Please try again.",
    };
  };

  const sunkaramettaPayment = async (values) => {
    const response = await commonAPICall(
      SUNKARAMETTAPAYMENT,
      values,
      "post",
      dispatch,
    );
    if (response.status === 200) return { success: true, data: response.data };
    return {
      success: false,
      message:
        response?.data?.message ||
        "Unable to initiate payment. Please try again.",
    };
  };

  /* ============================================================
     redirectToHdfcSmartGateway — navigates to in-app WebViewScreen
     ============================================================ */
  const redirectToHdfcSmartGateway = async (responseData, finalTicket) => {
    const paymentUrl =
      responseData?.payment_links?.web ||
      responseData?.data?.payment_links?.web ||
      responseData?.data?.data?.payment_links?.web ||
      responseData?.paymentUrl ||
      responseData?.data?.paymentUrl ||
      responseData?.data?.data?.paymentUrl ||
      responseData?.redirectUrl ||
      responseData?.data?.redirectUrl ||
      responseData?.data?.data?.redirectUrl ||
      responseData?.url ||
      responseData?.data?.url ||
      responseData?.data?.data?.url;

    if (!paymentUrl) {
      throw new Error(
        "Payment link not found in server response. Please contact support.",
      );
    }

    navigation.navigate("WebViewScreen", {
      url: paymentUrl,
      redirectToMyBookings: true,
      bookingData: finalTicket,
    });
  };

  /* ============================================================
     Direct booking + payment flow (NO OTP)
     ============================================================ */
  const proceedToPayment = async (visitorValues) => {
    if (!termsAccepted) {
      showToast("Please accept the Terms & Conditions to continue.");
      return;
    }

    const latestStored = (await getUserDetails()) || {};
    const emailToUse =
      latestStored.email || visitorValues?.email || visitorFormik.values.email;
    const mobileToUse =
      latestStored.mobileNumber ||
      visitorValues?.mobile ||
      visitorFormik.values.mobile;
    const nameToUse =
      latestStored.visitorName ||
      visitorValues?.visitorName ||
      visitorFormik.values.visitorName ||
      "Visitor";

    if (!mobileToUse || !emailToUse) {
      Alert.alert(
        "",
        "Mobile number and email are required. Please update your profile details.",
      );
      return;
    }

    try {
      setIsProcessingPayment(true);

      const [dd, mm, yyyy] = (bookingData?.visitDate || "").split("-");
      const visitDateAPI = `${yyyy}-${mm}-${dd}`;

      const deviceMetadata = await getDeviceMetadata();


     const bookingPayload = {
  visitDate: visitDateAPI,
  slotId: Number(bookingData?.slot),
  email: emailToUse,
  mobileNumber: mobileToUse,
  adultCount: Number(bookingData?.adults),
  childCount: Number(bookingData?.childerns),
  visitorName: nameToUse,

  sourceType: 'MOBILE APP-'+JSON.stringify(deviceMetadata),

};

      const bookingResult = await createSunkaramettaBooking(bookingPayload);
      if (!bookingResult.success) {
        Alert.alert(
          "",
          bookingResult.message || "Booking failed. Please try again.",
        );
        setIsProcessingPayment(false);
        return;
      }

      const bookingNumber =
        bookingResult?.data?.bookingNumber ||
        bookingResult?.data?.booking_number ||
        bookingResult?.data?.data?.bookingNumber;

      if (!bookingNumber) {
        Alert.alert("", "Booking number not received from server.");
        setIsProcessingPayment(false);
        return;
      }

      const paymentResult = await sunkaramettaPayment({ bookingNumber });
      if (!paymentResult.success) {
        Alert.alert(
          "",
          paymentResult.message ||
            "Payment initiation failed. Please try again.",
        );
        setIsProcessingPayment(false);
        return;
      }

      const finalTicket = {
        ...bookingData,
        email: emailToUse,
        mobile: mobileToUse,
        visitorName: nameToUse,
        bookingId: bookingNumber,
        paymentData: paymentResult.data,
        callbackUrl: SUNKARAMETTA_PAYMENT_CALLBACK_URL,
        bookingDate: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setBookingData(finalTicket);
      setShowOtpModal(false);

      await redirectToHdfcSmartGateway(paymentResult.data, finalTicket);
    } catch (err) {
      Alert.alert(
        "",
        err?.message || "Something went wrong. Please try again.",
      );
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const verifyOtp = async () => {
    // Kept for compatibility but unused
  };

  const handleOtpChange = (index, value) => {
    // Kept for compatibility but unused
  };

  const handleOtpKeyDown = (index, e) => {
    // Kept for compatibility but unused
  };

  const resendOtp = async () => {
    // Kept for compatibility but unused
  };

  const closeOtpModal = () => {
    setShowOtpModal(false);
    setOtpValues(["", "", "", "", "", ""]);
    setOtpError("");
    setOtpLoading(false);
    setSendingOtp(false);
  };

  /* ============================================================
     Formik #2 (Visitor) — values are frozen/prefilled from cache
     ============================================================ */
  const visitorFormik = useFormik({
    initialValues: { mobile: "", email: "", visitorName: "" },
    validate: (vals) => {
      const errors = {};
      if (!vals.mobile.trim()) errors.mobile = "Mobile number is required";
      else if (!/^\d{10}$/.test(vals.mobile.trim()))
        errors.mobile = "Enter a valid 10-digit mobile number";
      if (!vals.email.trim()) errors.email = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vals.email.trim()))
        errors.email = "Enter a valid email address";
      return errors;
    },
    onSubmit: async (visitorValues) => {
      if (!termsAccepted) {
        showToast("Please accept the Terms & Conditions to continue.");
        return;
      }
      await saveUserDetails({
        mobileNumber: visitorValues.mobile.trim(),
        email: visitorValues.email.trim(),
        visitorName: visitorValues.visitorName.trim(),
      });
      setPendingVisitorValues(visitorValues);
      await proceedToPayment(visitorValues);
    },
  });

  const visitorCountText = bookingData
    ? `${Number(bookingData.adults) + Number(bookingData.childerns)} (${
        bookingData.adults
      } Adults + ${bookingData.childerns} ${
        Number(bookingData.childerns) === 1 ? "Child" : "Children"
      })`
    : "";

  const hasTickets = Number(values.adults) + Number(values.childerns) > 0;

  /* ============================================================
     Feedback submission — calls SUBMIT_FEEDBACK directly (no token API)
     ============================================================ */
  const submitFeedback = async () => {
    if (!fbRating) {
      showToast("Please select a feedback rating.");
      return;
    }
    if (!fbRemarks.trim()) {
      showToast("Please enter your remarks.");
      return;
    }

    // Resolve username / userId from store (LoginReducer) or cached details
    let username = "";
    let userId = "";
    try {
      const state = store.getState?.() || {};
      const login = state?.LoginReducer || {};
      username = login.username || login.userName || "";
      userId = login.userId || login.id || "";
    } catch (_e) {
      // fall back to cached details below
    }
    if (!username || !userId) {
      const cached = (await getUserDetails()) || {};
      username =
        username ||
        cached.visitorName ||
        visitorFormik.values.visitorName ||
        "Guest";
      userId =
        userId || cached.mobileNumber || visitorFormik.values.mobile || "GUEST";
    }

    try {
      setFbSubmitting(true);
      const response = await commonAPICall(
        SUBMIT_FEEDBACK,
        {
          status: fbRating,
          remarks: fbRemarks.trim(),
          username,
          userId,
        },
        "post",
        dispatch,
      );

      if (response.status === 200) {
        showToast("Feedback submitted successfully");
        setFbSubmitted(true);
        setFbRating("");
        setFbRemarks("");
      } else {
        showToast(response?.data?.message || "Failed to submit the feedback");
      }
    } catch (error) {
      console.error("Feedback submission error:", error?.message);
      showToast("Something went wrong");
    } finally {
      setFbSubmitting(false);
    }
  };

  /* ============================================================
     Download ticket (print)
     ============================================================ */
  const handlePrint = async () => {
    try {
      const html = buildTicketHtml(data);
      await Print.printAsync({ html });
    } catch (_err) {
      showToast("Could not generate ticket PDF.");
    }
  };

  const shareValue = async (value) => {
    if (!value) return;
    try {
      await Share.share({ message: String(value) });
    } catch (_error) {
      showToast("Could not share this value.");
    }
  };

  const buildTicketHtml = (d) => `
    <html><body style="font-family: Arial; padding: 20px;">
      <h2>Coffee Trail - Sunkarametta Wooden Bridge</h2>
      <p><b>Booking ID:</b> ${d?.bookingNumber ?? "-"}</p>
      <p><b>Visit Date:</b> ${d?.visitDate ?? "-"}</p>
      <p><b>Time Slot:</b> Slot ${d?.slotId} (${d?.slotTiming ?? "-"})</p>
      <p><b>Adults:</b> ${d?.adultCount ?? 0}</p>
      <p><b>Children:</b> ${d?.childCount ?? 0}</p>
      <p><b>Email:</b> ${d?.email ?? "-"}</p>
      <p><b>Mobile:</b> ${d?.mobile ?? "-"}</p>
      <p><b>Total Amount:</b> ₹ ${d?.amount ?? 0}</p>
      ${
        d?.qrCode
          ? `<img src="data:${d?.qrCodeContentType};base64,${d?.qrCode}" style="width:200px;height:200px;" />`
          : ""
      }
    </body></html>
  `;

  const handleBackToHome = () => {
    setModalStatus(false);
    setModalText("");
    setData({});
    setBookingData(null);
    setCurrentStep(1);
    setTermsAccepted(false);
    setShowOtpModal(false);
    setShowTermsModal(false);
    setOtpValues(["", "", "", "", "", ""]);
    setOtpError("");
    setPendingVisitorValues(null);
    formik.resetForm();
    if (storedUser.mobileNumber)
      visitorFormik.setFieldValue("mobile", storedUser.mobileNumber);
    if (storedUser.email)
      visitorFormik.setFieldValue("email", storedUser.email);
    if (storedUser.visitorName)
      visitorFormik.setFieldValue("visitorName", storedUser.visitorName);
    navigation.navigate("Home");
  };

  /* ============================================================
     Counter Card
     ============================================================ */
  const CounterCard = ({ title, subtitle, value, onMinus, onPlus, total }) => (
    <View style={styles.counterCard}>
      <View style={styles.counterLeft}>
        <Text style={styles.counterTitle}>{title}</Text>
        <Text style={styles.counterSubtitle}>{subtitle}</Text>
      </View>

      <View style={styles.counterControls}>
        <TouchableOpacity
          style={styles.pinkBtn}
          onPress={onMinus}
          disabled={value <= 0}
          activeOpacity={0.8}
        >
          <Text style={styles.pinkBtnText}>−</Text>
        </TouchableOpacity>

        <Text style={styles.counterValue}>{value}</Text>

        <TouchableOpacity
          style={styles.pinkBtn}
          onPress={onPlus}
          activeOpacity={0.8}
        >
          <Text style={styles.pinkBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.counterTotal}>₹{total}</Text>
    </View>
  );

  /* ============================================================
     Feedback Rating Options
     ============================================================ */
  const FEEDBACK_OPTIONS = [
    { value: "excellent", label: "Excellent", icon: "star" },
    { value: "good", label: "Good", icon: "thumbs-up" },
    { value: "average", label: "Average", icon: "meh-o" },
    { value: "poor", label: "Poor", icon: "thumbs-down" },
  ];

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <FormikProvider value={formik}>
      <View style={styles.screen}>
        <StatusBar
          barStyle="light-content"
          backgroundColor="#9fc5e8"
          translucent
        />

        <ScrollView
          style={styles.bookingScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ================= HERO ================= */}
          <View style={styles.heroWrap}>
            <Image
              source={sunkaraimage}
              style={styles.heroImage}
              resizeMode="cover"
            />
            <View style={styles.heroFade} />
          </View>

          {/* ================= TABS ================= */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={styles.tabItem}
              onPress={() => setActiveTab("booking")}
              activeOpacity={0.8}
            >
              <Icon
                name="ticket"
                size={17}
                color={activeTab === "booking" ? "#d32f2f" : "#374151"}
                style={{ transform: [{ rotate: "-40deg" }] }}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === "booking" && styles.tabLabelActive,
                ]}
              >
                Ticket Booking
              </Text>
              {activeTab === "booking" && <View style={styles.tabUnderline} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tabItem}
              onPress={() => setActiveTab("about")}
              activeOpacity={0.8}
            >
              <Icon
                name="info-circle"
                size={17}
                color={activeTab === "about" ? "#d32f2f" : "#374151"}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === "about" && styles.tabLabelActive,
                ]}
              >
                About
              </Text>
              {activeTab === "about" && <View style={styles.tabUnderline} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tabItem}
              onPress={() => setActiveTab("feedback")}
              activeOpacity={0.8}
            >
              <Icon
                name="star-o"
                size={17}
                color={activeTab === "feedback" ? "#d32f2f" : "#374151"}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === "feedback" && styles.tabLabelActive,
                ]}
              >
                Feedback
              </Text>
              {activeTab === "feedback" && <View style={styles.tabUnderline} />}
            </TouchableOpacity>
          </View>

          {/* ================= ABOUT TAB ================= */}
          {activeTab === "about" && (
            <View style={styles.tabContent}>
              <Text style={styles.aboutHeading}>
                Coffee Trail · Sunkarametta
              </Text>
              <Text style={styles.aboutText}>
                Sunkarametta's Coffee Trail lets visitors walk through shaded
                coffee plantations, forest scenery and the wooden bridge.
                Managed by Andhra Pradesh Forest Development Corporation Limited
                (APFDCL) as part of its eco-tourism initiative.
              </Text>
              <Text style={styles.aboutHeading}>Timings</Text>
              <Text style={styles.aboutText}>
                The trail is open on all days except Tuesdays. Entry is allowed
                only during your booked slot. Please report at the entrance 15
                minutes before your slot begins.
              </Text>
              <Text style={styles.aboutHeading}>Location</Text>
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(
                    "https://www.google.com/maps/search/?api=1&query=18.271918,82.970919",
                  )
                }
              >
                <Text style={styles.aboutLink}>Open in Google Maps →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ================= FEEDBACK TAB ================= */}
          {activeTab === "feedback" && (
            <View style={styles.tabContent}>
              {/* <View style={styles.feedbackHeader}>
                <Icon name="comments-o" size={22} color="#fb641b" />
                <Text style={styles.feedbackHeading}>
                  {" "}
                  Provide feedback to enhance the software experience.
                </Text>
              </View> */}

              {fbSubmitted ? (
                <View style={styles.feedbackSuccessCard}>
                  <Icon name="check-circle" size={40} color="#16a34a" />
                  <Text style={styles.feedbackSuccessTitle}>
                    Thank you for your feedback!
                  </Text>
                  <Text style={styles.feedbackSuccessSub}>
                    Your valuable input helps us improve the visitor experience.
                  </Text>
                  <TouchableOpacity
                    style={styles.feedbackAgainBtn}
                    onPress={() => setFbSubmitted(false)}
                  >
                    <Text style={styles.feedbackAgainText}>
                      Submit Another Feedback
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.feedbackCard}>
                  <Text style={styles.feedbackLabel}>
                    How was your experience?{" "}
                    <Text style={{ color: "red" }}>*</Text>
                  </Text>

                  <View style={styles.ratingRow}>
                    {FEEDBACK_OPTIONS.map((opt) => {
                      const selected = fbRating === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.ratingOption,
                            selected && styles.ratingOptionSelected,
                          ]}
                          onPress={() => setFbRating(opt.value)}
                          activeOpacity={0.8}
                        >
                          <Icon
                            name={opt.icon}
                            size={18}
                            color={selected ? "#fff" : "#d32f2f"}
                          />
                          <Text
                            style={[
                              styles.ratingOptionText,
                              selected && { color: "#fff" },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={styles.feedbackLabel}>
                    Remarks <Text style={{ color: "red" }}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.feedbackInput}
                    multiline
                    numberOfLines={5}
                    maxLength={200}
                    value={fbRemarks}
                    onChangeText={setFbRemarks}
                    placeholder="Give your valuable feedback"
                    placeholderTextColor="#94a3b8"
                    textAlignVertical="top"
                  />
                  <Text style={styles.feedbackCharCount}>
                    {fbRemarks.length}/200
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.feedbackSubmitBtn,
                      (fbSubmitting || !fbRating || !fbRemarks.trim()) && {
                        opacity: 0.6,
                      },
                    ]}
                    onPress={submitFeedback}
                    disabled={fbSubmitting || !fbRating || !fbRemarks.trim()}
                    activeOpacity={0.9}
                  >
                    {fbSubmitting ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Icon name="check" size={14} color="#fff" />
                        <Text style={styles.feedbackSubmitText}>
                          {" "}
                          Submit Feedback
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <View style={styles.feedbackHelpRow}>
                    <TouchableOpacity
                      style={styles.feedbackHelpBtn}
                      onPress={() => Linking.openURL("tel:+919390538593")}
                    >
                      <Icon name="phone" size={13} color="#0d7a63" />
                      <Text style={styles.feedbackHelpText}> Call Support</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* ================= BOOKING TAB ================= */}
          {activeTab === "booking" && (
            <>
              {/* ---------- STEP 1 ---------- */}
              {currentStep === 1 && (
                <View style={styles.stepWrap}>
                  <View style={styles.dateSlotRow}>
                    <View style={styles.dateColumn}>
                      <Text style={styles.dateLabel}>
                        Date<Text style={styles.dateAsterisk}>*</Text>
                      </Text>

                      <TouchableOpacity
                        style={styles.dateInputCard}
                        activeOpacity={0.85}
                        onPress={() => setShowCalendar((s) => !s)}
                      >
                        <Text style={styles.dateInputText}>
                          {formatDateSlash(selectedDate)}
                        </Text>
                        <Icon name="calendar-o" size={20} color="#1f8a4c" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.slotColumn}>
                      <Text style={styles.slotHeading}>
                        Select Time Slot
                        <Text style={styles.dateAsterisk}>*</Text>
                      </Text>

                      {slotsLoading ? (
                        <View style={styles.slotLoading}>
                          <ActivityIndicator size="small" color="#1f8a4c" />
                          <Text style={{ marginTop: 8, color: "#64748b" }}>
                            Loading slots...
                          </Text>
                        </View>
                      ) : slots.length === 0 ? (
                        <View style={styles.slotEmpty}>
                          <Icon name="ban" size={22} color="#94a3b8" />
                          <Text style={styles.slotEmptyTitle}>
                            No slots available
                          </Text>
                          <Text style={styles.slotEmptySub}>
                            Try a different date.
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.slotDropdownContainer}>
                          <Picker
                            selectedValue={values.slot}
                            onValueChange={(itemValue) => {
                              const selected = slots.find(
                                (slot) => String(slot.id) === itemValue,
                              );

                              if (
                                selected &&
                                selected.isAvailable &&
                                !isPastSlot(selected)
                              ) {
                                selectSlot(selected);
                              }
                            }}
                            style={styles.slotDropdown}
                          >
                            <Picker.Item label="Select Slot" value="" />

                            {slots.map((slot) => {
                              const pastSlot = isPastSlot(slot);
                              const isDisabled = !slot.isAvailable || pastSlot;

                              return (
                                <Picker.Item
                                  key={slot.id}
                                  label={`${
                                    slot.slotName || `Slot ${slot.id}`
                                  } | ${slot.time} | ${
                                    !slot.isAvailable
                                      ? "Sold Out"
                                      : pastSlot
                                        ? "Booking Closed"
                                        : `${slot.available} Tickets Available`
                                  }`}
                                  value={String(slot.id)}
                                  enabled={!isDisabled}
                                />
                              );
                            })}
                          </Picker>
                        </View>
                      )}

                      {formik.submitCount > 0 && formik.errors.slot && (
                        <Text style={styles.errorText}>
                          {formik.errors.slot}
                        </Text>
                      )}
                    </View>
                  </View>

                  {showCalendar && (
                    <View style={styles.calendarBox}>
                      <View style={styles.calendarHeader}>
                        <TouchableOpacity onPress={() => changeMonth(-1)}>
                          <Icon name="chevron-left" size={16} color="#004d40" />
                        </TouchableOpacity>
                        <Text style={styles.calendarTitle}>
                          {currentMonth.toLocaleString("en-US", {
                            month: "long",
                            year: "numeric",
                          })}
                        </Text>
                        <TouchableOpacity onPress={() => changeMonth(1)}>
                          <Icon
                            name="chevron-right"
                            size={16}
                            color="#004d40"
                          />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.calendarGrid}>
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                          (d) => (
                            <Text key={d} style={styles.weekday}>
                              {d}
                            </Text>
                          ),
                        )}
                        {getCalendarDays().map((day, i) => (
                          <View key={i} style={styles.calendarCell}>
                            {day ? (
                              (() => {
                                const disabled =
                                  isPastDate(day) || isClosedTuesday(day);
                                const selected = isSameDate(day);
                                return (
                                  <TouchableOpacity
                                    style={[
                                      styles.calendarDay,
                                      selected && styles.calendarDaySelected,
                                      disabled && styles.calendarDayDisabled,
                                    ]}
                                    disabled={disabled}
                                    onPress={() => {
                                      if (disabled) return;
                                      setSelectedDate(
                                        new Date(
                                          currentMonth.getFullYear(),
                                          currentMonth.getMonth(),
                                          day,
                                        ),
                                      );
                                      setShowCalendar(false);
                                    }}
                                  >
                                    <Text
                                      style={[
                                        styles.calendarDayText,
                                        selected && { color: "#fff" },
                                        disabled && { color: "#c0c8c8" },
                                      ]}
                                    >
                                      {day}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })()
                            ) : (
                              <View style={styles.calendarDay} />
                            )}
                          </View>
                        ))}
                      </View>

                      <Text style={styles.calendarNote}>
                        Tuesday closed · Sunkarametta Coffee Trail
                      </Text>
                    </View>
                  )}

                  {/* ADULT CARD */}
                  <CounterCard
                    title="Adult"
                    subtitle={`For Each ${adultPrice}/-`}
                    value={Number(values.adults)}
                    onMinus={() => updateCount("adults", -1)}
                    onPlus={() => updateCount("adults", 1)}
                    total={Number(values.adults) * adultPrice}
                  />

                  {/* CHILD CARD */}
                  <CounterCard
                    title="Child"
                    subtitle={`For Each ${childPrice}/-`}
                    value={Number(values.childerns)}
                    onMinus={() => updateCount("childerns", -1)}
                    onPlus={() => updateCount("childerns", 1)}
                    total={Number(values.childerns) * childPrice}
                  />

                  {/* TOTAL + PAY NOW */}
                  <View style={styles.totalPayCard}>
                    <View style={styles.totalLeft}>
                      <Text style={styles.totalLabel}>Total Amount</Text>
                      <Text style={styles.totalValue}>₹{totalAmount}</Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.payNowBtn,
                        !hasTickets && { opacity: 0.6 },
                      ]}
                      disabled={!hasTickets}
                      onPress={formik.handleSubmit}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.payNowText}>Pay Now</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.noRefundBadge}>
                    <Icon name="info-circle" size={11} color="#b45309" />
                    <Text style={styles.noRefundText}>
                      {" "}
                      Once a booking is confirmed, cancellations, rescheduling,
                      and refunds will not be permitted.
                    </Text>
                  </View>
                </View>
              )}

              {/* ---------- STEP 2 ---------- */}
              {currentStep === 2 && (
                <View style={styles.stepWrap}>
                  <View style={styles.step2Card}>
                    <Text style={styles.step2Title}>Booking Details</Text>
                    {[
                      ["Visit Date", bookingData?.visitDate],
                      [
                        "Time Slot",
                        `${bookingData?.timming} (Slot ${bookingData?.slot})`,
                      ],
                      ["Adults", bookingData?.adults],
                      ["Children", bookingData?.childerns],
                      ["Total Amount", `₹ ${bookingData?.totalAmount}`],
                    ].map(([k, v]) => (
                      <View key={k} style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{k}</Text>
                        <Text style={styles.infoValue}>{v}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.step2Card}>
                    <Text style={styles.step2Title}>Visitor Details</Text>

                    <Text style={styles.label}>
                      Contact Mobile No. <Text style={{ color: "red" }}>*</Text>
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        visitorFormik.errors.mobile &&
                          visitorFormik.touched.mobile &&
                          styles.inputError,
                        { backgroundColor: "#f0f4f8" },
                      ]}
                      value={visitorFormik.values.mobile}
                      editable={false}
                      placeholder="Mobile number"
                    />

                    <Text style={styles.label}>
                      Email ID <Text style={{ color: "red" }}>*</Text>
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        visitorFormik.errors.email &&
                          visitorFormik.touched.email &&
                          styles.inputError,
                        { backgroundColor: "#f0f4f8" },
                      ]}
                      value={visitorFormik.values.email}
                      editable={false}
                      placeholder="Email id"
                    />

                    <Text style={styles.label}>Visitor Name (optional)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: "#f0f4f8" }]}
                      value={visitorFormik.values.visitorName}
                      editable={false}
                      placeholder="Name"
                    />

                    <Text style={styles.label}>No. of Visitors</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: "#f9fbfe" }]}
                      value={visitorCountText}
                      editable={false}
                    />

                    <TouchableOpacity
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginTop: 12,
                      }}
                      onPress={() => {
                        const next = !termsAccepted;
                        setTermsAccepted(next);
                        if (next) {
                          setShowTermsModal(true);
                        }
                      }}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderWidth: 1,
                          borderColor: termsAccepted ? "#1f8a4c" : "#94a3b8",
                          backgroundColor: termsAccepted ? "#1f8a4c" : "#fff",
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: 8,
                          borderRadius: 3,
                        }}
                      >
                        {termsAccepted && (
                          <Icon name="check" size={12} color="#fff" />
                        )}
                      </View>
                      <Text style={{ flex: 1, fontSize: 13, color: "#46536c" }}>
                        I have read and agree to the{" "}
                        <Text
                          style={{
                            color: "#1f8a4c",
                            textDecorationLine: "underline",
                            fontWeight: "700",
                          }}
                          onPress={() => setShowTermsModal(true)}
                        >
                          Terms & Conditions
                        </Text>
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.actionBar}>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => setCurrentStep(1)}
                    >
                      <Icon name="arrow-left" size={13} color="#004d40" />
                      <Text style={styles.backBtnText}> Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.payBtn}
                      onPress={visitorFormik.handleSubmit}
                      disabled={isProcessingPayment}
                    >
                      {isProcessingPayment ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Text style={styles.payBtnText}>
                            Proceed to Payment{" "}
                          </Text>
                          <Icon name="arrow-right" size={13} color="#fff" />
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* ---------- STEP 4 — TICKET (fallback for deep-link flow) ---------- */}
              {currentStep === 4 && (
                <View style={styles.stepWrap}>
                  <View style={styles.successBadge}>
                    <Icon name="check-circle" size={34} color="#16a34a" />
                    <View style={{ marginLeft: 12 }}>
                      <Text style={styles.successTitle}>
                        Booking Successful!
                      </Text>
                      <Text style={styles.successSub}>
                        Your entry ticket has been generated.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.ticketCard}>
                    {data?.qrCode ? (
                      <View style={styles.qrWrap}>
                        <Image
                          source={{
                            uri: `data:${data?.qrCodeContentType};base64,${data?.qrCode}`,
                          }}
                          style={styles.qrImage}
                        />
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#94a3b8",
                            marginTop: 6,
                          }}
                        >
                          Scan at entry
                        </Text>
                      </View>
                    ) : null}

                    <View style={{ marginTop: 12 }}>
                      {[
                        ["Booking ID", data?.bookingNumber ?? "-"],
                        ["Visit Date", data?.visitDate],
                        [
                          "Time Slot",
                          `Slot ${data?.slotId} (${data?.slotTiming ?? ""})`,
                        ],
                        ["Adults", data?.adultCount],
                        ["Children", data?.childCount],
                        ["Email", data?.email],
                        ["Mobile No", data?.mobile],
                        ["Total Amount", `₹ ${data?.amount}`],
                      ].map(([k, v]) => (
                        <View key={k} style={styles.ticketRowLine}>
                          <Text style={styles.ticketLabel}>{k}</Text>
                          <Text style={styles.ticketValue}>{v}</Text>
                        </View>
                      ))}
                      <Text style={styles.ticketWarn}>
                        The ticket should be sent to whichever email address is
                        entered.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.alertBoxRed}>
                    <Icon
                      name="exclamation-triangle"
                      size={16}
                      color="#dc3545"
                    />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.alertTitleRed}>
                        **STRICT ENTRY TIMING**
                      </Text>
                      <Text style={styles.alertTextRed}>
                        Visitors must report within 30 minutes of their
                        scheduled booking slot. Entry will be strictly denied
                        after the permitted 30-minute grace period. No
                        exceptions will be entertained.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.alertBoxGreen}>
                    <Icon name="phone" size={16} color="#004d40" />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.alertTitleGreen}>Need Help?</Text>
                      <Text style={styles.alertTextGreen}>
                        For any queries or assistance, please contact us:{"\n"}
                        <Text
                          style={{ fontWeight: "600" }}
                          onPress={() => Linking.openURL("tel:+919390538593")}
                        >
                          +91 93905 38593
                        </Text>{" "}
                        |{" "}
                        <Text
                          style={{ fontWeight: "600" }}
                          onPress={() => Linking.openURL("tel:+918500636324")}
                        >
                          +91 85006 36324
                        </Text>
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.downloadBtn}
                    onPress={handlePrint}
                  >
                    <Icon name="download" size={14} color="#fff" />
                    <Text style={styles.downloadBtnText}> Download Ticket</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.homeButton}
                    onPress={handleBackToHome}
                  >
                    <Text style={styles.homeButtonText}>Back to Home</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* ================= TERMS MODAL ================= */}
        <Modal
          visible={showTermsModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowTermsModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.termsModal}>
              <View style={styles.termsModalHeader}>
                <Text style={styles.termsModalTitle}>Terms & Conditions</Text>
                <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                  <Text style={{ fontSize: 22, color: "#64748b" }}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={{ padding: 14 }}>
                <Text style={styles.termsIntro}>
                  By booking a ticket for the{" "}
                  <Text style={{ fontWeight: "700" }}>
                    Coffee Trail — Sunkarametta Wooden Bridge
                  </Text>
                  , you agree to the following terms and conditions. Please read
                  them carefully.{"\n"}
                   <Text style={{color:"red"}}>
                  Once a booking is confirmed, cancellations, rescheduling, and refunds will not be permitted.
STRICT ENTRY TIMING : Report within 30 minutes of the booked slot time. No entry will be permitted thereafter.
 
                </Text>
                  
                </Text>
               
                {TERMS_AND_CONDITIONS.map((term, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.termItem,
                      term.important && styles.termItemImportant,
                    ]}
                  >
                    <View style={styles.termNumber}>
                      <Text
                        style={{
                          color: "#fff",
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.termTitle}>
                        {term.title}
                        {term.important && (
                          <Text style={{ color: "#b45309", fontSize: 10 }}>
                            {" "}
                            Important
                          </Text>
                        )}
                      </Text>
                      <Text style={styles.termText}>{term.text}</Text>
                    </View>
                  </View>
                ))}
                <View style={styles.termsClosing}>
                  <Text style={{ fontSize: 12, color: "#46536c" }}>
                    Booking or purchasing a ticket implies full acceptance of
                    the above terms and conditions by the visitor.
                  </Text>
                </View>
              </ScrollView>
              <View style={styles.termsFooter}>
                <TouchableOpacity
                  style={styles.termsAgreeBtn}
                  onPress={() => {
                    setTermsAccepted(true);
                    setShowTermsModal(false);
                  }}
                >
                  <Icon name="check-circle" size={14} color="#fff" />
                  <Text style={styles.termsAgreeText}> I Agree & Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* ================= OTP MODAL (kept for compatibility, not shown) ================= */}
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
                Enter the 6-digit code sent to {pendingVisitorValues?.mobile} &{" "}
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
                <TouchableOpacity
                  onPress={() => {
                    closeOtpModal();
                    setCurrentStep(2);
                  }}
                >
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

        {/* ================= PAYMENT RESULT MODAL ================= */}
        <Modal
          visible={modalStatus}
          animationType="fade"
          transparent
          onRequestClose={() => setModalStatus(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentModal}>
              <TouchableOpacity
                style={styles.paymentClose}
                onPress={() => setModalStatus(false)}
              >
                <Text style={{ fontSize: 20, color: "#64748b" }}>&times;</Text>
              </TouchableOpacity>

              <View
                style={[
                  styles.paymentHeader,
                  String(data?.status || "").toLowerCase() === "failure"
                    ? styles.paymentHeaderFailed
                    : styles.paymentHeaderPending,
                ]}
              >
                <View
                  style={[
                    styles.paymentIcon,
                    String(data?.status || "").toLowerCase() === "failure"
                      ? { backgroundColor: "#fee2e2" }
                      : { backgroundColor: "#fef3c7" },
                  ]}
                >
                  <Icon
                    name={
                      String(data?.status || "").toLowerCase() === "failure"
                        ? "times"
                        : "exclamation"
                    }
                    size={26}
                    color={
                      String(data?.status || "").toLowerCase() === "failure"
                        ? "#dc2626"
                        : "#b45309"
                    }
                  />
                </View>
                <View style={{ marginLeft: 14, flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      color: "#94a3b8",
                      fontWeight: "700",
                      letterSpacing: 1,
                    }}
                  >
                    PAYMENT UPDATE
                  </Text>
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "700",
                      color: "#1e293b",
                      marginTop: 2,
                    }}
                  >
                    {String(data?.status || "").toLowerCase() === "failure"
                      ? "Payment Failed"
                      : "Payment Unconfirmed"}
                  </Text>
                </View>
              </View>

              <View style={{ padding: 18 }}>
                {!!modalText && (
                  <Text style={styles.paymentMessage}>{modalText}</Text>
                )}
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#334155",
                    marginBottom: 10,
                  }}
                >
                  Transaction Details
                </Text>

                <View style={styles.detailsBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Order ID</Text>
                    <View
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <Text style={styles.detailValue}>
                        {data?.orderId || "Not available"}
                      </Text>
                      {data?.orderId && (
                        <TouchableOpacity
                          onPress={() => shareValue(data.orderId)}
                          style={{ marginLeft: 8 }}
                        >
                          <Icon name="share-alt" size={12} color="#64748b" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Payment Status</Text>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor:
                            String(data?.status || "").toLowerCase() ===
                            "failure"
                              ? "#fee2e2"
                              : "#fef3c7",
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color:
                            String(data?.status || "").toLowerCase() ===
                            "failure"
                              ? "#dc2626"
                              : "#b45309",
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {String(data?.status || "").toLowerCase() === "failure"
                          ? "Failed"
                          : "Pending"}
                      </Text>
                    </View>
                  </View>

                  {data?.message && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Message</Text>
                      <Text style={[styles.detailValue, { maxWidth: "60%" }]}>
                        {data.message}
                      </Text>
                    </View>
                  )}

                  {data?.transactionId &&
                    data.transactionId !== "null" &&
                    data.transactionId !== "undefined" && (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Transaction ID</Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                          }}
                        >
                          <Text style={styles.detailValue}>
                            {data.transactionId}
                          </Text>
                          <TouchableOpacity
                            onPress={() => shareValue(data.transactionId)}
                            style={{ marginLeft: 8 }}
                          >
                            <Icon name="share-alt" size={12} color="#64748b" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                </View>

                <View style={styles.paymentNote}>
                  <Icon name="shield" size={14} color="#64748b" />
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#64748b",
                      marginLeft: 8,
                      flex: 1,
                    }}
                  >
                    If any amount has been debited from your account, please
                    wait for bank confirmation. Avoid making another payment
                    until the transaction status is verified.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.paymentCloseBtn}
                  onPress={() => setModalStatus(false)}
                >
                  <Icon name="check" size={13} color="#fff" />
                  <Text
                    style={{ color: "#fff", fontWeight: "700", marginLeft: 6 }}
                  >
                    {" "}
                    Close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </FormikProvider>
  );
};

export default SunkaramettaPublicTicketing;

/* ============================================================
   Styles
   ============================================================ */
const styles = StyleSheet.create({
  screen: { flex: 1 },
  bookingScroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },

  /* HERO */
  heroWrap: {
    height: 150,
    backgroundColor: "#b8d6f0",
    borderRadius: 26,
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroFade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.22)",
  },

  /* TABS */
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    // paddingBottom: 6,
    backgroundColor: "#fff",
  },
  tabItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
    paddingBottom: 10,
    position: "relative",
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
    marginLeft: 6,
  },
  tabLabelActive: { color: "#d32f2f", fontWeight: "800" },
  tabUnderline: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "#d32f2f",
  },

  tabContent: { padding: 18 },
  aboutHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: 10,
    marginBottom: 6,
  },
  aboutText: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 20,
    marginBottom: 8,
  },
  aboutLink: { fontSize: 13, color: "#1f8a4c", fontWeight: "700" },

  /* FEEDBACK */
  feedbackHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  feedbackHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fb641b",
    flex: 1,
  },
  feedbackCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 8,
    marginTop: 8,
  },
  ratingRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 6,
  },
  ratingOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#fca5a5",
    backgroundColor: "#fff5f5",
    marginRight: 8,
    marginBottom: 8,
  },
  ratingOptionSelected: {
    backgroundColor: "#d32f2f",
    borderColor: "#d32f2f",
  },
  ratingOptionText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#b91c1c",
    marginLeft: 6,
  },
  feedbackInput: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#1e293b",
    backgroundColor: "#f9fbfe",
    minHeight: 120,
  },
  feedbackCharCount: {
    fontSize: 11,
    color: "#94a3b8",
    textAlign: "right",
    marginTop: 4,
  },
  feedbackSubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1f8a4c",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  feedbackSubmitText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
  },
  feedbackHelpRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 14,
  },
  feedbackHelpBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  feedbackHelpText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0d7a63",
  },
  feedbackSuccessCard: {
    alignItems: "center",
    backgroundColor: "#f0fdf4",
    borderRadius: 16,
    padding: 28,
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  feedbackSuccessTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#166534",
    marginTop: 12,
    textAlign: "center",
  },
  feedbackSuccessSub: {
    fontSize: 13,
    color: "#16a34a",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  feedbackAgainBtn: {
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#1f8a4c",
  },
  feedbackAgainText: {
    color: "#1f8a4c",
    fontWeight: "700",
    fontSize: 13,
  },

  /* STEP WRAP */
  stepWrap: { paddingHorizontal: 16, paddingTop: 13 },

  /* DATE & SLOT ROW */
  dateSlotRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  dateColumn: {
    flex: 1,
    marginRight: 10,
  },
  slotColumn: {
    flex: 1,
    marginLeft: 10,
  },

  /* DATE */
  dateLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 10,
  },
  dateAsterisk: { color: "#d32f2f", fontWeight: "900" },
  dateInputCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 12,
    paddingVertical: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  dateInputText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },

  /* CALENDAR */
  calendarBox: {
    borderWidth: 1,
    borderColor: "#cfe0dc",
    borderRadius: 12,
    padding: 10,
    backgroundColor: "#f9fbfe",
    marginBottom: 16,
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  calendarTitle: { fontWeight: "700", color: "#004d40", fontSize: 13 },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "700",
    color: "#64748b",
    paddingVertical: 4,
  },
  calendarCell: {
    width: `${100 / 7}%`,
    alignItems: "center",
    paddingVertical: 3,
  },
  calendarDay: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  calendarDaySelected: { backgroundColor: "#1f8a4c", borderColor: "#1f8a4c" },
  calendarDayDisabled: { backgroundColor: "#f1f5f9", borderColor: "#e2e8f0" },
  calendarDayText: { fontSize: 12, color: "#1e293b" },
  calendarNote: {
    fontSize: 13,
    color: "red",
    marginTop: 6,
    textAlign: "center",
  },

  /* SLOT */
  slotHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 10,
  },
  slotDropdownContainer: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  slotDropdown: {
    height: 50,
    width: "100%",
    color: "#1e293b",
  },
  slotLoading: { padding: 16, alignItems: "center" },
  slotEmpty: { padding: 16, alignItems: "center" },
  slotEmptyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginTop: 8,
  },
  slotEmptySub: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
    textAlign: "center",
  },

  /* COUNTER CARDS */
  counterCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 14,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  counterLeft: { flex: 1 },
  counterTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#111827",
  },
  counterSubtitle: {
    fontSize: 13,
    color: "#374151",
    marginTop: 2,
  },
  counterControls: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
  },
  pinkBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#ffe4e6",
    alignItems: "center",
    justifyContent: "center",
  },
  pinkBtnText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#d32f2f",
    lineHeight: 22,
  },
  counterValue: {
    minWidth: 38,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  counterTotal: {
    minWidth: 62,
    textAlign: "right",
    fontSize: 19,
    fontWeight: "700",
    color: "#111827",
  },

  /* TOTAL + PAY NOW */
  totalPayCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffe4e6",
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginTop: 6,
    marginBottom: 14,
  },
  totalLeft: { flex: 1 },
  totalLabel: {
    fontSize: 15,
    fontWeight: "800",
    color: "#374151",
  },
  totalValue: {
    fontSize: 24,
    fontWeight: "900",
    color: "#111827",
    marginTop: 4,
  },
  payNowBtn: {
    backgroundColor: "#e51c23",
    paddingHorizontal: 34,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  payNowText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "800",
  },

  /* NO REFUND */
  noRefundBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 8,
    padding: 8,
    marginTop: 2,
    marginBottom: 10,
  },
  noRefundText: {
    fontSize: 10.5,
    color: "#b45309",
    flex: 1,
    marginLeft: 6,
  },

  /* STEP 2 */
  step2Card: {
    borderWidth: 1,
    borderColor: "#cfe0dc",
    borderRadius: 12,
    padding: 14,
    backgroundColor: "#f9fbfe",
    marginBottom: 14,
  },
  step2Title: {
    fontSize: 15,
    fontWeight: "800",
    color: "#004d40",
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  infoLabel: { fontSize: 12, color: "#64748b" },
  infoValue: { fontSize: 12, fontWeight: "700", color: "#1e293b" },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#46536c",
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#cfe0dc",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#1e293b",
    backgroundColor: "#fff",
  },
  inputError: { borderColor: "#dc3545" },
  errorText: { color: "#d9534f", fontSize: 11, marginTop: 4 },
  actionBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: "#e6f4f1",
  },
  backBtnText: { color: "#004d40", fontWeight: "700", fontSize: 13 },
  payBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#e51c23",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  payBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  /* TICKET SUCCESS */
  successBadge: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#f0fdf4",
    borderRadius: 10,
    marginBottom: 12,
  },
  successTitle: { fontSize: 16, fontWeight: "700", color: "#166534" },
  successSub: { fontSize: 12, color: "#16a34a" },
  ticketCard: {
    borderWidth: 1,
    borderColor: "#cfe0dc",
    borderRadius: 12,
    padding: 14,
    backgroundColor: "#fff",
  },
  qrWrap: { alignItems: "center" },
  qrImage: { width: 150, height: 150 },
  ticketRowLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#eef2f6",
  },
  ticketLabel: { fontSize: 12, color: "#64748b" },
  ticketValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    maxWidth: "60%",
    textAlign: "right",
  },
  ticketWarn: {
    fontSize: 11,
    color: "red",
    fontWeight: "700",
    marginTop: 10,
  },

  alertBoxRed: {
    flexDirection: "row",
    backgroundColor: "#fff5f5",
    borderWidth: 1,
    borderColor: "#dc3545",
    borderLeftWidth: 5,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  alertTitleRed: {
    fontSize: 12,
    fontWeight: "700",
    color: "#b02a37",
    marginBottom: 4,
  },
  alertTextRed: { fontSize: 11, color: "#842029", lineHeight: 16 },
  alertBoxGreen: {
    flexDirection: "row",
    backgroundColor: "#f1f8f6",
    borderWidth: 1,
    borderColor: "#004d40",
    borderLeftWidth: 5,
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
  },
  alertTitleGreen: {
    fontSize: 12,
    fontWeight: "700",
    color: "#004d40",
    marginBottom: 4,
  },
  alertTextGreen: { fontSize: 11, color: "#333", lineHeight: 16 },

  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0d7a63",
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 16,
  },
  downloadBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  homeButton: { alignItems: "center", paddingVertical: 12, marginTop: 8 },
  homeButtonText: { color: "#004d40", fontWeight: "700", fontSize: 14 },
  paymentMessage: {
    color: "#5b3a13",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.64)",
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
  },
  termsModal: {
    width: "100%",
    maxHeight: "90%",
    backgroundColor: "#fff",
    borderRadius: 14,
    overflow: "hidden",
  },
  termsModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  termsModalTitle: { fontSize: 16, fontWeight: "700", color: "#004d40" },
  termsIntro: {
    fontSize: 12,
    color: "#46536c",
    marginBottom: 12,
    lineHeight: 18,
  },
  termItem: { flexDirection: "row", marginBottom: 12 },
  termItemImportant: {
    backgroundColor: "#fffbeb",
    padding: 8,
    borderRadius: 6,
  },
  termNumber: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#004d40",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    marginTop: 2,
  },
  termTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0f3d36",
    marginBottom: 2,
  },
  termText: { fontSize: 11.5, color: "#475569", lineHeight: 17 },
  termsClosing: {
    padding: 10,
    backgroundColor: "#f1f8f6",
    borderRadius: 8,
    marginTop: 6,
  },
  termsFooter: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  termsAgreeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#004d40",
    paddingVertical: 12,
    borderRadius: 10,
  },
  termsAgreeText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  otpModal: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 20,
  },
  otpClose: { position: "absolute", top: 10, right: 14, zIndex: 2 },
  otpTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#004d40",
    textAlign: "center",
    marginBottom: 6,
  },
  otpSub: {
    fontSize: 12,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 16,
  },
  otpRow: { flexDirection: "row", justifyContent: "center" },
  otpBox: {
    width: 44,
    height: 50,
    borderWidth: 1.5,
    borderColor: "#cfe0dc",
    borderRadius: 8,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    marginHorizontal: 4,
    color: "#1e293b",
  },
  otpError: {
    color: "#dc3545",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
  },
  otpVerifyBtn: {
    backgroundColor: "#004d40",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 16,
  },
  otpVerifyText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  paymentModal: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
  },
  paymentClose: { position: "absolute", top: 12, right: 12, zIndex: 2 },
  paymentHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    paddingRight: 44,
  },
  paymentHeaderFailed: { backgroundColor: "#fff1f2" },
  paymentHeaderPending: { backgroundColor: "#fffbeb" },
  paymentIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  detailsBox: {
    borderWidth: 1,
    borderColor: "#e9edf3",
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8fafc",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: "#e9edf3",
    paddingVertical: 10,
  },
  detailLabel: { fontSize: 12, color: "#64748b", flexShrink: 0 },
  detailValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    maxWidth: "65%",
    textAlign: "right",
  },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  paymentNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  paymentCloseBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#dc2626",
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 16,
  },
});
