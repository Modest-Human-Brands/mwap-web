<script setup lang="ts">
import { headerPill } from './headerPill'

/** `from` is the screen the Brand page returns to. */
defineProps<{ from: string }>()
</script>

<template>
  <RouterLink :to="{ name: 'brand', query: { from } }" :class="headerPill"
    >Change branding</RouterLink
  >
</template>