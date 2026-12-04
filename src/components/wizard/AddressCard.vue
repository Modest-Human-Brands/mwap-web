<script setup lang="ts">
import IconLink from '~icons/lucide/link'

defineProps<{ address: string; meta: string }>()
</script>

<template>
  <div class="flex items-center gap-3 rounded-lg border border-nickel bg-slate p-3">
    <span class="flex size-10 items-center justify-center rounded-md bg-divider">
      <IconLink class="size-6" />
    </span>
    <div class="flex min-w-0 flex-col gap-0.5">
      <p class="truncate text-sm font-medium">{{ address }}</p>
      <p class="text-xs text-subtle">{{ meta }}</p>
    </div>
  </div>
</template>