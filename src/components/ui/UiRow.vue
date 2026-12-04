<script setup lang="ts">
import type { Component } from 'vue'

/** The design's form row: icon and label on the left, the control on the right, a line below. */
defineProps<{
  label: string
  for?: string
  icon: Component
  /** Short word beside the label, e.g. "optional". */
  hint?: string
  error?: string
  /** A longer note under the row. */
  help?: string
  /** The control is taller than one line: the label stays at the top. */
  multiline?: boolean
}>()
</script>

<template>
  <div class="flex min-w-0 flex-col">
    <div
      class="flex min-h-10 gap-2 border-b border-white/10 py-0.5"
      :class="multiline ? 'items-start' : 'items-center'"
    >
      <div class="flex w-42 shrink-0 items-center gap-2" :class="multiline && 'py-2'">
        <component :is="icon" class="size-4 shrink-0 opacity-60" aria-hidden="true" />
        <div class="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
          <label :for="$props.for" class="truncate text-sm text-text-2">{{ label }}</label>
          <span v-if="hint" class="text-xs text-subtle">{{ hint }}</span>
        </div>
      </div>
      <div class="flex min-w-0 flex-1 items-center gap-2"><slot /></div>
    </div>
    <p v-if="error" role="alert" class="mt-3 text-xs text-error">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-subtle">{{ help }}</p>
  </div>
</template>