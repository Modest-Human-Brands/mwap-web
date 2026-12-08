<script setup lang="ts">
withDefaults(defineProps<{ name?: string }>(), { name: 'MWap' })
</script>

<template>
  <span class="inline-flex items-center gap-2">
    <span
      class="flex size-6 items-center justify-center rounded-sm bg-white text-xs font-semibold text-midnight"
      aria-hidden="true"
    >
      M
    </span>
    <span class="text-base font-medium text-white">{{ name }}</span>
  </span>
</template>