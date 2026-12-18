import React, { useEffect, useRef, useState } from "react";
import { Slide, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FaExclamationTriangle, FaQuestionCircle } from "react-icons/fa";
import { FiCheck, FiAlertCircle, FiAlertTriangle, FiInfo, FiX } from "react-icons/fi";
import { subscribeDialogs } from "../utils/dialogs";
import { useTheme } from "../context/ThemeContext";
import "./DialogHost.css";
import "./ToastNotifications.css";

const ToastIcon = ({ type }) => {
  const Icon = { success: FiCheck, error: FiAlertCircle, warning: FiAlertTriangle }[type] || FiInfo;
  return <Icon aria-hidden="true" />;
};
const ToastCloseButton = ({ closeToast }) => (
  <button type="button" className="app-toast-close" onClick={closeToast} aria-label="Dismiss notification">
    <FiX aria-hidden="true" />
  </button>
);

/** Mounted once (index.js): global toast container + confirm/prompt modal. */
const DialogHost = () => {
  const { theme } = useTheme();
  const [queue, setQueue] = useState([]);
  const [value, setValue] = useState("");
  const inputRef = useRef(null);
  const current = queue[0];

  useEffect(() => subscribeDialogs((d) => setQueue((q) => [...q, d])), []);

  useEffect(() => {
    if (current?.kind === "prompt") {
      setValue(String(current.defaultValue ?? ""));
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [current]);

  const close = (result) => {
    if (!current) return;
    current.resolve(result);
    setQueue((q) => q.slice(1));
  };

  useEffect(() => {
    if (!current) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") close(current.kind === "prompt" ? null : false);
      if (e.key === "Enter" && current.kind === "confirm") close(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current]);

  const isPrompt = current?.kind === "prompt";

  return (
    <>
      <ToastContainer
        className="app-toast-container"
        toastClassName="app-toast"
        position="top-right"
        autoClose={4500}
        newestOnTop
        closeOnClick={false}
        pauseOnHover
        pauseOnFocusLoss
        transition={Slide}
        icon={ToastIcon}
        closeButton={ToastCloseButton}
        ariaLabel="Notifications"
        theme={theme === "dark" ? "dark" : "light"}
        limit={3}
      />
      {current && (
        <div className="dlg-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(isPrompt ? null : false)}>
          <div className="dlg-card" role="dialog" aria-modal="true" aria-label={current.title}>
            <span className={`dlg-icon dlg-${current.tone}`}>
              {current.tone === "danger" ? <FaExclamationTriangle /> : <FaQuestionCircle />}
            </span>
            <h5 className="dlg-title">{current.title}</h5>
            {current.message && <p className="dlg-text">{current.message}</p>}
            {isPrompt && (
              <div className="dlg-field">
                {current.label && <label>{current.label}</label>}
                <input
                  ref={inputRef}
                  className="form-control"
                  type={current.inputType}
                  value={value}
                  placeholder={current.placeholder}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && close(value)}
                />
              </div>
            )}
            <div className="dlg-actions">
              <button type="button" className="btn btn-outline-secondary" onClick={() => close(isPrompt ? null : false)}>
                {current.cancelText}
              </button>
              <button
                type="button"
                className={`btn ${current.tone === "danger" ? "btn-danger" : "btn-primary"}`}
                onClick={() => close(isPrompt ? value : true)}
                autoFocus={!isPrompt}
              >
                {current.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DialogHost;
