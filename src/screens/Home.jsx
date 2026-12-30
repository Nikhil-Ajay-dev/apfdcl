import React, { useState, useRef, useEffect } from "react";
import {
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import apfdcllogo from "../../assets/apfdcllogo.png";
import sunkaraimage from "../../assets/image.png";
import maredu from "../../assets/maredumilli.png";
import drone from "../../assets/drone.jpeg";
import drone2 from "../../assets/drone2.jpg";
import drone3 from "../../assets/drone3.jpg";
import drone4 from "../../assets/drone4.jpg";
import drone5 from "../../assets/drone5.jpeg";


import QRScan from "./QRScan";

const { width } = Dimensions.get("window");
const SLIDE_WIDTH = width - 25;
const GALLERY_BASE = "https://apfdcl.ap.gov.in/uploads/dashboard/images/gallery/";

/* APFDCL parks (your real destinations) */
const PARK_DESTINATIONS = [
  {
    id: "sunkarametta",
    title: "Sunkarametta",
    subtitle: "Coffee Trail · Wooden Bridge",
    description: "Discover the coffee trail and forest scenery at Sunkarametta.",
    image: sunkaraimage,
    bookingInfo: [
      "Choose a visit date and an available entry slot.",
      "Adult and child ticket rates and slot availability are checked for the selected date.",
      "The Coffee Trail is closed every Tuesday.",
      "Tickets cannot be cancelled, rescheduled or refunded.",
    ],
  },
  {
    id: "maredumilli",
    title: "Maredumilli",
    subtitle: "Eco Tourism · Forest Experience",
    description: "Explore APFDCL's Maredumilli forest destination.",
    image: maredu,
    bookingInfo: [
      "Check the current visit availability before planning your trip.",
      "Applicable ticket categories and rates should be confirmed for your visit date.",
    ],
  },
];

/* Carousel slides — using your gallery images */
const CAROUSEL_SLIDES = [
  {
    id: "slide1",
    image: sunkaraimage,
    title: "APFDCL PARKS",
  },
  {
    id: "slide2",
    image: maredu,
    title: "ECO TOURISM",
  },
  {
    id: "slide3",
    image: drone,
    title: "ECO TOURISM",
  },
  {
    id: "slide4",
    image: drone2,
    title: "ECO TOURISM",
  },
  {
    id: "slide5",
    image: drone3,
    title: "ECO TOURISM",
  },
  {
    id: "slide6",
    image: drone4,
    title: "ECO TOURISM",
  },
  {
    id: "slide7",
    image: drone5,
    title: "ECO TOURISM",
  },
];
const BOOKING_TABS = [
  { id: "parks", label: "Parks & Destinations" },
  { id: "Cottagess", label: "Cottages" },
];

const AUTO_SLIDE_INTERVAL = 2000;
const RESUME_DELAY = 2000;

export default function Home({ navigation }) {
  const { officerName, username } = useSelector((state) => state.LoginReducer || {});
  const state = useSelector((state) => state.LoginReducer || {});
  const [activeTab, setActiveTab] = useState("parks");
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const flatListRef = useRef(null);
  const activeSlideRef = useRef(0);
  const autoSlideTimerRef = useRef(null);
  const resumeTimerRef = useRef(null);
  const isUserInteractingRef = useRef(false);

  const displayName = String(officerName || username || "Visitor").trim().split(/\s+/)[0];

  const handleDestinationPress = (destination) => {
    if (destination.id === "sunkarametta") {
      navigation.navigate("SunkaramettaBooking");
      return;
    }
    setSelectedDestination(destination);
  };

  /* ---------- NAVIGATE TO QR SCANNER ---------- */
  const handleOpenQRScanner = () => {
    // Close the modal first, then navigate
    setSelectedDestination(null);
    navigation.navigate("QRScan");
  };

  const visibleDestinations = activeTab === "parks" ? PARK_DESTINATIONS : [];

  /* ---------- CAROUSEL AUTO-SLIDE ---------- */

  const startAutoSlide = () => {
    stopAutoSlide();
    autoSlideTimerRef.current = setInterval(() => {
      if (isUserInteractingRef.current) return;
      const next = (activeSlideRef.current + 1) % CAROUSEL_SLIDES.length;
      activeSlideRef.current = next;
      setActiveSlide(next);
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
    }, AUTO_SLIDE_INTERVAL);
  };

  const stopAutoSlide = () => {
    if (autoSlideTimerRef.current) {
      clearInterval(autoSlideTimerRef.current);
      autoSlideTimerRef.current = null;
    }
  };

  const pauseAndScheduleResume = () => {
    isUserInteractingRef.current = true;
    stopAutoSlide();
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isUserInteractingRef.current = false;
      startAutoSlide();
    }, RESUME_DELAY);
  };

  useEffect(() => {
    startAutoSlide();
    return () => {
      stopAutoSlide();
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const onCarouselScroll = (event) => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / SLIDE_WIDTH
    );
    if (slideIndex !== activeSlideRef.current) {
      activeSlideRef.current = slideIndex;
      setActiveSlide(slideIndex);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* CAROUSEL */}
        <View style={styles.carouselWrap}>
          <FlatList
            ref={flatListRef}
            data={CAROUSEL_SLIDES}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onCarouselScroll}
            scrollEventThrottle={16}
            keyExtractor={(item) => item.id}
            getItemLayout={(_, index) => ({
              length: SLIDE_WIDTH,
              offset: SLIDE_WIDTH * index,
              index,
            })}
            onScrollBeginDrag={pauseAndScheduleResume}
            onMomentumScrollEnd={pauseAndScheduleResume}
            renderItem={({ item }) => (
              <View style={[styles.carouselSlide, { width: SLIDE_WIDTH }]}>
                <Image
                  source={item.image}
                  style={styles.carouselImage}
                  resizeMode="cover"
                />
              </View>
            )}
          />
          <View style={styles.dotsRow}>
            {CAROUSEL_SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === activeSlide ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* BOOK A TICKET SECTION */}
        {state.userId === '0081'?(
          <QRScan/>
        ):(
          <View>

  <View style={styles.sectionHeader}>
          <View style={[styles.sectionIconBox, { backgroundColor: "#ef873d" }]}>
            <Ionicons name="receipt-outline" size={15} color="#fff" />
          </View>
          <Text style={styles.sectionTitle}>
            Book a Ticket 
          </Text>

        </View>

        {/* PILL TABS */}
        <View style={styles.pillRow}>
          {BOOKING_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.pillBtn,
                  active ? styles.pillActive : styles.pillInactive,
                ]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.pillText,
                    active ? styles.pillTextActive : styles.pillTextInactive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* PARK CARDS GRID */}
        {visibleDestinations.length > 0 ? (
          <View style={styles.parkGrid}>
            {visibleDestinations.map((destination) => (
              <TouchableOpacity
                key={destination.id}
                style={styles.parkCard}
                activeOpacity={0.9}
                onPress={() => handleDestinationPress(destination)}
              >
                <View style={styles.parkImageWrap}>
                  <Image
                    source={destination.image}
                    style={styles.parkImage}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.parkName} numberOfLines={2}>
                  {destination.title}
                </Text>
                <Text style={styles.parkSub} numberOfLines={1}>
                  {destination.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="business-outline" size={42} color="#c5ccd1" />
            <Text style={styles.emptyTitle}>No Cottages available yet</Text>
            <Text style={styles.emptySubtitle}>
              Cottages destinations will be listed here soon.
            </Text>
          </View>
        )}
          </View>
        )
        }
      

        <Text style={styles.footerText}>
          Andhra Pradesh Forest Development Corporation Limited
        </Text>
      </ScrollView>

      {/* MODAL FOR INFO (Maredumilli) */}
      <Modal
        visible={Boolean(selectedDestination)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDestination(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setSelectedDestination(null)}
            >
              <Ionicons name="close" size={22} color="#475569" />
            </TouchableOpacity>
            <View style={styles.modalTicketIcon}>
              <Ionicons name="ticket" size={23} color="#fff" />
            </View>
            <Text style={styles.modalTitle}>{selectedDestination?.title}</Text>
            <Text style={styles.modalSubtitle}>Booking information</Text>
            {selectedDestination?.bookingInfo.map((line, index) => (
              <View
                key={`${selectedDestination.id}-${index}`}
                style={styles.modalInfoRow}
              >
                <Ionicons name="checkmark-circle" size={18} color="#16823a" />
                <Text style={styles.modalInfoText}>{line}</Text>
              </View>
            ))}
            <Text style={styles.modalFootnote}>
              Ticket purchase is not available from this screen yet.
            </Text>

            {/* QR SCAN BUTTON INSIDE MODAL */}
            <TouchableOpacity
              style={styles.modalScanBtn}
              onPress={handleOpenQRScanner}
              activeOpacity={0.85}
            >
              <Ionicons name="qr-code-outline" size={20} color="#fff" />
              <Text style={styles.modalScanBtnText}>Scan QR Code</Text>
            </TouchableOpacity>
          </View>
          <Text></Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 28 },

  /* GREETING HEADER */
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  greetingLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
  },
  greetingTextBlock: {
    flex: 1,
    marginLeft: 10,
  },
  greetingHi: {
    fontSize: 15,
    fontWeight: "700",
    color: "#263238",
  },
  greetingWelcome: {
    fontSize: 17,
    fontWeight: "900",
    color: "#b71c1c",
    marginTop: 1,
  },
  greetingSub: {
    fontSize: 11,
    color: "#546e7a",
    marginTop: 1,
  },
  greetingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    flexDirection: "row",
  },
  langIconText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#b71c1c",
  },
  langIconSub: {
    fontSize: 12,
    fontWeight: "700",
    color: "#b71c1c",
    marginLeft: 1,
  },

  /* CAROUSEL */
  carouselWrap: {
    marginTop: 0,
    marginBottom: 10,
  },
  carouselSlide: {
    borderRadius: 20,
    overflow: "hidden",
    height: 180,
    width: "100%",
  },
  carouselImage: {
    width: "100%",
    height: "100%",
    objectFit:"fill"
  },  
  carouselOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingLeft: 18,
    backgroundColor: "rgba(0,0,0,0.12)",
  },
  carouselTitle: {
    color: "#1565c0",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 1,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: "#ef873d",
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotInactive: {
    backgroundColor: "#cfd8dc",
  },

  /* SECTION HEADER */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 0,
    marginBottom: 12,
  },
  sectionIconBox: {
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: "#ef873d",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: "900",
    color: "#263238",
  },
  infoBtn: {
    marginLeft: 6,
  },

  /* QUICK SCAN BUTTON (header) */
  quickScanBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#b71c1c",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 5,
  },
  quickScanBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },

  /* UNIFIED PASS CARDS */
  unifiedList: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  unifiedCardNew: {
    width: 150,
    height: 128,
    borderRadius: 16,
    marginRight: 12,
    overflow: "hidden",
    backgroundColor: "#e8f5e9",
    borderWidth: 1,
    borderColor: "#d7e8db",
  },
  unifiedCardImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  unifiedCardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.86)",
    padding: 10,
    justifyContent: "flex-start",
  },
  unifiedCardTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#0b6b2c",
    lineHeight: 15,
  },
  unifiedCardSubtitle: {
    fontSize: 9.5,
    color: "#37474f",
    fontWeight: "600",
    marginTop: 2,
  },
  unifiedArrow: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  /* PILL TABS */
  pillRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  pillBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  pillActive: {
    backgroundColor: "#b71c1c",
    borderColor: "#b71c1c",
  },
  pillInactive: {
    backgroundColor: "#ffffff",
    borderColor: "#ef9a9a",
  },
  pillText: {
    fontSize: 13.5,
    fontWeight: "800",
  },
  pillTextActive: {
    color: "#ffffff",
  },
  pillTextInactive: {
    color: "#b71c1c",
  },

  /* PARK GRID */
  parkGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
  },
  parkCard: {
    width: "30%",
    marginBottom: 14,
    alignItems: "center",
  },
  parkImageWrap: {
    width: "150%",
    aspectRatio: 1.1,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#dce9dd",
  },
  parkImage: {
    width: "100%",
    height: "100%",
  },
  parkName: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#263238",
    textAlign: "center",
    marginTop: 6,
  },
  parkSub: {
    fontSize: 9.5,
    color: "#78909c",
    textAlign: "center",
    marginTop: 2,
  },

  /* EMPTY */
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    color: "#475569",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
  },
  emptySubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },

  /* NOTE */
  bookingNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#eaf5ec",
  },
  bookingNoteText: {
    flex: 1,
    color: "#365c3d",
    fontSize: 11,
    lineHeight: 17,
  },
  footerText: {
    textAlign: "center",
    color: "#87919a",
    fontSize: 10,
    marginTop: 19,
    marginHorizontal: 20,
  },

  /* MODAL */
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11, 25, 15, 0.52)",
    justifyContent: "center",
    padding: 22,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    paddingHorizontal: 21,
    paddingTop: 24,
    paddingBottom: 20,
  },
  modalClose: {
    position: "absolute",
    zIndex: 1,
    right: 13,
    top: 13,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f2f5f3",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTicketIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#ef873d",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  modalTitle: { color: "#18221a", fontSize: 23, fontWeight: "800" },
  modalSubtitle: {
    color: "#69756c",
    fontSize: 13,
    marginTop: 3,
    marginBottom: 15,
  },
  modalInfoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginBottom: 11,
  },
  modalInfoText: {
    flex: 1,
    color: "#344239",
    fontSize: 13,
    lineHeight: 19,
  },
  modalFootnote: {
    color: "#8a5b35",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eef0ed",
  },

  /* MODAL SCAN BUTTON */
  modalScanBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#b71c1c",
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  modalScanBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
});