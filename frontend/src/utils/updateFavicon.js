// The Restora brand favicon (public/favicon.ico etc.) is fixed.
// The restaurant's uploaded logo no longer replaces it; kept as a no-op so existing callers keep working.
export const updateFavicon = () => {};

export const notifySettingsUpdated = () => {
  window.dispatchEvent(new Event("restaurantSettingsUpdated"));
};
