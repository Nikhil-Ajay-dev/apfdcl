
import React, { useState, useEffect } from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import { useDispatch } from "react-redux";

import {
  commonAPICall,
  REPRINT,
  TicketBookingDetails,
  TicketBookingEntryDetails,
} from "../utils/utils";

import { numberToWordsWithPrecision } from "../utils/CommonFunctions";
import BluetoothPrinter from "./BluetoothPrinter";
import { globalStyes } from "../screens/GlobalStyles";

const STORAGE_KEY = "LAST_CONNECTED_PRINTER";

const TicketBooking = () => {
  const [data, setData] = useState([]);
  const [spots, setSpots] = useState([]);

  const [mode, setMode] = useState("offline");
  const [orderId, setOrderId] = useState("");

  const [loading, setLoading] = useState(false);

  const [showBluetoothModal, setShowBluetoothModal] = useState(false);
  const [showPrinterModal, setShowPrinterModal] = useState(false);

  const [printData, setPrintData] = useState(null);
  const [errors, setErrors] = useState({});

  const [bluetoothname, setBluetoothname] = useState("");
  const [printerAddress, setPrinterAddress] = useState("");

  const dispatch = useDispatch();

  // ------------------------------------------
  // Multilingual display values
  // ------------------------------------------
  const getDisplayText = (value) => {
    if (typeof value === "object" && value !== null) {
      return (
        value.combined ||
        value.english ||
        value.telugu ||
        ""
      );
    }

    return value || "";
  };

  // ------------------------------------------
  // Load saved printer when screen opens
  // ------------------------------------------
  useEffect(() => {
    loadSavedPrinter();
    fetchSpotBookingDetails();
  }, []);

  const loadSavedPrinter = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);

      if (saved) {
        const printer = JSON.parse(saved);

        setBluetoothname(printer.name || "");
        setPrinterAddress(printer.address || "");
      }
    } catch (error) {
      console.log("Saved printer error:", error);
    }
  };

  // ------------------------------------------
  // Fetch spot details
  // ------------------------------------------
  const fetchSpotBookingDetails = async () => {
    setLoading(true);

    try {
      const response = await commonAPICall(
        TicketBookingDetails,
        {},
        "GET",
        dispatch
      );

      if (response.status === 200) {
        const fetchedSpots =
          response.data.spotBookingDetails.map((spot) => ({
            spotId: spot.spotId,
            spotName: getDisplayText(spot.spotName),
            paymentMode: "offline",

            categoryList: spot.categoryList.map((category) => ({
              categoryId: category.categoryId,
              categoryName: getDisplayText(category.categoryName),
              categoryAmount: parseFloat(category.categoryAmount),
              quantity: "",
              Total: 0,
            })),
          }));

        setData(response.data.spotBookingDetails);
        setSpots(fetchedSpots);
      } else {
        Alert.alert("Error", "Failed to fetch spot details.");
      }
    } catch (error) {
      console.error("Fetch spot error:", error);

      Alert.alert(
        "Error",
        "An error occurred while fetching spot details."
      );
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // Calculate totals
  // ------------------------------------------
  const calculateSpotTotal = (categoryList) => {
    return categoryList.reduce((total, category) => {
      const quantity = category.quantity
        ? parseInt(category.quantity, 10)
        : 0;

      return total + category.categoryAmount * quantity;
    }, 0);
  };

  // ------------------------------------------
  // Validate form
  // ------------------------------------------
  const validateForm = () => {
    let isValid = true;
    const newErrors = {};

    spots.forEach((spot, spotIndex) => {
      const hasNonZeroQuantity = spot.categoryList.some(
        (cat) =>
          cat.quantity &&
          parseInt(cat.quantity, 10) > 0
      );

      if (!hasNonZeroQuantity) {
        newErrors[`spots[${spotIndex}]`] =
          "At least one category should be filled";

        isValid = false;
      }

      spot.categoryList.forEach((category, catIndex) => {
        const quantity = category.quantity;

        if (
          quantity !== "" &&
          (!/^\d+$/.test(String(quantity)) ||
            parseInt(quantity, 10) < 0)
        ) {
          newErrors[
            `spots[${spotIndex}].categoryList[${catIndex}].quantity`
          ] = "Enter a valid non-negative quantity";

          isValid = false;
        }
      });
    });

    setErrors(newErrors);

    return isValid;
  };

  // ------------------------------------------
  // Quantity change
  // ------------------------------------------
  const handleQuantityChange = (
    spotIndex,
    categoryIndex,
    value
  ) => {
    if (value !== "" && !/^\d*$/.test(value)) {
      return;
    }

    setSpots((previous) =>
      previous.map((spot, index) => {
        if (index !== spotIndex) return spot;

        return {
          ...spot,
          categoryList: spot.categoryList.map(
            (category, catIndex) =>
              catIndex === categoryIndex
                ? { ...category, quantity: value }
                : category
          ),
        };
      })
    );
  };

  // ------------------------------------------
  // Reset quantities
  // ------------------------------------------
  const resetQuantities = () => {
    setSpots((previous) =>
      previous.map((spot) => ({
        ...spot,
        categoryList: spot.categoryList.map((cat) => ({
          ...cat,
          quantity: "",
          Total: 0,
        })),
      }))
    );

    setErrors({});
  };

  // ------------------------------------------
  // Booking success
  // ------------------------------------------
  const handleBookingSuccess = (response) => {
    // Keep the actual server response for printing
    setPrintData(response);

    if (bluetoothname && printerAddress) {
      // Printer already selected
      setShowPrinterModal(true);
      return;
    }

    Alert.alert(
      "Booking Successful",
      "Your ticket has been booked. Connect a Bluetooth printer to print your ticket.",
      [
        {
          text: "Connect Printer",
          onPress: () => {
            setShowBluetoothModal(true);
          },
        },
        {
          text: "Continue Without Printing",
          onPress: () => {
            setPrintData(null);
            resetQuantities();
            fetchSpotBookingDetails();
          },
        },
      ],
      { cancelable: false }
    );
  };

  // ------------------------------------------
  // Printer selected
  // ------------------------------------------
  const handlePrinterSelected = (printer) => {
    console.log("Selected printer:", printer);

    setBluetoothname(printer.name || "");
    setPrinterAddress(printer.address || "");

    // If booking response is pending, start printing
    if (printData) {
      setShowPrinterModal(true);
    }
  };

  // ------------------------------------------
  // Printing completed
  // ------------------------------------------
  const handlePrintComplete = () => {
    console.log("Ticket printing completed.");

    setShowPrinterModal(false);
    setShowBluetoothModal(false);

    setPrintData(null);

    Alert.alert(
      "Success",
      "Ticket has been sent to the Bluetooth printer."
    );

    resetQuantities();
    fetchSpotBookingDetails();
  };

  // ------------------------------------------
  // Printing error
  // ------------------------------------------
  const handlePrintError = (error) => {
    console.error("Ticket printing error:", error);

    Alert.alert(
      "Print Error",
      error?.message ||
        "Unable to print ticket. Please check the printer."
    );
  };

  // ------------------------------------------
  // Build booking payload
  // ------------------------------------------
  const buildBookingPayload = () => {
    return {
      spots: spots
        .map((spot) => ({
          spotId: spot.spotId,
          paymentMode: mode,

          totalPrice: calculateSpotTotal(
            spot.categoryList
          ),

          categoryList: spot.categoryList
            .filter(
              (category) =>
                category.quantity &&
                parseInt(category.quantity, 10) > 0
            )
            .map((category) => ({
              categoryId: category.categoryId,
              categoryAmount: category.categoryAmount,
              quantity: parseInt(category.quantity, 10),
              categoryName: getDisplayText(
                category.categoryName
              ),
            })),
        }))
        .filter((spot) => spot.categoryList.length > 0),
    };
  };

  // ------------------------------------------
  // Submit booking API ONCE
  // ------------------------------------------
  const handleSubmit = async () => {
    if (loading) return;

    if (!validateForm()) {
      Alert.alert(
        "Validation Error",
        "Please fill at least one category with quantity greater than zero."
      );

      return;
    }

    setLoading(true);

    try {
      const modifiedValues = buildBookingPayload();

      const response = await commonAPICall(
        TicketBookingEntryDetails,
        modifiedValues,
        "POST",
        dispatch
      );

      console.log("Booking response:", response?.data);

      if (response.status === 200) {
        // Do NOT call booking API again.
        handleBookingSuccess(response);
      } else {
        Alert.alert(
          "Error",
          "Ticket booking failed. Please try again."
        );
      }
    } catch (error) {
      console.error("Booking API error:", error);

      Alert.alert(
        "Error",
        "An error occurred while booking the ticket."
      );
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // Reprint ticket
  // ------------------------------------------
  const Reprint = async () => {
    if (!orderId.trim()) {
      Alert.alert("Error", "Order ID should not be empty.");
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      const response = await commonAPICall(
        REPRINT + `orderId=${orderId}`,
        {},
        "GET",
        dispatch
      );

      console.log("Reprint response:", response?.data);

      if (response.status === 200) {
        setPrintData(response);

        if (bluetoothname && printerAddress) {
          setShowPrinterModal(true);
        } else {
          Alert.alert(
            "No Printer Selected",
            "Please select a Bluetooth printer to reprint the ticket.",
            [
              {
                text: "Connect Printer",
                onPress: () => {
                  setShowBluetoothModal(true);
                },
              },
              {
                text: "Cancel",
                style: "cancel",
                onPress: () => setPrintData(null),
              },
            ]
          );
        }
      } else {
        Alert.alert("Error", "Order not found.");
      }
    } catch (error) {
      console.error("Reprint error:", error);

      Alert.alert(
        "Error",
        "Failed to retrieve ticket details."
      );
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // Spot form
  // ------------------------------------------
  const renderSpotForm = () => {
    if (spots.length === 0 && !loading) {
      return (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>
            ⚠️ No Data Found
          </Text>
        </View>
      );
    }

    return spots.map((spot, spotIndex) => (
      <View key={spot.spotId || spotIndex} style={styles.spotCard}>
        <View style={styles.spotHeader}>
          <Text style={styles.spotName}>
            {getDisplayText(spot.spotName)}
          </Text>
        </View>

        {errors[`spots[${spotIndex}]`] && (
          <Text style={styles.errorText}>
            {errors[`spots[${spotIndex}]`]}
          </Text>
        )}

        <View style={styles.categoryContainer}>
          {spot.categoryList.map((category, categoryIndex) => (
            <View
              key={category.categoryId || categoryIndex}
              style={styles.categoryRow}
            >
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName}>
                  {getDisplayText(category.categoryName)}
                </Text>

                <Text style={styles.categoryPrice}>
                  ₹{category.categoryAmount}/-
                </Text>
              </View>

              <View style={styles.quantityInput}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Quantity"
                  keyboardType="numeric"
                  value={String(category.quantity || "")}
                  onChangeText={(value) =>
                    handleQuantityChange(
                      spotIndex,
                      categoryIndex,
                      value
                    )
                  }
                />
              </View>

              {errors[
                `spots[${spotIndex}].categoryList[${categoryIndex}].quantity`
              ] && (
                <Text style={styles.errorSmallText}>
                  {
                    errors[
                      `spots[${spotIndex}].categoryList[${categoryIndex}].quantity`
                    ]
                  }
                </Text>
              )}
            </View>
          ))}
        </View>

        <View style={globalStyes.selectBox}>
          <Text style={styles.labelTextBlack}>
            Mode of Payment
          </Text>

          <Picker
            selectedValue={mode}
            onValueChange={setMode}
            style={globalStyes.pickerText}
          >
            <Picker.Item label="Offline" value="offline" />
            <Picker.Item label="Online" value="online" />
          </Picker>
        </View>

        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>
            Total Amount:
          </Text>

          <Text style={styles.totalAmount}>
            ₹{calculateSpotTotal(spot.categoryList)}
          </Text>
        </View>

        <Text style={styles.amountInWords}>
          {getDisplayText(
            numberToWordsWithPrecision(
              calculateSpotTotal(spot.categoryList)
            )
          )}
        </Text>
      </View>
    ));
  };

  // ------------------------------------------
  // Main UI
  // ------------------------------------------
  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            📋 Ticket Booking
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.bluetoothButton}
              onPress={() => setShowBluetoothModal(true)}
            >
              <Text style={styles.bluetoothButtonText}>
                🔌 Connect Bluetooth
              </Text>
            </TouchableOpacity>

            <View style={styles.printerStatus}>
              <Text style={styles.statusLabel}>
                Selected Printer:
              </Text>

              <Text style={styles.printerName}>
                {bluetoothname || "None"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.reprintContainer}>
          <Text style={styles.labelTextBlack}>
            Reprint Ticket
          </Text>

          <View style={styles.reprintRow}>
            <View style={styles.reprintInput}>
              <TextInput
                style={styles.input}
                placeholder="Enter Order ID"
                value={orderId}
                onChangeText={setOrderId}
              />
            </View>

            <TouchableOpacity
              style={styles.printButton}
              onPress={Reprint}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                Reprint
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color="#1976D2"
            />

            <Text style={styles.loadingText}>
              Processing...
            </Text>
          </View>
        )}

        {renderSpotForm()}

        {spots.length > 0 && (
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              Book Ticket
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* One shared Bluetooth component */}
      <BluetoothPrinter
        visible={showBluetoothModal || showPrinterModal}
        autoPrint={showPrinterModal}
        printData={printData}
        setBluetoothname={setBluetoothname}
        onPrinterSelected={handlePrinterSelected}
        onPrintComplete={handlePrintComplete}
        onPrintError={handlePrintError}
        onClose={() => {
          if (showPrinterModal) {
            setShowPrinterModal(false);
          } else {
            setShowBluetoothModal(false);
          }
        }}
      />
    </>
  );
};

// ------------------------------------------
// Styles
// ------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    marginBottom: 100,
  },

  header: {
    backgroundColor: "#1976D2",
    padding: 15,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "white",
    marginBottom: 15,
  },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },

  bluetoothButton: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },

  bluetoothButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
  },

  printerStatus: {
    flex: 1,
    marginLeft: 10,
  },

  statusLabel: {
    color: "white",
    fontSize: 12,
    opacity: 0.9,
  },

  printerName: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },

  reprintContainer: {
    margin: 15,
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    elevation: 3,
  },

  labelText: {
    color: "white",
    fontSize: 14,
    marginBottom: 5,
    fontWeight: "500",
  },

  labelTextBlack: {
    color: "#000",
    fontSize: 14,
    marginBottom: 5,
    fontWeight: "500",
  },

  reprintRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  reprintInput: {
    flex: 1,
    marginRight: 10,
  },

  printButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
  },

  buttonText: {
    color: "white",
    fontWeight: "bold",
  },

  spotCard: {
    backgroundColor: "white",
    margin: 15,
    padding: 15,
    borderRadius: 10,
    elevation: 3,
  },

  spotHeader: {
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    paddingBottom: 10,
    marginBottom: 15,
  },

  spotName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1976D2",
  },

  categoryContainer: {
    marginBottom: 15,
  },

  categoryRow: {
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },

  categoryInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  categoryName: {
    fontSize: 16,
    fontWeight: "500",
    flex: 1,
  },

  categoryPrice: {
    fontSize: 14,
    color: "#666",
  },

  quantityInput: {
    marginTop: 5,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 5,
    padding: 10,
    fontSize: 16,
    backgroundColor: "#fff",
  },

  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    marginTop: 10,
  },

  totalLabel: {
    fontSize: 18,
    fontWeight: "bold",
  },

  totalAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1976D2",
  },

  amountInWords: {
    fontSize: 12,
    color: "red",
    marginTop: 5,
    fontStyle: "italic",
  },

  errorText: {
    color: "red",
    fontSize: 12,
    marginBottom: 10,
    backgroundColor: "#ffebee",
    padding: 8,
    borderRadius: 5,
  },

  errorSmallText: {
    color: "red",
    fontSize: 11,
    marginTop: 3,
  },

  submitButton: {
    backgroundColor: "#1976D2",
    margin: 15,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    elevation: 3,
    marginBottom: 30,
  },

  submitButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },

  loadingContainer: {
    padding: 15,
    alignItems: "center",
  },

  loadingText: {
    color: "#1976D2",
    marginTop: 10,
    fontSize: 14,
  },

  noDataContainer: {
    padding: 50,
    alignItems: "center",
  },

  noDataText: {
    color: "red",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default TicketBooking;
