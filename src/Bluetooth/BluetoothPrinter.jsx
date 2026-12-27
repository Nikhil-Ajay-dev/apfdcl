
import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

let BluetoothClassic = null;
let BLEPrinter = null;
let PRINTER_COMMANDS = null;
let activePrinterSession = null;

try {
  const bluetoothClassicModule = require("react-native-bluetooth-classic");
  BluetoothClassic = bluetoothClassicModule.default || bluetoothClassicModule;
} catch (error) {
  // Keep the printer dialog loadable when the native Bluetooth module is absent.
}

try {
  const thermalPrinterModule = require("react-native-thermal-receipt-printer-image-qr");
  BLEPrinter = thermalPrinterModule.BLEPrinter;
  PRINTER_COMMANDS = thermalPrinterModule.COMMANDS;
} catch (error) {
  // Printer access is optional until the user chooses to scan/connect.
}

const STORAGE_KEY = "LAST_CONNECTED_PRINTER";

// ------------------------------------------
// Format ticket response into receipt text
// ------------------------------------------
const formatReceipt = (response) => {
  const details =
    response?.data?.TicketDetails ??
    response?.TicketDetails ??
    response?.data ??
    response;

  const lines = [];

  const addLine = (value = "") => {
    lines.push(String(value));
  };

  const separator = "--------------------------------";

  const getValue = (value) => {
    if (value === null || value === undefined) return "";

    if (typeof value === "object") {
      return (
        value.combined ??
        value.english ??
        value.telugu ??
        ""
      );
    }

    return String(value);
  };

  const formatLabel = (key) => {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]/g, " ")
      .replace(/^./, (char) => char.toUpperCase());
  };

  const addObject = (obj, depth = 0) => {
    if (!obj || depth > 4) return;

    if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        addLine(`Item ${index + 1}`);
        addObject(item, depth + 1);
      });
      return;
    }

    if (typeof obj !== "object") {
      addLine(getValue(obj));
      return;
    }

    Object.entries(obj).forEach(([key, value]) => {
      if (
        value === null ||
        value === undefined ||
        typeof value === "function"
      ) {
        return;
      }

      if (Array.isArray(value)) {
        addLine(`${formatLabel(key)}:`);
        addObject(value, depth + 1);
      } else if (typeof value === "object") {
        addLine(`${formatLabel(key)}:`);
        addObject(value, depth + 1);
      } else {
        addLine(`${formatLabel(key)}: ${getValue(value)}`);
      }
    });
  };

  addLine("          APFDCL");
  addLine("       TICKET RECEIPT");
  addLine(separator);

  if (details && typeof details === "object") {
    addObject(details);
  } else {
    addLine(getValue(details));
  }

  addLine(separator);
  addLine("       THANK YOU!");
  addLine("    VISIT AGAIN");
  addLine("");
  addLine("");
  
  return lines.join("\n");
};

