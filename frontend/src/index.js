import { installCurrencyTransport } from "./utils/currencyTransport";
// main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// import { AuthProvider } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/auth-context";
import App from "./App";
import axios from "axios";
import API_BASE_URL from "./api.js";
import { Chart as ChartJS } from "chart.js";
import { ThemeProvider } from "./context/ThemeContext";
import DialogHost from "./components/DialogHost";
import "./styles/GlobalDesignSystem.css";
import "./styles/UiKit.css";
import "./styles/Buttons.css";
import "./styles/SystemTheme.css";

// Poppins for all charts
ChartJS.defaults.font.family = "Poppins, sans-serif";

// Dynamically rewrite API URLs if REACT_APP_API_URL environment variable is provided
const apiUrl = process.env.REACT_APP_API_URL;
if (apiUrl) {
  const cleanApiUrl = apiUrl.replace(/\/$/, "");
  axios.interceptors.request.use(
    (config) => {
      if (config.url && config.url.includes(API_BASE_URL)) {
        config.url = config.url.replace(`${API_BASE_URL}`, cleanApiUrl);
      }
      return config;
    },
    (error) => Promise.reject(error)
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));

installCurrencyTransport().then(() => root.render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
        <DialogHost />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
));
