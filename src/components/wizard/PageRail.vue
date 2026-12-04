<script setup lang="ts">
import { pageLabel } from '@/domain/pages'

defineProps<{
  pages: string[]
  /** Full-height thumbnails for the detail screen; the default is the small floating switcher. */
  large?: boolean
}>()
const page = defineModel<string>({ required: true })
</script>

<template>
  <nav
    class="flex flex-col items-center"
    :class="large ? 'gap-4' : 'gap-1.5 rounded-lg border border-nickel bg-slate p-2'"
    aria-label="Pages"
  >
    <template v-for="(key, i) in pages" :key="key">
      <span v-if="i && !large" class="h-4 w-0.5 rounded-full bg-divider" aria-hidden="true" />
      <button
        type="button"
        class="group flex cursor-pointer flex-col items-center rounded-sm"
        :class="large ? 'gap-2' : 'min-w-14 gap-1'"
        :aria-pressed="page === key"
        :aria-label="pageLabel(key)"
        @click="page = key"
      >
        <span
          v-if="large"
          class="flex h-[156px] w-[120px] flex-col rounded-sm border-2 bg-white p-3 transition-colors"
          :class="page === key ? 'border-electric' : 'border-transparent group-hover:border-nickel'"
          aria-hidden="true"
        >
          <i class="h-1.5 bg-stroke" />
          <i class="mt-1.5 h-1 bg-black/7" />
          <i class="mt-1.5 h-1 bg-black/7" />
          <i class="mt-1.5 h-1 w-2/3 bg-black/7" />
        </span>
        <span
          v-else
          class="flex h-11 w-8 flex-col gap-1 rounded-sm border-2 bg-white p-0.5 transition-opacity"
          :class="
            page === key ? 'border-electric' : 'border-nickel opacity-60 group-hover:opacity-100'
          "
          aria-hidden="true"
        >
          <i class="h-0.5 w-3.5 bg-electric" />
          <i class="h-0.5 bg-stroke" />
          <i class="h-0.5 w-4.5 bg-stroke" />
          <i class="h-0.5 bg-stroke" />
        </span>
        <span
          class="max-w-24 truncate text-xs font-medium"
          :class="
            large
              ? 'text-text-2'
              : ['font-mono tracking-widest', page === key ? 'text-white' : 'text-subtle']
          "
          >{{ pageLabel(key) }}</span
        >
      </button>
    </template>
  </nav>
</template>