import { toast } from "react-toastify";

/**
 * Drop-in replacements for the browser's alert / confirm / prompt.
 *   notify("✅ Saved")                        -> toast (type guessed from the message)
 *   await confirmDialog("Delete this item?")  -> true / false
 *   await promptDialog({ title, label })      -> string | null
 * The modal UI lives in components/DialogHost.jsx (mounted once in index.js).
 */

const listeners = new Set();
export const subscribeDialogs = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const emit = (payload) => listeners.forEach((fn) => fn(payload));

const LEAD = /^\s*(✅|✔️?|❌|✖️?|⚠️?|ℹ️?|🚫|⛔|🎉)\s*/;

const guessType = (raw) => {
  const text = String(raw);
  if (/^\s*(✅|✔|🎉)/.test(text)) return "success";
  if (/^\s*(❌|✖|🚫|⛔)/.test(text)) return "error";
  if (/^\s*⚠/.test(text)) return "warning";
  if (/^\s*ℹ/.test(text)) return "info";
  if (/(fail|error|invalid|unable|cannot|can't|could not|denied|wrong|not found|required|missing|unauthor)/i.test(text)) return "error";
  if (/(success|saved|added|created|updated|deleted|removed|registered|marked|sent|completed|submitted)/i.test(text)) return "success";
  return "info";
};

export const notify = (message, type) => {
  const text = String(message ?? "").replace(LEAD, "");
  const kind = type || guessType(message);
  (toast[kind] || toast.info)(text);
};

export const confirmDialog = (options) => {
  const o = typeof options === "string" ? { message: options } : options || {};
  return new Promise((resolve) => {
    emit({
      kind: "confirm",
      title: o.title || "Are you sure?",
      message: o.message || "",
      confirmText: o.confirmText || "Confirm",
      cancelText: o.cancelText || "Cancel",
      tone: o.tone || (/delete|remove|clear|reject|cancel/i.test(`${o.title || ""} ${o.message || ""} ${o.confirmText || ""}`) ? "danger" : "primary"),
      resolve,
    });
  });
};

export const promptDialog = (options) => {
  const o = typeof options === "string" ? { label: options } : options || {};
  return new Promise((resolve) => {
    emit({
      kind: "prompt",
      title: o.title || "Enter a value",
      label: o.label || "",
      placeholder: o.placeholder || "",
      inputType: o.type || "text",
      defaultValue: o.defaultValue ?? "",
      confirmText: o.confirmText || "OK",
      cancelText: o.cancelText || "Cancel",
      tone: "primary",
      resolve,
    });
  });
};
