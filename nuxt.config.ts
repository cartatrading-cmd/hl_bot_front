// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  devtools: { enabled: true },
  srcDir: 'app/',
  ssr: false,

  app: {
    head: {
      script: [{ src: 'https://cdn.tailwindcss.com' }],
    },
  },

  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:8000/api', // surchargé par NUXT_PUBLIC_API_BASE en prod
      reverbKey: 'hl_bot_key',
      reverbHost: 'localhost',
      reverbPort: '8080',
      reverbScheme: 'http',
    },
  },
})
