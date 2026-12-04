<script setup lang="ts">
import { RANGES, type Range } from '@/mock/analytics'

const range = defineModel<Range>({ required: true })
</script>

<template>
  <div class="flex gap-1 rounded-md border border-nickel p-1" role="group" aria-label="Date range">
    <button
      v-for="r in RANGES"
      :key="r"
      type="button"
      class="cursor-pointer rounded-[6px] px-3 py-1 text-sm font-medium transition-colors"
      :class="range === r ? 'bg-divider text-white' : 'text-text-2 hover:text-white'"
      :aria-pressed="range === r"
      @click="range = r"
    >
      {{ r }} days
    </button>
  </div>
</template>