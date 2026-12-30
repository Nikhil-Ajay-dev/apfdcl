import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";

/* ---------- Animated ring spinner (no extra deps) ---------- */
function SpinnerRing({ size = 72, color = "#8B7CFF" }) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 4,
          borderColor: "rgba(255,255,255,0.15)",
          borderTopColor: color,
          borderRightColor: color,
          transform: [{ rotate }],
        }}
      />
      <View
        style={{
          position: "absolute",
          width: size * 0.3,
          height: size * 0.3,
          borderRadius: (size * 0.3) / 2,
          backgroundColor: color,
          opacity: 0.9,
        }}
      />
    </View>
  );
}

function Overlay() {
  const { loading, loadingText } = useSelector((s) => s.LoadingReducer);

  const [displayText, setDisplayText] = useState("Loading, Please Wait...");

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  /* Animate in/out */
  useEffect(() => {
    if (loading) {
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 7,
          tension: 80,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.94, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [loading, fade, scale]);

  /* Gentle pulse on the text */
  useEffect(() => {
    if (!loading) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [loading, pulse]);

  /* Sync loading text */
  useEffect(() => {
    setDisplayText(
      typeof loadingText === "string" && loadingText.trim()
        ? loadingText
        : "Loading, Please Wait..."
    );
  }, [loadingText]);

  if (!loading) return null;

  return (
    <Modal visible={loading} transparent animationType="none" statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View style={{ alignItems: "center", opacity: fade, transform: [{ scale }] }}>
          <SpinnerRing size={72} color="green" />
          <Animated.Text style={[styles.loadingText, { opacity: pulse }]}>
            {displayText}
          </Animated.Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default Overlay;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(6, 8, 20, 0.72)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#ffffff",
    fontSize: 18,
    marginTop: 20,
    textAlign: "center",
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});