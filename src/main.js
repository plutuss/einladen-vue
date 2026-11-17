import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'

import { language, messages } from './locales'

document.documentElement.lang = language
document.title = messages.pageTitle

createApp(App).mount('#app')
