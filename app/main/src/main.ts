import { devtools } from '@vue/devtools'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/app.css'

import App from './App.vue'
import { applyLook } from './look'

if (import.meta.env.DEV) {
	devtools.connect('http://localhost', 8098)
}

const pinia = createPinia();
const app = createApp(App)

app.use(pinia);

window.addEventListener('focus', applyLook);
applyLook()
	.catch((e) => console.error('look: could not load', e))
	.finally(() => app.mount('#app'));
