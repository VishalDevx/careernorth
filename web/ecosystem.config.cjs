module.exports = {
  apps: [
    {
      name: "careernorth-web",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      instances: 1,
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        AUTH_TRUST_HOST: "true",
      },
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
  ],
};
