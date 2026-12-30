import React, { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ToastProvider } from "react-native-sprinkle-toast";
import { NavigationContainer } from "@react-navigation/native";
import { View, ActivityIndicator } from "react-native";
import ModalPopup from "./sitelayout/ModalPopup";
import Overlay from "./sitelayout/Overlay";
import { persistedStore, store } from "./reducers/allReducers";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginCommon from "./screens/LoginCommon";
import Home from "./screens/Home";
import SunkaramettaBooking from "./screens/SunkaramettaBooking";
import SiteLayout from "./sitelayout/SiteLayout";
import ProfileScreen from "./screens/Profile";
import Mybookings from "./screens/Mybookings";
import Contacts from "./screens/Contacts";
import WebViewScreen from "./screens/WebViewScreen";
import { hasStoredLogin } from "./utils/checkSession";
import QRScan from "./screens/QRScan";

const Stack = createNativeStackNavigator();

const Routes = () => {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    (async () => {
      const loggedIn = await hasStoredLogin();
      setInitialRoute(loggedIn ? "Home" : "Login");
    })();
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#1b4332" />
      </View>
    );
  }

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistedStore}>
        <ToastProvider>
          <NavigationContainer>
            <ModalPopup />
            <Overlay />
            <Stack.Navigator
              initialRouteName={initialRoute}
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen name="Login" component={LoginCommon} />
              <Stack.Screen name="Home">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="Home"
                  >
                    <Home {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
              <Stack.Screen name="SunkaramettaBooking">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="SunkaramettaBooking"
                  >
                    <SunkaramettaBooking {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
              <Stack.Screen name="Profile">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="Profile"
                  >
                    <ProfileScreen {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
              <Stack.Screen name="MyBookings">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="MyBookings"
                  >
                    <Mybookings {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
              <Stack.Screen name="Contact">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="Contact"
                  >
                    <Contacts {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
              <Stack.Screen name="QRScan">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="QRScan"
                  >
                    <QRScan {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>

              {/* WebView rendered full-screen so it takes entire height */}
              <Stack.Screen
                name="WebViewScreen"
                component={WebViewScreen}
                options={{ animation: 'slide_from_right' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </ToastProvider>
      </PersistGate>
    </Provider>
  );
};

export default Routes;