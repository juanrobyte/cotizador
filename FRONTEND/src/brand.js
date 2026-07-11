const svg = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#7f1d1d"/>
      <stop offset="1" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <rect width="320" height="120" rx="34" fill="#fff7ed"/>
  <rect x="24" y="24" width="72" height="72" rx="22" fill="url(#g)"/>
  <text x="60" y="70" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="900" fill="#fff7ed">TM</text>
  <text x="116" y="72" font-family="Arial, sans-serif" font-size="36" font-weight="900" fill="#1f102a">Tu Marca</text>
</svg>`);

export const brandMark = `data:image/svg+xml;charset=utf-8,${svg}`;
export default brandMark;
