export const GOOGLE_MAPS_API_KEY =
  process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "";

export const GOOGLE_MAPS_AUTH_FAILURE_EVENT = "google-maps-auth-failure";

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

if (typeof window !== "undefined") {
  const previousAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    try {
      previousAuthFailure?.();
    } finally {
      window.dispatchEvent(new Event(GOOGLE_MAPS_AUTH_FAILURE_EVENT));
    }
  };
}

export const getGoogleMapsLink = (location: {
  latitude: number;
  longitude: number;
}) =>
  `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;

export const getOpenStreetMapEmbedUrl = (location: {
  latitude: number;
  longitude: number;
}) => {
  const latitude = Math.max(-90, Math.min(90, location.latitude));
  const longitude = Math.max(-180, Math.min(180, location.longitude));
  const latitudeDelta = 0.01;
  const longitudeDelta = 0.01;
  const south = Math.max(-90, latitude - latitudeDelta);
  const north = Math.min(90, latitude + latitudeDelta);
  const west = Math.max(-180, longitude - longitudeDelta);
  const east = Math.min(180, longitude + longitudeDelta);

  return `https://www.openstreetmap.org/export/embed.html?bbox=${west}%2C${south}%2C${east}%2C${north}&layer=mapnik&marker=${latitude}%2C${longitude}`;
};
