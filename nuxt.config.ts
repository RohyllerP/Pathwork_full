export default defineNuxtConfig({
  typescript: {
    tsConfig: {
      compilerOptions: {
        types: ['node']
      }
    }
  },
  runtimeConfig: {
    FULL_API_TOKEN: process.env.FULL_API_TOKEN,
    public: {
      APP_MODE: process.env.NUXT_APP_MODE
    }
  },
  css: ['~/assets/css/main.css'],
})