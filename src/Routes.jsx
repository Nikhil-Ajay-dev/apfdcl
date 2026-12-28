import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ToastProvider } from "react-native-sprinkle-toast";
import { NavigationContainer } from "@react-navigation/native";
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

const Stack = createNativeStackNavigator();

const Routes = () => {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistedStore}>
        <ToastProvider>
          <NavigationContainer>
            <ModalPopup />
            <Overlay />
            <Stack.Navigator
              initialRouteName="Home"
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen name="Login" component={LoginCommon} />
              {/* <Stack.Screen name="HomePage" component={HomePage} /> */}
              {/* <Stack.Screen name="Home" component={Home} /> */}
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

              {/* Sunkarametta booking wrapped in SiteLayout */}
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
            </Stack.Navigator>
          </NavigationContainer>
        </ToastProvider>
      </PersistGate>
    </Provider>
  );
};

export default Routes;