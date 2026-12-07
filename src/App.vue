<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AnimateUIProvider } from '@animate-ui/vue/provider'
import { Button } from '@animate-ui/vue/primitives/buttons/button'
import { CheckboxRoot, CheckboxIndicator } from '@animate-ui/vue/primitives/reka-ui/checkbox'
import { PopoverRoot, PopoverTrigger, PopoverPortal, PopoverContent } from '@animate-ui/vue/primitives/reka-ui/popover'
import {
  SelectRoot, SelectTrigger, SelectValue, SelectPortal, SelectContent,
  SelectViewport, SelectItem, SelectItemText, SelectItemIndicator,
} from '@animate-ui/vue/primitives/reka-ui/select'
import PlushieStage from './components/PlushieStage.vue'
import { createAudio } from './audio.js'
import { getPlushie, initialPlushie, plushies, readPreference, writePreference } from './plushies.js'

const selected = ref(initialPlushie(location.pathname, readPreference('pat-plushies:selected')))
const muted = ref(readPreference('pat-plushies:muted', 'false') === 'true')
const showCount = ref(readPreference('pat-plushies:show-count', 'true') !== 'false')
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(systemTheme.matches)
const savedTheme = readPreference('pat-plushies:theme', 'system')
const theme = ref(['light', 'dark', 'system'].includes(savedTheme) ? savedTheme : 'system')
const isDark = computed(() => theme.value === 'dark' || (theme.value === 'system' && systemDark.value))
const plushie = computed(() => getPlushie(selected.value))
const audio = createAudio(muted.value)
const shell = ref(null)
const picker = ref(null)
const settingsOpen = ref(false)
const themeMenuOpen = ref(false)
const themeOptions = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]
const fullscreen = ref(false)
const focusMode = ref(false)
const immersive = computed(() => fullscreen.value || focusMode.value)

watch(isDark, value => {
  document.documentElement.dataset.theme = value ? 'dark' : 'light'
}, { immediate: true })
watch(theme, value => writePreference('pat-plushies:theme', value))
watch(showCount, value => writePreference('pat-plushies:show-count', value))
watch(settingsOpen, open => { if (!open) themeMenuOpen.value = false })

function select(id) {
  if (selected.value === id) return
  audio.stopAll()
  selected.value = id
  writePreference('pat-plushies:selected', id)
}
function toggleSound() {
  muted.value = !muted.value
  audio.setMuted(muted.value)
  writePreference('pat-plushies:muted', muted.value)
}
function toggleTheme() {
  theme.value = isDark.value ? 'light' : 'dark'
}
function syncSystemTheme(event) {
  systemDark.value = event.matches
}
function syncFullscreen() {
  fullscreen.value = document.fullscreenElement === shell.value
}
async function toggleFullscreen() {
  if (fullscreen.value) {
    try { await document.exitFullscreen() } catch {}
    return
  }
  if (focusMode.value) {
    focusMode.value = false
    return
  }
  if (document.fullscreenEnabled && shell.value?.requestFullscreen) {
    try {
      await shell.value.requestFullscreen()
      return
    } catch {}
  }
  // Safari/mobile browsers may not support element fullscreen.
  focusMode.value = true
}
function onKeydown(event) {
  if (event.key === 'Escape' && !event.defaultPrevented && !settingsOpen.value) {
    focusMode.value = false
  }
}
function onSettingsInteractOutside(event) {
  // The animated select is portalled beside the popover to avoid clipping.
  // Treat its content as part of Settings, including keyboard focus changes.
  const target = event.detail?.originalEvent?.target ?? event.target
  if (themeMenuOpen.value || (target instanceof Element && target.closest('.settings-select-menu'))) {
    event.preventDefault()
  }
}

if (/^\/(0|[1-9]\d*)\/?$/.test(location.pathname)) {
  writePreference('pat-plushies:selected', selected.value)
  history.replaceState(history.state, '', '/' + location.search + location.hash)
}
onMounted(() => {
  systemTheme.addEventListener('change', syncSystemTheme)
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('keydown', onKeydown)
  const active = picker.value?.querySelector('[aria-pressed="true"]')
  if (active && picker.value) {
    const left = active.offsetLeft - (picker.value.clientWidth - active.offsetWidth) / 2
    picker.value.scrollLeft = Math.max(0, left)
  }
})
onBeforeUnmount(() => {
  systemTheme.removeEventListener('change', syncSystemTheme)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('keydown', onKeydown)
  audio.dispose()
})
</script>

