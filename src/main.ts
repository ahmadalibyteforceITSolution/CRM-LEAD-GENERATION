import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './style.css';
import { initTheme } from './utils/theme';

initTheme();

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.mount('#app');
