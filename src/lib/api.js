// Axios set up once: adds the login token and turns errors into readable messages.
import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

export const getToken = () => localStorage.getItem('token');
export const setToken = (token) => (token ? localStorage.setItem('token', token) : localStorage.removeItem('token'));

api.interceptors.request.use((config) => {
  if (getToken()) config.headers.Authorization = `Bearer ${getToken()}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    let data = error.response?.data;
    // File downloads ask for a blob, so their error message arrives as a blob too
    if (data instanceof Blob) data = await data.text().then(JSON.parse).catch(() => null);

    // Login expired: go back to the login page
    if (error.response?.status === 401 && getToken()) {
      setToken(null);
      window.location.assign('/login');
    }
    throw new Error(data?.error || 'Cannot reach the server');
  }
);

export async function saveDownload(request, fileName) {
  const { data } = await request;
  const url = URL.createObjectURL(data);
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
