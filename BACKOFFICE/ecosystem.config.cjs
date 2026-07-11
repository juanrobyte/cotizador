module.exports = {
  apps: [
    {
      name: "cotizador-backoffice",
      cwd: "/home/dvill/cotizador/BACKOFFICE",
      script: "node_modules/vite/bin/vite.js",
      args: "--host 0.0.0.0 --port 50576 --strictPort",
      interpreter: "node",
      watch: [
        "/home/dvill/cotizador/BACKOFFICE"
      ],
      ignore_watch: [
        "node_modules",
        "dist",
        ".git"
      ],
      env: {
        NODE_ENV: "development"
      }
    }
  ]
};
