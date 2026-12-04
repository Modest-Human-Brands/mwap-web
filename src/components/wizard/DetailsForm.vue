<script setup lang="ts">
import { computed } from 'vue'
import IconDomain from '~icons/lucide/globe'
import IconHash from '~icons/lucide/hash'
import IconLink from '~icons/lucide/link'
import IconPlus from '~icons/lucide/plus'
import IconText from '~icons/lucide/align-left'
import IconX from '~icons/lucide/x'

import { rowInput } from '@/components/ui/field'
import UiRow from '@/components/ui/UiRow.vue'
import { config } from '@/config'
import SchemaForm from '@/components/wizard/SchemaForm.vue'
import type { JsonSchema } from '@/domain/schema'
import { MAX_DOMAINS, siteAddress, type DetailsErrors, type SiteDetails } from '@/domain/wizard'

const props = defineProps<{
  /** The template's `data` schema: the content fields are generated from it. */
  schema: JsonSchema
  details: SiteDetails
  errors: DetailsErrors
  /** Failing content fields, by path. */
  contentErrors: Record<string, string>
  /** The address of a published site cannot change. */
  slugLocked?: boolean
}>()
const emit = defineEmits<{
  name: [value: string]
  slug: [value: string]
  submit: []
}>()

const brandError = computed(
  () => props.errors.logoUrl ?? props.errors.fontFamily ?? props.errors.accent,
)

const autoAddress = computed(() =>
  config.siteDomain && props.details.slug ? siteAddress(props.details.slug) : '',
)
const suffix = computed(() => (config.siteDomain ? `.${config.siteDomain}` : ''))
</script>

<template>
  <form class="flex flex-col gap-3" novalidate @submit.prevent="emit('submit')">
    <fieldset class="flex flex-col">
      <legend class="mb-3 text-xs text-subtle">Site</legend>
      <UiRow label="Site name" for="name" :icon="IconText" :error="errors.name">
        <input
          id="name"
          :value="details.name"
          placeholder="Nova Marek"
          :class="rowInput(!!errors.name)"
          autocomplete="off"
          @input="emit('name', ($event.target as HTMLInputElement).value)"
        />
      </UiRow>
      <UiRow
        label="Site address"
        for="slug"
        :icon="IconLink"
        :error="errors.slug"
        :help="slugLocked ? 'The address cannot change once published.' : undefined"
      >
        <input
          id="slug"
          :value="details.slug"
          placeholder="nova-marek"
          :disabled="slugLocked"
          :class="rowInput(!!errors.slug)"
          autocomplete="off"
          @input="emit('slug', ($event.target as HTMLInputElement).value)"
        />
        <span v-if="suffix" class="shrink-0 pr-2 text-xs text-subtle">{{ suffix }}</span>
      </UiRow>
    </fieldset>

    <p v-if="brandError" role="alert" class="text-xs text-error">
      {{ brandError }} Fix it under Change branding.
    </p>

    <fieldset class="flex flex-col">
      <legend class="mb-3 text-xs text-subtle">Domains</legend>
      <p v-if="autoAddress" class="text-xs text-subtle">
        Always served at <span class="text-white">{{ autoAddress }}</span
        >.
      </p>
      <UiRow
        v-for="(_, i) in details.domains"
        :key="i"
        :label="`Domain ${i + 1}`"
        :for="`domain-${i}`"
        :icon="IconDomain"
      >
        <input
          :id="`domain-${i}`"
          v-model="details.domains[i]"
          placeholder="example.com"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :class="rowInput(!!errors.domains)"
        />
        <button
          type="button"
          class="shrink-0 cursor-pointer rounded p-2 text-text-2 hover:text-white"
          :aria-label="`Remove domain ${i + 1}`"
          @click="details.domains.splice(i, 1)"
        >
          <IconX class="size-4" />
        </button>
      </UiRow>
      <p v-if="errors.domains" role="alert" class="mt-2 text-xs text-error">{{ errors.domains }}</p>
      <button
        v-if="details.domains.length < MAX_DOMAINS"
        type="button"
        class="mt-2 flex cursor-pointer items-center gap-1.5 self-start text-sm text-vite hover:text-white"
        @click="details.domains.push('')"
      >
        <IconPlus class="size-4" /> Add your own domain
      </button>
      <p class="mt-2 text-xs text-subtle">
        Use a name such as example.com, without www. Point its DNS at the service so it can serve
        the site.
      </p>
    </fieldset>

    <fieldset class="flex flex-col">
      <legend class="mb-3 text-xs text-subtle">Analytics</legend>
      <UiRow label="Analytics ID" for="ga" :icon="IconHash" :error="errors.googleAnalyticsId">
        <input
          id="ga"
          v-model="details.googleAnalyticsId"
          placeholder="G-ABC123XYZ (optional)"
          autocomplete="off"
          :class="rowInput(!!errors.googleAnalyticsId)"
        />
      </UiRow>
    </fieldset>

    <p class="text-xs text-subtle">Page content</p>
    <SchemaForm
      :schema="schema"
      :data="details.data"
      :errors="contentErrors"
      @update:data="details.data = $event"
    />
    <button type="submit" class="hidden" aria-hidden="true" tabindex="-1" />
  </form>
</template>