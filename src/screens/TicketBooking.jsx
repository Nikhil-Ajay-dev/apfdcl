
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { Picker } from "@react-native-picker/picker";
import * as Print from "expo-print";
import { commonAPICall, REPRINT, TicketBookingDetails, TicketBookingEntryDetails } from "../utils/utils";
import { useDispatch } from "react-redux";

// ======================================================
// API CONFIGURATION
// ======================================================



// IMPORTANT:
// Connect your existing commonAPICall function here.
// The uploaded file contained a MOCK implementation,
// not your actual API service.
//
// Replace this function with your project's real API helper.

// ======================================================
// HELPERS
// ======================================================

const numberToWordsWithPrecision = (num) => {
  const value = Number(num || 0);
  return `${value.toFixed(2)} rupees only`;
};

const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// ======================================================
// MAIN COMPONENT
// ======================================================

const TicketBooking = () => {
  const [data, setData] = useState([]);
  const [formValues, setFormValues] = useState({
    spots: [],
  });
const dispatch = useDispatch();
  const [mode, setMode] = useState("offline");
  const [orderId, setOrderId] = useState("");

  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [printing, setPrinting] = useState(false);

  const [currentTicketData, setCurrentTicketData] =
    useState(null);

  // ====================================================
  // CALCULATE TOTAL
  // ====================================================

  const calculateSpotTotal = (categoryList = []) => {
    return categoryList.reduce((total, category) => {
      const quantity = parseInt(category.quantity || 0, 10);
      const amount = Number(category.categoryAmount || 0);

      return total + amount * (isNaN(quantity) ? 0 : quantity);
    }, 0);
  };

  // ====================================================
  // FETCH BOOKING DETAILS
  // ====================================================

  const fetchSpotBookingDetails = useCallback(async () => {
    try {
      setLoading(true);

      const response = await commonAPICall(
        TicketBookingDetails,
        {},
        "GET",
        dispatch
      );

      if (response?.status === 200) {
        const spotDetails =
          response.data?.spotBookingDetails || [];

        const fetchedData = spotDetails.map((spot) => ({
          spotId: spot.spotId,
          spotName: spot.spotName,

          categoryList: (spot.categoryList || []).map(
            (category) => ({
              categoryId: category.categoryId,
              categoryName: category.categoryName,
              categoryAmount: Number(
                category.categoryAmount || 0
              ),
              quantity: "",
            })
          ),
        }));

        setData(spotDetails);
        setFormValues({
          spots: fetchedData,
        });
      } else {
        Alert.alert(
          "Error",
          "Unable to fetch ticket booking details."
        );
      }
    } catch (error) {
      console.error("Fetch error:", error);

      Alert.alert(
        "API Error",
        error.message || "Unable to load booking details."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSpotBookingDetails();
  }, [fetchSpotBookingDetails]);

  // ====================================================
  // QUANTITY CHANGE
  // ====================================================

  const handleQuantityChange = (
    spotIndex,
    categoryIndex,
    value
  ) => {
    // Only allow numeric quantities
    if (!/^\d*$/.test(value)) return;

    setFormValues((previous) => {
      const newSpots = previous.spots.map(
        (spot, index) => {
          if (index !== spotIndex) return spot;

          return {
            ...spot,
            categoryList: spot.categoryList.map(
              (category, catIndex) => {
                if (catIndex !== categoryIndex) {
                  return category;
                }

                return {
                  ...category,
                  quantity: value,
                };
              }
            ),
          };
        }
      );

      return {
        ...previous,
        spots: newSpots,
      };
    });
  };

  // ====================================================
  // GENERATE RECEIPT HTML
  // ====================================================

  const generateTicketHTML = (response) => {
    const ticket =
      response?.data?.TicketDetails?.[0];

    if (!ticket) {
      throw new Error("Ticket details not available.");
    }

    const items = ticket.categoryList || [];

    const rows = items.map((item) => {
      const quantity = Number(item.quantity || 0);
      const amount = Number(item.categoryAmount || 0);
      const total =
        item.Total !== undefined
          ? Number(item.Total)
          : quantity * amount;

      return `
        <tr>
          <td>${escapeHtml(item.categoryName)}</td>
          <td class="center">${quantity}</td>
          <td class="right">₹${amount.toFixed(2)}</td>
          <td class="right">₹${total.toFixed(2)}</td>
        </tr>
      `;
    }).join("");

    const totalPrice = Number(ticket.totalPrice || 0);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />

        <meta name="viewport"
          content="width=device-width, initial-scale=1.0" />

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #111;
            padding: 12px;
            margin: 0;
          }

          .receipt {
            width: 100%;
            max-width: 380px;
            margin: auto;
          }

          .center {
            text-align: center;
          }

          .right {
            text-align: right;
          }

          h2 {
            font-size: 19px;
            margin-bottom: 5px;
          }

          .heading {
            font-size: 13px;
            font-weight: bold;
          }

          .subheading {
            font-size: 12px;
            margin-top: 5px;
          }

          .line {
            border-top: 1px dashed #333;
            margin: 12px 0;
          }

          .details {
            font-size: 12px;
            line-height: 1.8;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }

          th, td {
            padding: 7px 3px;
            border-bottom: 1px dashed #ccc;
          }

          th {
            text-align: left;
          }

          .total {
            font-size: 17px;
            font-weight: bold;
            text-align: right;
            margin-top: 15px;
          }

          .words {
            font-size: 11px;
            margin-top: 8px;
          }

          .footer {
            font-size: 11px;
            line-height: 1.7;
            margin-top: 20px;
          }

          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>

      <body>
        <div class="receipt">

          <div class="center">
            <h2>${escapeHtml(ticket.spotName)}</h2>

            <div class="heading">
              AP FOREST DEVELOPMENT CORPORATION
            </div>

            <div class="subheading">
              Booking Confirmation
            </div>
          </div>

          <div class="line"></div>

          <div class="details">
            <b>Order ID:</b>
            ${escapeHtml(ticket.OrderId)}
            <br />

            <b>Booking Date:</b>
            ${escapeHtml(ticket.BookingDate)}
            <br />

            <b>Payment Mode:</b>
            ${escapeHtml(mode.toUpperCase())}
          </div>

          <div class="line"></div>

          <b>Ticket Details</b>

          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th class="center">Qty</th>
                <th class="right">Rate</th>
                <th class="right">Total</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>
          </table>

          <div class="line"></div>

          <div class="total">
            Total: ₹${totalPrice.toFixed(2)}
          </div>

          <div class="words">
            ${escapeHtml(
              numberToWordsWithPrecision(totalPrice)
            )}
          </div>

          <div class="line"></div>

          <div class="footer center">
            <b>Thank you for your booking!</b>
            <br />
            Please show this ticket at the entrance.
            <br />
            Visit again!
            <br /><br />

            <b>Order ID: ${escapeHtml(ticket.OrderId)}</b>
          </div>

        </div>
      </body>
      </html>
    `;
  };

  // ====================================================
  // PRINT TICKET - EXPO GO COMPATIBLE
  // ====================================================

  const printTicket = async (ticketResponse) => {
    try {
      if (!ticketResponse?.data?.TicketDetails?.[0]) {
        Alert.alert(
          "Print Error",
          "Ticket details are not available."
        );
        return false;
      }

      setPrinting(true);

      const html = generateTicketHTML(ticketResponse);

      await Print.printAsync({
        html,
      });

      return true;

    } catch (error) {
      console.error("Printing error:", error);

      Alert.alert(
        "Print Error",
        error.message || "Unable to print ticket."
      );

      return false;

    } finally {
      setPrinting(false);
    }
  };

  // ====================================================
  // TICKET SUCCESS POPUP
  // ====================================================

  const TicketPopup = (response) => {
    const ticket =
      response?.data?.TicketDetails?.[0];

    if (!ticket) {
      Alert.alert(
        "Error",
        "Booking completed but ticket details are missing."
      );
      return;
    }

    setCurrentTicketData(response);
    setOrderId("");

    Alert.alert(
      "Ticket Booked Successfully!",
      `Order ID: ${ticket.OrderId}\nAmount: ₹${ticket.totalPrice}`,
      [
        {
          text: "Print Ticket",
          onPress: () => {
            printTicket(response);
          },
        },
        {
          text: "OK",
          style: "cancel",
        },
      ]
    );
  };

  // ====================================================
  // BOOK TICKET
  // ====================================================

  const handleSubmit = async () => {
    if (bookingLoading) return;

    const selectedSpots = formValues.spots
      .map((spot) => ({
        spotId: spot.spotId,
        paymentMode: mode,
        totalPrice: calculateSpotTotal(
          spot.categoryList
        ),

        categoryList: spot.categoryList
          .filter(
            (category) =>
              parseInt(category.quantity || 0, 10) > 0
          )
          .map((category) => ({
            categoryId: category.categoryId,
            categoryAmount: category.categoryAmount,
            quantity: parseInt(
              category.quantity,
              10
            ),
            categoryName: category.categoryName,
          })),
      }))
      .filter(
        (spot) => spot.categoryList.length > 0
      );

    if (selectedSpots.length === 0) {
      Alert.alert(
        "Validation",
        "Please enter at least one ticket quantity."
      );
      return;
    }

    const modifiedValues = {
      spots: selectedSpots,
    };

    try {
      setBookingLoading(true);

      const response = await commonAPICall(
        TicketBookingEntryDetails,
        modifiedValues,
        "POST",
        dispatch
      );

      if (response?.status === 200) {
        await fetchSpotBookingDetails();

        TicketPopup(response);
      } else {
        Alert.alert(
          "Booking Failed",
          response?.message || "Unable to book ticket."
        );
      }

    } catch (error) {
      console.error("Booking error:", error);

      Alert.alert(
        "Booking Error",
        error.message || "Something went wrong."
      );

    } finally {
      setBookingLoading(false);
    }
  };

  // ====================================================
  // REPRINT TICKET
  // ====================================================

  const handleReprint = async () => {
    if (!orderId.trim()) {
      Alert.alert(
        "Validation",
        "Order ID should not be empty."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await commonAPICall(
        REPRINT + `orderId=${encodeURIComponent(orderId.trim())}`,
        {},
        "GET",
        dispatch
      );

      if (response?.status === 200) {
        const ticket =
          response?.data?.TicketDetails?.[0];

        if (!ticket) {
          Alert.alert(
            "Error",
            "Ticket details not found."
          );
          return;
        }

        setCurrentTicketData(response);

        Alert.alert(
          "Ticket Found",
          `Order ID: ${ticket.OrderId}\nAmount: ₹${ticket.totalPrice}`,
          [
            {
              text: "Print Ticket",
              onPress: () => printTicket(response),
            },
            {
              text: "Cancel",
              style: "cancel",
            },
          ]
        );

      } else {
        Alert.alert(
          "Error",
          "No ticket found for this Order ID."
        );
      }

    } catch (error) {
      console.error("Reprint error:", error);

      Alert.alert(
        "Error",
        error.message || "Unable to retrieve ticket."
      );

    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >

      {/* HEADER */}

      <View style={styles.header}>

        <View style={styles.headerTop}>
          <Text style={styles.title}>
            Ticket Booking
          </Text>

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              Expo Print
            </Text>
          </View>
        </View>

        {/* REPRINT */}

        <View style={styles.reprintContainer}>
          <Text style={styles.label}>
            Order ID
          </Text>

          <View style={styles.reprintInputContainer}>
            <TextInput
              style={styles.input}
              value={orderId}
              onChangeText={setOrderId}
              placeholder="Enter Order ID"
              placeholderTextColor="#999"
            />

            <TouchableOpacity
              style={styles.reprintButton}
              onPress={handleReprint}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                Reprint
              </Text>
            </TouchableOpacity>
          </View>
        </View>

      </View>

      {/* LOADING */}

      {loading && (
        <ActivityIndicator
          size="large"
          color="#0c0566"
          style={styles.loader}
        />
      )}

      {/* SPOT DETAILS */}

      {!loading && formValues.spots.length > 0 ? (

        formValues.spots.map((spot, spotIndex) => (

          <View
            key={spot.spotId ?? spotIndex}
            style={styles.spotCard}
          >

            <Text style={styles.spotName}>
              {spot.spotName}
            </Text>

            {/* CATEGORY LIST */}

            {spot.categoryList.map(
              (category, categoryIndex) => (

                <View
                  key={
                    category.categoryId ??
                    categoryIndex
                  }
                  style={styles.categoryItem}
                >

                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryLabel}>
                      {category.categoryName}
                    </Text>

                    <Text style={styles.categoryPrice}>
                      ₹{category.categoryAmount}
                    </Text>
                  </View>

                  <TextInput
                    style={styles.quantityInput}
                    keyboardType="numeric"
                    value={category.quantity}
                    onChangeText={(value) =>
                      handleQuantityChange(
                        spotIndex,
                        categoryIndex,
                        value
                      )
                    }
                    placeholder="Qty"
                    placeholderTextColor="#999"
                  />

                </View>
              )
            )}

            {/* PAYMENT MODE */}

            <View style={styles.paymentContainer}>

              <Text style={styles.label}>
                Mode of Payment
              </Text>

              <View style={styles.pickerContainer}>

                <Picker
                  selectedValue={mode}
                  onValueChange={setMode}
                  style={styles.picker}
                >
                  <Picker.Item
                    label="Offline"
                    value="offline"
                  />

                  <Picker.Item
                    label="Online"
                    value="online"
                  />
                </Picker>

              </View>
            </View>

            {/* TOTAL */}

            <View style={styles.totalContainer}>

              <Text style={styles.totalLabel}>
                Total Price
              </Text>

              <Text style={styles.totalAmount}>
                ₹
                {calculateSpotTotal(
                  spot.categoryList
                ).toFixed(2)}
              </Text>

              <Text style={styles.amountInWords}>
                {numberToWordsWithPrecision(
                  calculateSpotTotal(
                    spot.categoryList
                  )
                )}
              </Text>

            </View>

            {/* BOOK BUTTON */}

            <TouchableOpacity
              style={[
                styles.bookButton,
                bookingLoading && styles.disabledButton,
              ]}
              onPress={handleSubmit}
              disabled={bookingLoading}
              activeOpacity={0.8}
            >

              {bookingLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.bookButtonText}>
                  Book Ticket
                </Text>
              )}

            </TouchableOpacity>

          </View>

        ))

      ) : !loading ? (

        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>
            No Booking Data Found
          </Text>
        </View>

      ) : null}

      {/* PRINTING INDICATOR */}

      {printing && (
        <View style={styles.printingContainer}>
          <ActivityIndicator
            size="small"
            color="#0c0566"
          />

          <Text style={styles.printingText}>
            Preparing ticket for printing...
          </Text>
        </View>
      )}

    </ScrollView>
  );
};

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#f3f4f8",
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  header: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#0c0566",
  },

  statusBadge: {
    backgroundColor: "#e8e7f5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },

  statusText: {
    color: "#0c0566",
    fontSize: 11,
    fontWeight: "bold",
  },

  reprintContainer: {
    marginTop: 5,
  },

  reprintInputContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },

  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 45,
    backgroundColor: "#fff",
    color: "#222",
  },

  reprintButton: {
    backgroundColor: "#0c0566",
    paddingHorizontal: 18,
    borderRadius: 8,
    justifyContent: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },

  spotCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },

  spotName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0c0566",
    marginBottom: 14,
  },

  categoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },

  categoryInfo: {
    flex: 1,
    paddingRight: 10,
  },

  categoryLabel: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },

  categoryPrice: {
    fontSize: 12,
    color: "#777",
    marginTop: 4,
  },

  quantityInput: {
    width: 75,
    height: 42,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    textAlign: "center",
    color: "#222",
    backgroundColor: "#fff",
  },

  paymentContainer: {
    marginTop: 18,
    marginBottom: 15,
  },

  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    overflow: "hidden",
  },

  picker: {
    height: 50,
    color: "#333",
  },

  totalContainer: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    marginBottom: 18,
  },

  totalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },

  totalAmount: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#0c0566",
    marginTop: 5,
  },

  amountInWords: {
    fontSize: 12,
    color: "#777",
    marginTop: 5,
  },

  bookButton: {
    backgroundColor: "#0c0566",
    padding: 15,
    borderRadius: 9,
    alignItems: "center",
    minHeight: 50,
    justifyContent: "center",
  },

  disabledButton: {
    opacity: 0.6,
  },

  bookButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },

  noDataContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  noDataText: {
    fontSize: 16,
    color: "#888",
    fontWeight: "600",
  },

  loader: {
    marginVertical: 25,
  },

  printingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    gap: 10,
  },

  printingText: {
    fontSize: 13,
    color: "#555",
  },

});

export default TicketBooking;
