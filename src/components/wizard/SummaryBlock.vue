<script setup lang="ts">
defineProps<{ title: string; rows: [label: string, value: string][] }>()
</script>

<template>
  <section class="flex flex-col gap-2">
    <h2 class="text-xs text-subtle uppercase">{{ title }}</h2>
    <dl
      class="grid grid-cols-[minmax(78px,max-content)_1fr] gap-x-6 rounded-lg border border-nickel bg-slate px-4 py-3 text-xs"
    >
      <template v-for="[label, value] in rows" :key="label">
        <dt class="text-subtle">{{ label }}</dt>
        <dd class="min-w-0 [overflow-wrap:anywhere]">{{ value }}</dd>
      </template>
    </dl>
  </section>
</template>