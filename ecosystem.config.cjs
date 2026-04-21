// PM2 ecosystem — commité sans secrets.
// Les valeurs sensibles viennent du .env (gitignored) chargé via dotenv.
try { require('dotenv').config({ path: __dirname + '/.env' }) } catch (_) {}

module.exports = {
  apps: [
    {
      name: 'hl_bot_front',
      script: '.output/server/index.mjs',
      cwd: __dirname,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        NUXT_PUBLIC_API_BASE: process.env.NUXT_PUBLIC_API_BASE,
      },
    },
  ],
}