const BluetoothPrinter = ({
  visible,
  onClose,
  printData,
  onPrintComplete,
  onPrintError,
  setBluetoothname,
  onPrinterSelected,
  autoPrint = false,
}) => {
  const [devices, setDevices] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [savedPrinter, setSavedPrinter] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printStatus, setPrintStatus] = useState("");
  const [printFailed, setPrintFailed] = useState(false);

  const scanStarted = useRef(false);
  const mountedRef = useRef(false);
  const printAttempted = useRef(false);
  const printingRef = useRef(false);

  // ------------------------------------------
  // Load saved printer
  // ------------------------------------------
  const loadSavedPrinter = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);

      if (!saved) return null;

      const printer = JSON.parse(saved);

      if (mountedRef.current) {
        setSavedPrinter(printer);
      }

      setBluetoothname?.(printer.name || "");

      return printer;
    } catch (error) {
      console.log("Load saved printer error:", error);
      return null;
    }
  };

  // ------------------------------------------
  // Bluetooth permissions
  // ------------------------------------------
  const requestPermissions = async () => {
    if (Platform.OS !== "android") {
      Alert.alert(
        "Platform Information",
        "This printer workflow is intended for Android Bluetooth Classic printers."
      );

      return false;
    }

    try {
      if (!BluetoothClassic) {
        throw new Error("Bluetooth Classic is unavailable. Rebuild the Android app after installing its native module.");
      }
      const permissions = Number(Platform.Version) >= 31
        ? [
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          ]
        : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
      const results = await PermissionsAndroid.requestMultiple(permissions);
      const granted = permissions.every(
        (permission) => results[permission] === PermissionsAndroid.RESULTS.GRANTED
      );
      if (!granted) {
        Alert.alert("Permission Required", "Allow Bluetooth permissions to find and connect to printers.");
        return false;
      }
      return true;
    } catch (error) {
      console.log("Bluetooth permission error:", error);

      Alert.alert(
        "Bluetooth Permission Error",
        error?.message || "Unable to request Bluetooth permissions."
      );

      return false;
    }
  };

  // ------------------------------------------
  // Stop scan
  // ------------------------------------------
  const stopScanning = async () => {
    try {
      if (scanStarted.current) {
        await BluetoothClassic?.cancelDiscovery?.();
      }
    } catch (error) {
      console.log("Stop scan error:", error);
    } finally {
      scanStarted.current = false;

      if (mountedRef.current) {
        setIsScanning(false);
      }

    }
  };

  // ------------------------------------------
  // Start scan
  // ------------------------------------------
  const scanDevices = async () => {
    if (scanStarted.current || !mountedRef.current) return;

    try {
      setDevices([]);
      setIsScanning(true);

      const permission = await requestPermissions();

      if (!permission || !mountedRef.current) {
        setIsScanning(false);
        return;
      }

      scanStarted.current = true;
      const classicDevices = await BluetoothClassic.startDiscovery();
      if (!mountedRef.current || !scanStarted.current) return;
      const normalizedClassic = (classicDevices || []).map((device) => ({
        ...device,
        address: device.address || device.id,
        transport: "classic",
      }));
      let bleDevices = [];
      if (BLEPrinter) {
        try {
          await BLEPrinter.init();
          bleDevices = (await BLEPrinter.getDeviceList()).map((device) => ({
            ...device,
            name: device.device_name,
            address: device.inner_mac_address,
            transport: "ble",
          }));
        } catch (bleError) {
          console.log("BLE printer scan unavailable:", bleError);
        }
      }
      if (!mountedRef.current || !scanStarted.current) return;
      if (mountedRef.current) setDevices([...normalizedClassic, ...bleDevices]);
      scanStarted.current = false;
      if (mountedRef.current) setIsScanning(false);

    } catch (error) {
      console.log("Bluetooth scan error:", error);

      scanStarted.current = false;

      if (mountedRef.current) {
        setIsScanning(false);
      }

      Alert.alert(
        "Scan Failed",
        error?.message || "Unable to scan Bluetooth devices."
      );

      onPrintError?.(error);
    }
  };

  // ------------------------------------------
  // Select printer
  // ------------------------------------------
  const selectPrinter = async (device) => {
    try {
      if (!device?.address) {
        Alert.alert("Error", "Printer MAC address is missing.");
        return;
      }

      const printer = {
        name: device.name || "Bluetooth Printer",
        address: device.address,
        transport: device.transport || "classic",
      };

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(printer)
      );

      setSavedPrinter(printer);
      setBluetoothname?.(printer.name);

      await stopScanning();
      onPrinterSelected?.(printer);
      onClose?.();

    } catch (error) {
      console.log("Printer selection error:", error);

      Alert.alert(
        "Selection Failed",
        error?.message || "Unable to save printer."
      );
    }
  };

  // ------------------------------------------
  // Remove saved printer
  // ------------------------------------------
  const clearSavedPrinter = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);

      setSavedPrinter(null);
      setBluetoothname?.("");

      Alert.alert("Success", "Saved printer removed.");
    } catch (error) {
      Alert.alert("Error", "Unable to remove saved printer.");
    }
  };

  // ------------------------------------------
  // Actual Bluetooth printing
  // ------------------------------------------
  const printTicket = async () => {
    if (
      printingRef.current ||
      !printData ||
      !savedPrinter?.address
    ) {
      return;
    }

    printingRef.current = true;
    printAttempted.current = true;

    setIsPrinting(true);
    setPrintFailed(false);
    setPrintStatus("Connecting to printer...");

    let connected = false;

    try {
      console.log("Connecting to:", savedPrinter.address);

      // Connect to Bluetooth thermal printer
      if (savedPrinter.transport === "ble") {
        if (!BLEPrinter) throw new Error("BLE printer module is unavailable.");
        await BLEPrinter.init();
        await BLEPrinter.connectPrinter(savedPrinter.address);
        activePrinterSession = "ble";
        connected = true;
      } else {
        const device = await BluetoothClassic.connectToDevice(savedPrinter.address);
        if (!(await device.isConnected())) {
          throw new Error("Could not confirm a connection to the selected printer.");
        }
        activePrinterSession = device;
        connected = true;
      }

      setPrintStatus("Connected. Preparing ticket...");

      // Generate printable receipt
      const receiptText = formatReceipt(printData);

      console.log("Receipt data:", receiptText);

      if (!receiptText.trim()) {
        throw new Error("Ticket receipt data is empty.");
      }

      setPrintStatus("Sending ticket to printer...");

      // Send receipt text to printer
      if (activePrinterSession === "ble") {
        await BLEPrinter.printBill(receiptText, {
          cut: true,
          tailingLine: true,
          beep: false,
        });
      } else {
        const initialize = PRINTER_COMMANDS?.HARDWARE?.HW_INIT || "\x1b@";
        const feed = "\x1bd\x08";
        const cut = PRINTER_COMMANDS?.PAPER?.PAPER_FULL_CUT || "\x1d\x56\x00";
        const writeSucceeded = await activePrinterSession.write(
          `${initialize}${receiptText}\n\n${feed}${cut}`,
          "utf-8"
        );
        if (writeSucceeded !== true) {
          throw new Error("The printer did not confirm the receipt write.");
        }
      }

      setPrintStatus("Printing completed.");

      Alert.alert(
        "Print Successful",
        "Receipt sent. The printer should feed and cut the paper; collect the ticket from the output slot.",
        [
          {
            text: "OK",
            onPress: () => {
              onPrintComplete?.();
              onClose?.();
            },
          },
        ]
      );

    } catch (error) {
      console.log("Bluetooth printing error:", error);

      printAttempted.current = false;
      setPrintFailed(true);

      setPrintStatus(
        error?.message || "Unable to print ticket."
      );

      onPrintError?.(error);

      Alert.alert(
        "Printing Failed",
        `${error?.message || "Unable to print ticket."}\n\nCheck that the printer is switched ON, paired and compatible with Bluetooth Classic SPP.`,
        [{ text: "OK" }]
      );

    } finally {
      if (connected) {
        try {
          if (activePrinterSession === "ble") {
            await BLEPrinter.closeConn();
          } else {
            await activePrinterSession?.disconnect();
          }
        } catch (disconnectError) {
          console.log("Printer disconnect error:", disconnectError);
        }
      }

      printingRef.current = false;

      if (mountedRef.current) {
        setIsPrinting(false);
      }
    }
  };

  // ------------------------------------------
  // Retry printing
  // ------------------------------------------
  const retryPrint = () => {
    printAttempted.current = false;
    printTicket();
  };

  // ------------------------------------------
  // Modal lifecycle
  // ------------------------------------------
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (scanStarted.current) {
        BluetoothClassic?.cancelDiscovery?.().catch((error) =>
          console.log("Scan cleanup error:", error)
        );
      }

      scanStarted.current = false;
    };
  }, []);

  // ------------------------------------------
  // Open scanner or load saved printer
  // ------------------------------------------
  useEffect(() => {
    if (!visible) {
      stopScanning();
      return;
    }

    if (autoPrint) {
      loadSavedPrinter();
    } else {
      loadSavedPrinter();
      scanDevices();
    }
  }, [visible, autoPrint]);

  // ------------------------------------------
  // Automatic print after saved printer loads
  // ------------------------------------------
  useEffect(() => {
    if (!autoPrint) {
      printAttempted.current = false;
      setPrintStatus("");
      setPrintFailed(false);
      return;
    }

    if (
      visible &&
      printData &&
      savedPrinter?.address &&
      !printAttempted.current
    ) {
      printTicket();
    }
  }, [visible, autoPrint, printData, savedPrinter]);

  const isThermalPrinter = (device) => {
    const name = (device?.name || "").toLowerCase();

    return (
      name.includes("tvs") ||
      name.includes("thermal") ||
      name.includes("printer") ||
      name.includes("pos") ||
      name.includes("rp") ||
      name.includes("58") ||
      name.includes("80")
    );
  };

  const renderDevice = ({ item }) => {
    const saved =
      savedPrinter?.address === item.address;

    return (
      <TouchableOpacity
        style={[
          styles.deviceItem,
          saved && styles.savedDevice,
        ]}
        onPress={() => selectPrinter(item)}
      >
        <Text style={styles.printerIcon}>🖨️</Text>

        <View style={styles.deviceDetails}>
          <Text style={styles.deviceName}>
            {item.name || "Unknown Bluetooth Device"}
          </Text>

          <Text style={styles.deviceId}>
            {item.address}
          </Text>

          {isThermalPrinter(item) && (
            <Text style={styles.thermalBadge}>
              THERMAL PRINTER
            </Text>
          )}

          {saved && (
            <Text style={styles.savedBadge}>
              SAVED PRINTER
            </Text>
          )}
        </View>

        <Text style={styles.selectText}>Select</Text>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={async () => {
        await stopScanning();
        onClose?.();
      }}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>

          <View style={styles.header}>
            <Text style={styles.title}>
              {autoPrint ? "Print Ticket" : "Bluetooth Printer"}
            </Text>

            <Text style={styles.subtitle}>
              {autoPrint
                ? "Connecting and printing your ticket"
                : "Search and select your thermal printer"}
            </Text>
          </View>

          {savedPrinter && (
            <View style={styles.savedBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.savedTitle}>
                  Selected Printer
                </Text>

                <Text style={styles.savedName}>
                  {savedPrinter.name}
                </Text>

                <Text style={styles.savedAddress}>
                  {savedPrinter.address}
                </Text>
              </View>

              {!autoPrint && (
                <TouchableOpacity onPress={clearSavedPrinter}>
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {autoPrint ? (
            <View style={styles.printingBox}>
              <ActivityIndicator
                size="large"
                color="#0c0566"
                animating={isPrinting}
              />

              <Text style={styles.printStatus}>
                {printStatus ||
                  (printFailed ? "Printing failed" : "Preparing printer...")}
              </Text>

              {printFailed && (
                <TouchableOpacity
                  style={styles.scanButton}
                  onPress={retryPrint}
                  disabled={isPrinting}
                >
                  <Text style={styles.buttonText}>
                    Retry Printing
                  </Text>
                </TouchableOpacity>
              )}

              {!savedPrinter && (
                <Text style={styles.emptySubText}>
                  No saved printer found. Close this window and select a printer.
                </Text>
              )}
            </View>
          ) : (
            <>
              <View style={styles.scanHeader}>
                <Text style={styles.sectionTitle}>
                  Nearby Devices ({devices.length})
                </Text>

                {isScanning && (
                  <View style={styles.scanningIndicator}>
                    <ActivityIndicator
                      size="small"
                      color="#0c0566"
                    />

                    <Text style={styles.scanningText}>
                      Scanning...
                    </Text>
                  </View>
                )}
              </View>

              <FlatList
                data={devices}
                keyExtractor={(item, index) =>
                  item.address || String(index)
                }
                renderItem={renderDevice}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    {isScanning ? (
                      <ActivityIndicator
                        size="large"
                        color="#0c0566"
                      />
                    ) : (
                      <Text style={styles.emptyIcon}>🔍</Text>
                    )}

                    <Text style={styles.emptyText}>
                      {isScanning
                        ? "Searching Bluetooth devices..."
                        : "No Bluetooth devices found"}
                    </Text>

                    <Text style={styles.emptySubText}>
                      Switch on your TVS thermal printer and make sure it is discoverable.
                    </Text>
                  </View>
                }
              />

              <TouchableOpacity
                style={styles.scanButton}
                onPress={scanDevices}
                disabled={isScanning}
              >
                <Text style={styles.buttonText}>
                  {isScanning ? "Scanning..." : "Scan Again"}
                </Text>
              </TouchableOpacity>

              {isScanning && (
                <TouchableOpacity
                  style={styles.stopButton}
                  onPress={stopScanning}
                >
                  <Text style={styles.buttonText}>
                    Stop Scanning
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}

          <TouchableOpacity
            style={styles.closeButton}
            onPress={async () => {
              await stopScanning();
              onClose?.();
            }}
            disabled={isPrinting}
          >
            <Text style={styles.buttonText}>
              Close
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalContent: {
    width: "92%",
    maxHeight: "88%",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 18,
  },

  header: {
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#0c0566",
  },

  subtitle: {
    fontSize: 12,
    color: "#777",
    marginTop: 5,
    textAlign: "center",
  },

  savedBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eaf5ed",
    padding: 12,
    borderRadius: 9,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#c6e7ce",
  },

  savedTitle: {
    fontSize: 12,
    color: "#38834b",
    fontWeight: "bold",
  },

  savedName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#222",
    marginTop: 5,
  },

  savedAddress: {
    fontSize: 11,
    color: "#666",
    marginTop: 3,
  },

  removeText: {
    color: "#d32f2f",
    fontWeight: "bold",
    padding: 8,
  },

  scanHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#222",
  },

  scanningIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  scanningText: {
    color: "#0c0566",
    fontSize: 12,
  },

  listContent: {
    paddingBottom: 10,
    flexGrow: 1,
  },

  deviceItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#e1e1e1",
    borderRadius: 9,
    marginBottom: 9,
  },

  savedDevice: {
    borderColor: "#4caf50",
    backgroundColor: "#f5fbf6",
  },

  printerIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  deviceDetails: {
    flex: 1,
  },

  deviceName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#222",
  },

  deviceId: {
    fontSize: 11,
    color: "#777",
    marginTop: 4,
  },

  thermalBadge: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#388e3c",
    marginTop: 5,
  },

  savedBadge: {
    fontSize: 10,
    color: "#388e3c",
    fontWeight: "bold",
    marginTop: 4,
  },

  selectText: {
    color: "#0c0566",
    fontWeight: "bold",
    fontSize: 12,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 35,
  },

  emptyIcon: {
    fontSize: 30,
    marginBottom: 10,
  },

  emptyText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#444",
    textAlign: "center",
    marginTop: 10,
  },

  emptySubText: {
    fontSize: 12,
    color: "#888",
    textAlign: "center",
    marginTop: 7,
    lineHeight: 18,
  },

  printingBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 35,
  },

  printStatus: {
    fontSize: 14,
    color: "#333",
    textAlign: "center",
    marginTop: 15,
    lineHeight: 22,
  },

  scanButton: {
    backgroundColor: "#0c0566",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },

  stopButton: {
    backgroundColor: "#ef8b20",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },

  closeButton: {
    backgroundColor: "#d32f2f",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
});

export default BluetoothPrinter;
