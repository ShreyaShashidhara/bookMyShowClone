const configuredApiUrl = process.env.REACT_APP_API_URL;

if (!configuredApiUrl) {
  throw new Error(
    "REACT_APP_API_URL is not configured. Set it to your backend URL before building the frontend."
  );
}

export const API_BASE_URL = configuredApiUrl.replace(/\/+$/, "");

export const apiUrl = (path) =>
  `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