<template>
  <AnimateUIProvider :tempo="0.9" reduced-motion="user">
    <main ref="shell" class="app-shell" :class="{ 'focus-mode': focusMode }">
      <div class="experience">
        <PlushieStage :key="selected" :plushie="plushie" :audio="audio" :show-count="showCount">
          <Button type="button" class="icon-button theme-button" :tap-scale="0.94"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            :title="isDark ? 'Light mode' : 'Dark mode'" @click="toggleTheme">
            <svg v-if="isDark" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.1A8.8 8.8 0 0 1 9.9 3.5 8.8 8.8 0 1 0 20.5 14.1Z"/></svg>
          </Button>
        </PlushieStage>
        <div class="toolbar">
          <div ref="picker" class="plushie-picker" role="group" aria-label="Choose a plushie">
            <Button v-for="item in plushies" :key="item.id" type="button"
              :tap-scale="0.94" :class="['avatar-button', { 'is-selected': selected === item.id }]"
              :aria-label="item.name" :aria-pressed="selected === item.id" :title="item.name"
              @click="select(item.id)">
              <span class="avatar"><img :src="item.image" alt="" width="48" height="48" draggable="false"></span>
              <span v-if="selected === item.id" class="selected-mark" aria-hidden="true">
                <svg viewBox="0 0 16 16"><path d="m4 8 2.5 2.5L12 5"/></svg>
              </span>
            </Button>
          </div>
          <div class="tools" role="group" aria-label="Playback and display controls">
            <PopoverRoot v-model:open="settingsOpen">
              <PopoverTrigger as-child>
                <Button type="button" class="icon-button settings-trigger" :tap-scale="0.94"
                  title="Settings" aria-label="Settings">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h8m4 0h4M4 17h4m4 0h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>
                </Button>
              </PopoverTrigger>
              <PopoverPortal :to="shell || 'body'">
                <PopoverContent class="settings-panel" side="top" align="end"
                  :side-offset="12" :collision-padding="10" aria-label="Settings"
                  @interact-outside="onSettingsInteractOutside">
                  <div class="settings-count">
                    <CheckboxRoot id="show-pat-count" v-model="showCount" class="settings-checkbox"
                      aria-labelledby="show-pat-count-label">
                      <CheckboxIndicator class="settings-checkbox-indicator">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>
                      </CheckboxIndicator>
                    </CheckboxRoot>
                    <label id="show-pat-count-label" for="show-pat-count">Show pat count</label>
                  </div>
                  <div class="theme-setting">
                    <span id="theme-label">Theme</span>
                    <SelectRoot v-model="theme" v-model:open="themeMenuOpen">
                      <SelectTrigger class="settings-select-trigger" aria-labelledby="theme-label">
                        <SelectValue placeholder="System" />
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                      </SelectTrigger>
                      <SelectPortal :to="shell || 'body'">
                        <SelectContent class="settings-select-menu" position="popper" side="bottom"
                          align="end" :side-offset="5" :collision-padding="10">
                          <SelectViewport class="settings-select-viewport">
                            <SelectItem v-for="option in themeOptions" :key="option.value"
                              :value="option.value" class="settings-select-item">
                              <SelectItemText>{{ option.label }}</SelectItemText>
                              <SelectItemIndicator class="settings-select-indicator">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>
                              </SelectItemIndicator>
                            </SelectItem>
                          </SelectViewport>
                        </SelectContent>
                      </SelectPortal>
                    </SelectRoot>
                  </div>
                </PopoverContent>
              </PopoverPortal>
            </PopoverRoot>
            <Button type="button" class="icon-button" :tap-scale="0.94"
              :aria-pressed="muted" :aria-label="muted ? 'Unmute sound' : 'Mute sound'"
              :title="muted ? 'Unmute' : 'Mute'" @click="toggleSound">
              <svg v-if="muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6"/></svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>
            </Button>
            <Button type="button" class="icon-button" :tap-scale="0.94"
              :aria-pressed="immersive" :aria-label="immersive ? 'Exit fullscreen' : 'Enter fullscreen'"
              :title="immersive ? 'Exit fullscreen' : 'Fullscreen'" @click="toggleFullscreen">
              <svg v-if="immersive" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6"/></svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>
            </Button>
          </div>
        </div>
        <footer>
          <span>Pat Plushies :3</span><span aria-hidden="true" class="separator">|</span>
          <span>Tap or drag to pat</span><span aria-hidden="true" class="separator">|</span>
          <a href="https://github.com/TNTKien/niyaniya-plushie" target="_blank" rel="noopener noreferrer">Source</a>
        </footer>
      </div>
    </main>
  </AnimateUIProvider>
</template>
