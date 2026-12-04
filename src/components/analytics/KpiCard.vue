<script setup lang="ts">
import type { Kpi } from '@/mock/analytics'

defineProps<{ kpi: Kpi; comparison?: string; large?: boolean }>()
const fmt = new Intl.NumberFormat('en-US')
</script>

<template>
  <div
    class="flex flex-col border border-nickel"
    :class="large ? 'gap-1 rounded-lg p-5' : 'gap-0.5 rounded-md p-3'"
  >
    <p class="text-text-2" :class="large ? 'text-sm' : 'text-xs'">{{ kpi.label }}</p>
    <p class="font-medium" :class="large ? 'text-2xl' : 'text-lg'">{{ fmt.format(kpi.value) }}</p>
    <p class="text-xs text-success-text">
      +{{ kpi.delta }}{{ kpi.unit }}{{ comparison ? ` ${comparison}` : '' }}
    </p>
  </div>
</template>