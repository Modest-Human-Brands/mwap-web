import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'

import App from './App.vue'
import { UNAUTHORIZED_EVENT } from './api/http'
import { clearAccess } from './domain/access'
import router from './router'
import './style.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// The service rejected the saved details: forget them and ask for them again.
window.addEventListener(UNAUTHORIZED_EVENT, () => {
  clearAccess()
  const { name, fullPath } = router.currentRoute.value
  if (name !== 'setup') void router.push({ name: 'setup', query: { next: fullPath } })
})

app.mount('#app')