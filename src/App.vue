<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { AnimateUIProvider } from '@animate-ui/vue/provider'
import { Button } from '@animate-ui/vue/primitives/buttons/button'
import PlushieStage from './components/PlushieStage.vue'
import { createAudio } from './audio.js'
import { getPlushie, initialPlushie, plushies, readPreference, writePreference } from './plushies.js'

const selected = ref(initialPlushie(location.pathname, readPreference('pat-plushies:selected')))
const muted = ref(readPreference('pat-plushies:muted', 'false') === 'true')
const plushie = computed(() => getPlushie(selected.value))
const audio = createAudio(muted.value)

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

if (/^\/(0|[1-9]\d*)\/?$/.test(location.pathname)) {
  writePreference('pat-plushies:selected', selected.value)
  history.replaceState(history.state, '', '/' + location.search + location.hash)
}

onBeforeUnmount(() => audio.dispose())
</script>

<template>
  <AnimateUIProvider :tempo="0.9" reduced-motion="user">
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="/" aria-label="Pat Plushies home">
          <span class="brand-mark" aria-hidden="true">♡</span>
          <span>Pat Plushies<span class="brand-accent"> :3</span></span>
        </a>
        <Button type="button" class="sound-button" :tap-scale="0.95"
          :aria-pressed="muted" aria-label="Mute sound" @click="toggleSound">
          <svg v-if="muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6m0-6-5 6"/></svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>
          <span>{{ muted ? 'Sound off' : 'Sound on' }}</span>
        </Button>
      </header>
      <main>
        <PlushieStage :key="selected" :plushie="plushie" :audio="audio" />
        <section class="collection" aria-labelledby="collection-title">
          <div class="collection-heading">
            <h2 id="collection-title">Pick a plushie</h2>
            <span>{{ plushies.length }} friends</span>
          </div>
          <div class="plushie-grid" role="group" aria-label="Choose a plushie">
            <Button v-for="item in plushies" :key="item.id" type="button"
              :tap-scale="0.95" :class="['plushie-option', { 'is-selected': selected === item.id }]"
              :aria-pressed="selected === item.id" @click="select(item.id)">
              <span class="thumbnail">
                <img :src="item.image" alt="" width="56" height="56" draggable="false">
              </span>
              <span class="option-name">{{ item.name }}</span>
            </Button>
          </div>
        </section>
      </main>
      <footer><span>Blue Archive &amp; Sensei plushies · Fan project</span><a href="https://github.com/TNTKien/niyaniya-plushie" target="_blank" rel="noopener noreferrer">Source</a></footer>
    </div>
  </AnimateUIProvider>
</template>
