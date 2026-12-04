<script setup lang="ts">
defineProps<{ title: string; rows: [string, number][]; suffix?: string; large?: boolean }>()
const fmt = new Intl.NumberFormat('en-US')
</script>

<template>
  <section
    class="flex flex-col rounded-lg border border-nickel"
    :class="large ? 'gap-3 p-5' : 'gap-2 p-3'"
  >
    <h3 class="text-sm font-medium">{{ title }}</h3>
    <ul class="flex flex-col gap-2 text-sm">
      <li v-for="[name, value] in rows" :key="name" class="flex justify-between">
        <span class="text-text-2">{{ name }}</span>
        <span>{{ fmt.format(value) }}{{ suffix }}</span>
      </li>
    </ul>
  </section>
</template>