import axios from "axios";
import { Alert } from "react-native";
import { store } from "../reducers/allReducers";
import { useDispatch } from "react-redux";
import { hideLoader, hideMessage, showLoader, showMessage } from "../actions";
import { Toast } from "react-native-sprinkle-toast";
import { Platform, ToastAndroid } from "react-native";


export const base_url = "https://swapi.dev.nidhi.apcfss.in/apfdcl/";
export const IMG_UPLOAD_URL =
  "https://swapi.dev.nidhi.apcfss.in/socialwelfaredms/user-defined-path/file-upload/";
export const IMG_DOWNLOAD_URL =
  "https://swapi.dev.nidhi.apcfss.in/socialwelfaredms/user-defined-path/file-download/";

const state = store.getState();
const accessToken = state.LoginReducer.token;

const STATIC_TOKEN =
  "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiIwMDgxIiwiaWF0IjoxNzk4NjM0NzMxNTI0LCJyb2xlIjoyLCJyb2xlTmFtZSI6IkVjby1Ub3VyaXNtIFRpY2tldGluZyIsInV1aWQiOiI4NDkxN2E1My1jZGI3LTRkMWEtOTlkMC1kMzFlZGZkYTRhOTYiLCJnZW5lcmF0ZWRUb2tlblVybCI6Imh0dHA6Ly9zd2FwaS5kZXYubmlkaGkuYXBjZnNzLmluL2FwZmRjbC8iLCJleHAiOjE3OTg2MzY1MzF9.FbMupO6iUGNsA6hYonb9kqcmGVRESviURSnsREAsWCULwSef0A9J5atHgc9eJ_9-dCXLwut_iOHqcZzyH1hQzA";

export const myAxios = axios.create({
  baseURL: base_url,
  headers: {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  },
});

console.log("teee",accessToken)

export const myAxiosLogin = axios.create({
  baseURL: base_url,
  headers: {},
});

// myAxios.interceptors.request.use(
//   (config) => {
//     const state = store.getState();
//     const accessToken = state.LoginReducer.token;
//     if (accessToken) {
//       config.headers["Authorization"] = `Bearer ${accessToken}`;
//     }

//     return config;
//   },
//   (error) => {
//     return Promise.reject(error);
//   },
// );

const getCurrentTimestamp = () => {
  const now = new Date();

  // This MAY or MAY NOT respect the timezone in React Native
  // It depends on the JavaScript engine (Hermes, JSC, V8)
  const date = now.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
  const time = now.toLocaleTimeString("en-US", {
    timeZone: "Asia/Kolkata",
    hour12: true,
  });

  return `${date} ${time}`;
};

const ToastFunc = (msg, type) => {
  const toastType =
    type.toUpperCase() === "FAILURE" ? "error" : type.toLowerCase();

  Toast.show({
    message: msg,
    type: toastType, // 'success', 'error', 'info', 'warning', or 'simple'
  });
};


export const showToast = (msg) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  } else {
    Alert.alert("", msg);
  }
};

export const commonAPICall = async (url, values, get_post, dispatch) => {
  let msg = null;
  let msgType = null;
  let responseStatus = null;
  let response = null;
  let data = null;

  dispatch(showLoader("Loading, Please Wait....."));

  try {
    if (
      get_post !== undefined &&
      get_post !== "undefined" &&
      get_post !== null &&
      get_post !== "null" &&
      get_post.toUpperCase() === "POST"
    ) {
      response = await myAxios.post(url, values);
    } else {
      response = await myAxios.get(url, values);
    }

    responseStatus = response.status ?? "unknown status";

    msg =
      response.data.message !== undefined &&
      response.data.message !== null
        ? response.data.message
        : "Operation completed successfully.";

    msgType = "success";
    data = response.data != null ? response.data : null;

  } catch (error) {
    msgType = "failure";

    if (error.response) {
      msg =
        error.response.data?.message === ""
          ? ""
          : error.response.data?.message
            ? `${error.response.data.message} (${error.response.data.status})`
            : "An error occurred";

      responseStatus = error.response.status;

    } else {
      msg = `An unexpected error occurred: ${error.message}`;
      responseStatus = 9999;
    }
  }

  // Show native toast / alert
  if ((msg || "").trim() !== "") {
    dispatch(
      showMessage(
        msg + " [" + getCurrentTimestamp() + "]",
        msgType
      )
    );

    showToast(msg);
  }

  // Hide loader
  dispatch(hideLoader());

  return { data, status: responseStatus };
};

const showNativeMessage = (msg, type) => {
  if (type?.toUpperCase() === "SUCCESS") {
    Alert.alert("Success", msg);
    return;
  } else if (type?.toUpperCase() === "FAILURE") {
    Alert.alert("Error", msg);
    return;
  } else {
    Alert.alert("Info", msg);
    return;
  }
};

