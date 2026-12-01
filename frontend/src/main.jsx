import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import "./styles/index.css";
import App from "./app/App.jsx";
import { store } from "./app/store";
import AuthSessionListener from "./features/auth/state/AuthSessionListener";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AuthSessionListener>
          <App />
        </AuthSessionListener>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
