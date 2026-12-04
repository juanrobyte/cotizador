// Public HTTPS ports are terminated by Apache; application ports stay local.
module.exports = {
  apps: [
    {
      name: "cotizador-backend",
      cwd: `${__dirname}/BACKEND`,
      script: "app.js",
      env: { HOST: "127.0.0.1", PORT: "19345" },
    },
    {
      name: "cotizador-frontend",
      cwd: `${__dirname}/FRONTEND`,
      script: "/usr/bin/npm",
      args: "run dev -- --host 127.0.0.1 --port 51575 --strictPort",
      env: { API_PROXY_TARGET: "http://127.0.0.1:19345" },
    },
    {
      name: "cotizador-backoffice",
      cwd: `${__dirname}/BACKOFFICE`,
      script: "/usr/bin/npm",
      args: "run dev -- --host 127.0.0.1 --port 51576 --strictPort",
    },
  ],
};
