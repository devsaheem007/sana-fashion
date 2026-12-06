import axios from 'axios';

// withCredentials lets the browser send the HTTP-only login cookie.
// The cookie itself can never be read by JavaScript, which is what protects it from XSS theft.
export const api = axios.create({ baseURL: '/api', withCredentials: true });

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

export const money = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`;

// Product images are either local files in /public (sample data) or uploaded files served by the API.
export const img = (src) => src || '/editorial/about.svg';

export const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const finalPrice = (p) => (p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price);
export const discountPct = (p) => (p.discountPrice && p.discountPrice < p.price ? Math.round((1 - p.discountPrice / p.price) * 100) : 0);
