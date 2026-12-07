<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { SlidingNumber } from '@animate-ui/vue/primitives/texts/sliding-number'
import { mountPatEngine } from '../pat-engine.js'

const props = defineProps({
  plushie: { type: Object, required: true },
  audio: { type: Object, required: true },
  showCount: { type: Boolean, default: true },
})
const button = ref(null)
const figure = ref(null)
const body = ref(null)
const hand = ref(null)
const sprite = ref(null)
const count = ref(0)
let cleanup

onMounted(() => {
  cleanup = mountPatEngine({
    plushieId: props.plushie.id,
    patBtn: button.value,
    poseTarget: figure.value,
    plushieBody: body.value,
    patHand: hand.value,
    patHandSprite: sprite.value,
    onCount: value => { count.value = value },
    audio: props.audio,
  })
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <section class="play-area" :aria-label="'Pat ' + plushie.name">
    <button id="pat-btn" ref="button" class="plushie-btn" type="button"
      :aria-label="'Pat or rub ' + plushie.name">
      <span ref="figure" class="plushie-figure">
        <span ref="body" class="plushie-body">
          <img class="plushie-img" :src="plushie.image" :alt="plushie.name + ' plushie'"
            width="560" height="560" fetchpriority="high" draggable="false">
        </span>
        <span ref="hand" class="pat-hand" aria-hidden="true">
          <img ref="sprite" class="pat-hand-sprite" src="/assets/petpet-hand.png"
            alt="" width="560" height="112" draggable="false">
        </span>
      </span>
    </button>
    <div class="stage-caption">
      <h1>{{ plushie.name }}</h1>
      <div v-if="showCount" class="pat-result">
        <output class="counter-value" for="pat-btn" :aria-label="count + ' pats'">
          <SlidingNumber :number="count" thousand-separator="," :initially-stable="true" />
        </output>
        <span>{{ count === 1 ? 'pat' : 'pats' }}</span>
      </div>
    </div>
    <slot />
  </section>
</template>
