import React, { useState, useRef } from "react";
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

const { width } = Dimensions.get("window");
const GALLERY_BASE = "https://apfdcl.ap.gov.in/uploads/dashboard/images/gallery/";

/* APFDCL parks (your real destinations) */
const PARK_DESTINATIONS = [
  {
    id: "maredumilli",
    title: "Maredumilli",
    subtitle: "Eco Tourism · Forest Experience",
    description: "Explore APFDCL’s Maredumilli forest destination.",
    image: `${GALLERY_BASE}5.jpg`,
    bookingInfo: [
      "Check the current visit availability before planning your trip.",
      "Applicable ticket categories and rates should be confirmed for your visit date.",
    ],
  },
  {
    id: "sunkarametta",
    title: "Sunkarametta",
    subtitle: "Coffee Trail · Wooden Bridge",
    description: "Discover the coffee trail and forest scenery at Sunkarametta.",
    image: `${GALLERY_BASE}Eucalyptus.jpeg`,
    bookingInfo: [
      "Choose a visit date and an available entry slot.",
      "Adult and child ticket rates and slot availability are checked for the selected date.",
      "The Coffee Trail is closed every Tuesday.",
      "Tickets cannot be cancelled, rescheduled or refunded.",
    ],
  },
];

/* Carousel slides — using your gallery images */
const CAROUSEL_SLIDES = [
  {
    id: "slide1",
    image: `${GALLERY_BASE}5.jpg`,
    title: "APFDCL PARKS",
  },
  {
    id: "slide2",
    image: `${GALLERY_BASE}Eucalyptus.jpeg`,
    title: "ECO TOURISM",
  },
];

/* Unified Pass showcase cards — 3 horizontal cards like the mockup */
const UNIFIED_PASS_OPTIONS = [
  {
    id: "all-parks",
    title: "Unified Pass for All APFDCL Facilities",
    subtitle: "(Parks & Destinations)",
    image: `${GALLERY_BASE}5.jpg`,
    accent: "#0b6b2c",
  },
  {
    id: "parks-kailasagiri",
    title: "Unified Pass for Parks & Kailasagiri",
    subtitle: "",
    image: `${GALLERY_BASE}Eucalyptus.jpeg`,
    accent: "#1565c0",
  },
  {
    id: "all-museums",
    title: "Unified Pass for All Museums",
    subtitle: "",
    image: `${GALLERY_BASE}5.jpg`,
    accent: "#c62828",
  },
];

const BOOKING_TABS = [
  { id: "parks", label: "Parks & Destinations" },
  { id: "museums", label: "Museums" },
];

export default function Home({ navigation }) {
  const { officerName, username } = useSelector((state) => state.LoginReducer || {});
  const [activeTab, setActiveTab] = useState("parks");
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const displayName = String(officerName || username || "Visitor").trim().split(/\s+/)[0];

  const handleDestinationPress = (destination) => {
    if (destination.id === "sunkarametta") {
      navigation.navigate("SunkaramettaBooking");
      return;
    }
    setSelectedDestination(destination);
  };

  const visibleDestinations = activeTab === "parks" ? PARK_DESTINATIONS : [];

  const onCarouselScroll = (event) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / (width - 36));
    setActiveSlide(slideIndex);
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* GREETING HEADER */}
       

        {/* CAROUSEL */}
        <View style={styles.carouselWrap}>
          <FlatList
            data={CAROUSEL_SLIDES}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onCarouselScroll}
            scrollEventThrottle={16}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.carouselSlide}>
                <Image source={{ uri: item.image }} style={styles.carouselImage} resizeMode="cover" />
                <View style={styles.carouselOverlay}>
                  <Text style={styles.carouselTitle}>{item.title}</Text>
                </View>
              </View>
            )}
          />
          <View style={styles.dotsRow}>
            {CAROUSEL_SLIDES.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === activeSlide ? styles.dotActive : styles.dotInactive]}
              />
            ))}
          </View>
        </View>

        {/* UNIFIED PASS SECTION */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIconBox}>
            <Ionicons name="ticket" size={20} color="#fff" />
          </View>
          <Text style={styles.sectionTitle}>Gallery</Text>
          <TouchableOpacity style={styles.infoBtn}>
            <Ionicons name="information-circle-outline" size={22} color="#ef873d" />
          </TouchableOpacity>
        </View>

        <FlatList
          data={UNIFIED_PASS_OPTIONS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.unifiedList}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.unifiedCardNew} activeOpacity={0.9}>
              <Image source={{ uri: item.image }} style={styles.unifiedCardImage} resizeMode="cover" />
              <View style={styles.unifiedCardOverlay}>
                <Text style={styles.unifiedCardTitle} numberOfLines={3}>
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={styles.unifiedCardSubtitle} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
        />

        {/* BOOK A TICKET SECTION */}
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIconBox, { backgroundColor: "#ef873d" }]}>
            <Ionicons name="ticket-outline" size={20} color="#fff" />
          </View>
          <Text style={styles.sectionTitle}>Book a Ticket for Individual Facility</Text>
        </View>

        {/* PILL TABS */}
        <View style={styles.pillRow}>
          {BOOKING_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.pillBtn, active ? styles.pillActive : styles.pillInactive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.85}
              >
                <Text style={[styles.pillText, active ? styles.pillTextActive : styles.pillTextInactive]}>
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
                    source={{ uri: destination.image }}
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
            <Text style={styles.emptyTitle}>No museums available yet</Text>
            <Text style={styles.emptySubtitle}>
              Museum destinations will be listed here soon.
            </Text>
          </View>
        )}

        {/* FOOTER NOTE */}
        <View style={styles.bookingNote}>
          <Ionicons name="calendar-outline" size={18} color="#087a24" />
          <Text style={styles.bookingNoteText}>
            Sunkarametta’s visit dates, entry slots and adult/child rates are date dependent.
            Check the applicable details before visiting.
          </Text>
        </View>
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
              <View key={`${selectedDestination.id}-${index}`} style={styles.modalInfoRow}>
                <Ionicons name="checkmark-circle" size={18} color="#16823a" />
                <Text style={styles.modalInfoText}>{line}</Text>
              </View>
            ))}
            <Text style={styles.modalFootnote}>
              Ticket purchase is not available from this screen yet.
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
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
    marginTop: 4,
    marginBottom: 10,
  },
  carouselSlide: {
    width: width - 36,
    marginHorizontal: 18,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#dce9dd",
  },
  carouselImage: {
    width: "100%",
    height: 170,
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
    marginTop: 16,
    marginBottom: 12,
  },
  sectionIconBox: {
    width: 34,
    height: 34,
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
    paddingHorizontal: 16,
  },
  parkCard: {
    width: "31.5%",
    marginBottom: 14,
    alignItems: "center",
  },
  parkImageWrap: {
    width: "100%",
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
});