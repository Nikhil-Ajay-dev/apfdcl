import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Linking,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";

import { FontAwesome as Icon } from "@expo/vector-icons";

const Contacts = () => {
  const navigation = useNavigation();

  const phoneNumbers = ["93905 38593", "85006 36324"];

  const callNumber = (number) => {
    Linking.openURL(`tel:${number.replace(/\s/g, "")}`);
  };

  const openMaps = () => {
    Linking.openURL(
      "https://www.google.com/maps/search/?api=1&query=18.271918,82.970919"
    );
  };

  const handleBackToHome = () => {
    if (navigation?.navigate) {
      navigation.navigate("Home");
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#c21e1e" />

      {/* ================= TOP NAV BAR (Home / Back) ================= */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.topBarBtn}
          onPress={handleBackToHome}
          activeOpacity={0.8}
        >
          <Icon name="arrow-left" size={16} color="#000" />
          <Text style={styles.topBarBtnText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.topBarTitle}>Contact</Text>

        <TouchableOpacity
          style={styles.topBarBtn}
          onPress={handleBackToHome}
          activeOpacity={0.8}
        >
          <Icon name="home" size={16} color="#000" />
          <Text style={styles.topBarBtnText}>Home</Text>
        </TouchableOpacity>
      </View>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerCircle}>
          <Icon name="address-book" size={19} color="#c21e1e" />
        </View>

        <Text style={styles.headerTitle}>Contact Information</Text>

        <View style={styles.headerCircle}>
          <Icon name="phone" size={19} color="#c21e1e" />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* CONTACT SECTION */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionIconWrap}>
            <Icon name="phone" size={15} color="#c21e1e" />
          </View>
          <Text style={styles.sectionTitle}>Contact Details</Text>
        </View>

        <View style={styles.card}>
          {phoneNumbers.map((number, index) => (
            <React.Fragment key={number}>
              <TouchableOpacity
                style={styles.contactRow}
                activeOpacity={0.7}
                onPress={() => callNumber(number)}
              >
                <View
                  style={[
                    styles.contactIcon,
                    { backgroundColor: index === 0 ? "#219653" : "#3498db" },
                  ]}
                >
                  <Icon name="phone" size={19} color="#fff" />
                </View>

                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>
                    Contact Number {index + 1}
                  </Text>
                  <Text style={styles.contactText}>{number}</Text>
                </View>

                <Icon name="phone-square" size={21} color="#219653" />
              </TouchableOpacity>

              {index !== phoneNumbers.length - 1 && (
                <View style={styles.divider} />
              )}
            </React.Fragment>
          ))}

          <TouchableOpacity
            style={styles.mapButton}
            activeOpacity={0.85}
            onPress={openMaps}
          >
            <Icon name="map" size={18} color="#fff" />
            <Text style={styles.mapButtonText}>View Location on Map</Text>
            <Icon name="angle-right" size={21} color="#fff" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default Contacts;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  /* TOP BAR */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    paddingVertical: 10,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight + 10 : 50,
    zIndex: 10,
  },
  topBarBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  topBarBtnText: {
    color: "#000",
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 6,
  },
  topBarTitle: {
    color: "#000",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  header: {
    backgroundColor: "#c21e1e",
    paddingTop: Platform.OS === "android" ? 38 : 48,
    paddingBottom: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "700",
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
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

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    paddingBottom: 40,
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

  contactInfo: {
    flex: 1,
  },

  contactLabel: {
    fontSize: 12,
    color: "#9ca3af",
    fontWeight: "500",
    marginBottom: 4,
  },

  contactText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "700",
  },

  divider: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginLeft: 58,
  },

  mapButton: {
    backgroundColor: "#c21e1e",
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 16,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  mapButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
    marginLeft: 12,
  },
});