import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { plushieDiscoveryPlugin } from './scripts/discover-plushies.js'

export default defineConfig({ plugins: [vue(), plushieDiscoveryPlugin()] })
