import React from 'react'
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ToastProvider } from "react-native-sprinkle-toast";
import { NavigationContainer } from "@react-navigation/native";
import ModalPopup from './sitelayout/ModalPopup';
import Overlay from './sitelayout/Overlay';
import { persistedStore, store } from "./reducers/allReducers";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginCommon from './screens/LoginCommon';
import Home from './screens/Home';
import SiteLayout from './sitelayout/SiteLayout';
import TicketBooking from './Bluetooth/TicketBooking';
// import TicketBooking from './screens/TicketBooking';

const Stack = createNativeStackNavigator();
const Routes = () => {
  return (
    <>
     <Provider store={store}>
      <PersistGate loading={null} persistor={persistedStore}>
        <ToastProvider>
          <NavigationContainer>
            <ModalPopup />
            <Overlay />
            <Stack.Navigator
              initialRouteName="Login"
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
              <Stack.Screen name="TicketBooking">
                {(props) => (
                  <SiteLayout
                    navigation={props.navigation}
                    currentScreenName="TicketBooking"
                  >
                    <TicketBooking {...props} />
                  </SiteLayout>
                )}
              </Stack.Screen>
            </Stack.Navigator>
          </NavigationContainer>
        </ToastProvider>
      </PersistGate>
    </Provider>

      
    </>
  )
}

export default Routes
