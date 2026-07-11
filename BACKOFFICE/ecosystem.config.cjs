module.exports = {
  apps: [
    {
      name: "COS-BACKOFFICE",
      cwd: "/home/COS/BACKOFFICE",
      script: "node_modules/vite/bin/vite.js",
      args: "--host 0.0.0.0 --port 50574 --strictPort",
      interpreter: "node",
      watch: [
        "/home/COS/BACKOFFICE"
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
