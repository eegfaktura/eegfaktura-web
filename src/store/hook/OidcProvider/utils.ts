const isBrowser = typeof window !== "undefined";

export const rootUrl = isBrowser
  ? `${window.location.protocol}//${window.location.host}${window.location.host === 'localhost' ? ':' + window.location.port : ''}`
  : "";
