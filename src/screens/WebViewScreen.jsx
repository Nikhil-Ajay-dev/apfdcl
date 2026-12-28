// WebViewScreen.js
import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';

// Decode base64url safely (works in Hermes / JSC)
const decodeBase64 = (str) => {
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    if (typeof atob === 'function') return atob(b64);
    // eslint-disable-next-line no-undef
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(b64, 'base64').toString('utf8');
    }
    return null;
  } catch (e) {
    return null;
  }
};

const WebViewScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    url,
    redirectToMyBookings = true,
    bookingData = null,
  } = route.params || {};

  const webViewRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [hasRedirected, setHasRedirected] = useState(false);
  const redirectTimerRef = useRef(null);

  const token = useSelector((state) => state.LoginReducer?.token);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const getSource = () => {
    if (token) {
      return {
        uri: url,
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Auth-Token': token,
        },
      };
    }
    return { uri: url };
  };

  // Detect when the payment gateway redirects to our callback URL.
  // The callback URL looks like:
  //   https://apfdcl.ap.gov.in/SunkaramettaPublicTicketing/<base64url-json>
  //   https://apfdcl.dev.nidhi.apcfss.in/SunkaramettaPublicTicketing/<base64url-json>
  // The base64url payload decodes to JSON like:
  //   {"orderId":"...","message":"Payment was not successful",
  //    "paymentStatus":"NEW","transactionId":"null","status":"failure"}
  const handleNavigationStateChange = (navState) => {
    const currentUrl = navState?.url || '';
    if (!currentUrl || hasRedirected) return;

    const lower = currentUrl.toLowerCase();

    // 1) Must be our ticketing host (prod OR dev)
    const isTicketingHost =
      lower.includes('apfdcl.ap.gov.in') ||
      lower.includes('apfdcl.dev.nidhi.apcfss.in');

    // 2) Path must contain the ticketing section
    const isTicketingPath = lower.includes('sunkaramettapublicticketing/');

    if (!isTicketingHost || !isTicketingPath) return;

    // 3) Extract the base64 payload after the ticketing segment
    let status = null;
    let paymentStatus = null;
    let message = null;

    try {
      const lowerIdx = lower.indexOf('sunkaramettapublicticketing/');
      const after = currentUrl.substring(
        lowerIdx + 'sunkaramettapublicticketing/'.length
      );
      // strip query/hash if any
      const tokenStr = after.split(/[?#]/)[0];

      if (tokenStr && /^[A-Za-z0-9_-]+={0,2}$/.test(tokenStr)) {
        const decoded = decodeBase64(tokenStr);
        if (decoded) {
          const payload = JSON.parse(decoded);
          status = (payload.status || '').toLowerCase();
          paymentStatus = (payload.paymentStatus || '').toLowerCase();
          message = payload.message || '';
        }
      }
    } catch (e) {
      // ignore decode errors
    }

    // 4) Also support plain query-string callbacks (in case backend changes)
    const qsSuccess =
      lower.includes('status=success') ||
      lower.includes('payment_status=success');
    const qsFailure =
      lower.includes('status=failure') ||
      lower.includes('status=failed') ||
      lower.includes('payment_status=failed');

    const isSuccess = status === 'success' || qsSuccess;
    const isFailure =
      status === 'failure' ||
      status === 'failed' ||
      paymentStatus === 'failed' ||
      qsFailure;

    // 5) We've hit a terminal callback URL -> go to MyBookings
    if (isSuccess || isFailure || status || paymentStatus) {
      setHasRedirected(true);

      // Failure: quicker redirect; Success: slightly longer so user sees page
      const delay = isFailure ? 1500 : 3000;

      redirectTimerRef.current = setTimeout(() => {
        navigation.replace('MyBookings', {
          fromPayment: true,
          bookingData,
          paymentStatus: status || (isSuccess ? 'success' : 'failure'),
          paymentMessage: message,
        });
      }, delay);
    }
  };

  const LoadingIndicator = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#007AFF" />
      <Text style={styles.loadingText}>Loading payment gateway...</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <WebView
          ref={webViewRef}
          source={getSource()}
          startInLoadingState={true}
          renderLoading={LoadingIndicator}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onNavigationStateChange={handleNavigationStateChange}
          // PERFORMANCE OPTIMIZATIONS
          cacheEnabled={true}
          cacheMode={
            Platform.OS === 'android'
              ? 'LOAD_DEFAULT'
              : 'LOAD_CACHE_ELSE_NETWORK'
          }
          domStorageEnabled={true}
          javaScriptEnabled={true}
          javaScriptCanOpenWindowsAutomatically={false}
          thirdPartyCookiesEnabled={true}
          sharedCookiesEnabled={true}
          // RENDERING
          scalesPageToFit={true}
          bounces={false}
          scrollEnabled={true}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={true}
          // ANDROID
          androidLayerType={Platform.OS === 'android' ? 'hardware' : 'none'}
          androidHardwareAccelerationDisabled={false}
          // IOS
          allowsBackForwardNavigationGestures={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          // INJECTED SCRIPT
          injectedJavaScript={`
            document.body.style.animation = 'none';
            document.body.style.transition = 'none';
            const images = document.querySelectorAll('img');
            images.forEach(img => {
              img.loading = 'lazy';
              img.decode().catch(() => {});
            });
            true;
          `}
          // ERROR HANDLING
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('WebView error: ', nativeEvent);
            Alert.alert(
              'Error',
              'Failed to load the webpage. Please check your internet connection.',
              [
                { text: 'Go Back', onPress: () => navigation.goBack() },
                {
                  text: 'Retry',
                  onPress: () => webViewRef.current?.reload(),
                },
              ]
            );
          }}
          onHttpError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('HTTP error: ', nativeEvent.statusCode);
            if (nativeEvent.statusCode >= 400) {
              Alert.alert(
                'Error',
                `HTTP Error ${nativeEvent.statusCode}: Failed to load the webpage`
              );
            }
          }}
          onLoadProgress={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            if (nativeEvent.progress === 1) {
              console.log('WebView loaded completely');
            }
          }}
          style={styles.webview}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  webview: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
});

export default WebViewScreen;