export const CONTEXT_NAME = "Andhra Pradesh Forest Development Corporation Limited";
export const CONTEXT_HEADING = "Andhra Pradesh Forest Development Corporation Limited";
export const BASE_SERVER_URL = "https://forests.ap.gov.in/uploads/";
export const ACC_YEAR = new Date().getFullYear().toString();
export const LOGIN_END_POINT = "/api/open/login";
export const GENERATE_CAPTCHA = "/api/open/generate-captcha";
export const SERVICE_AUTH_END_POINT = "/api/open/validateToken";
export const LOGOUT_END_POINT = "/api/user/logout";
export const LOGOUT_ALL_END_POINT = "/api/user/logoutall";
export const LOGOUT_ALL_EXCEPT_THIS_END_POINT =
  "/api/user/logoutexceptcurrentsession";
export const CHANGE_PASSWORD = "/api/auth/changepassword";
export const UpdateProfile = "/api/auth/UpdateProfile";
export const EMPLOYEEREGOTP =
  "/api/open/digital-labour-chowk/generate-otp?mobileNumber=";
export const EMPLOYEEREG = "/api/open/digital-labour-chowk/register";
export const BASICPROFILE = "/api/user/digital-labour-chowk/updateBasicInfo";
export const GETSKILLS = "api/user/digital-labour-chowk/skillInfo";
export const GETDISTSAPP = "/api/user/v1/districts";
export const GETMANDALSAPP = "/api/user/v1/mandals?distCode=";
export const GETVILLAGESAPP = "/api/user/v1/villages";
export const DIGITALLABOURCHOWKDETAILS =
  
  "/api/user/digitalLabourChowkRegDetails";
export const EMPLOYERJOBPOST =
  
  "/api/user/digital-labour-chowk/createJobPosting";
export const JOBSEARCH = "/api/user/digitalLabourChowkJobPostings/search";
export const JOBAPPLY = "/api/user/digital-labour-chowk/applyJob";
export const FINDWORKER = "/api/user/digitalLabourChowkRegDetails";
export const MYJOBSOFWORKER = "/api/user/digitalLabourChowkJobPostings";
export const GEOTAGGINGPOST = "/api/user/createGeoTagging";
export const GEOTAGGINGGET = "/api/user/geo-tagging-details";
export const FRSREGISTRATION = "/api/user/createEmployeeRegistration";


// worker reg api

export const GET_DISTRICTS = "/api/open/new-villages"; // Note: This seems to be for villages, you may need a dedicated districts API
export const GET_MANDALS = "api/open/mandals?";
export const GET_VILLAGES = "/api/open/new-villages";

// Aadhaar Verification APIs
export const GENERATE_AADHAAR_OTP = "api/open/generateOtp";
export const VERIFY_AADHAAR_OTP = "api/open/ekycOtp";

// Worker Registration API
export const WORKER_REGISTRATION = "/api/worker/worker-registration";
export const AADHAAR_OTP = "api/open/generateOtp";
export const GET_STATES_API = "/api/open/states";
export const CASTE_API = "api/worker/api/open/castesubcaste";
export const BANK_DETAILS = "/api/worker/api/open/rbibanks";
export const GET_DISTRICT_REPORT = "api/open/listofdistricts"
export const GET_VILLAGESs = "/api/open/new-villages";
export const WORKER_REG_API = "/api/worker/worker-registration";
export const PAYMENT_API = "/api/open/create-payment";

export const TicketBookingDetails = "api/user/spotbookingdetails"
export const TicketBookingEntryDetails = "api/user/ticketbookingdetails"
export const REPRINT = "api/user/ticketPrintDetails?"

export const AVIALBILETICKETS = "api/open/sunkaramitta/slots/list?";
export const SENDOTP = "api/open/sunkaramitta/booking/send-otp";
export const SUNKARAMETTAVERIFYOTP = "api/open/sunkaramitta/booking/verify-otp";
export const CREATESUNKARAMETTABOOKING = "api/open/sunkaramitta/booking/create";
export const SUNKARAMETTAPAYMENT = "api/open/sunkaramitta/booking/payment";
export const SUNKARAMETTA_PAYMENT_CALLBACK_URL =
  "https://swapi.dev.nidhi.apcfss.in/apfdcl/api/open/sunkaramitta/booking/payment/callback";
export const SUCCESSFULPAYMENT = "api/user/sunkaramitta/reports/successful-payments?";
export const BOOKINGIDS = "api/open/sunkaramitta/reports/booking-numbers";
export const FORTNIGHTDIARYDRILLREPORT = "api/user/v1/fortnightDiaryDetailsReport";
export const VERIFYQR = "api/user/sunkaramitta/ticket/verify";
export const FEEDBACKFORM = "api/open/createPublicFeedback";
export const PUBLICFEEDBACKREPORT = "api/user/publicFeedbackReport";
export const SUNKARAMETTATICKETDETAILS =
  "api/user/sunkaramitta/booking/full-details?bookingNumber=";
  export const MYBOOKINGS = "/api/open/sunkaramitta/booking/full-details?mobileNumber="
  export const SUBMIT_FEEDBACK = "/api/open/submitfeedback"





