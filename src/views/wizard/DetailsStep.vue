<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'

import UiButton from '@/components/ui/UiButton.vue'
import ChangeBrandingLink from '@/components/wizard/ChangeBrandingLink.vue'
import DetailsForm from '@/components/wizard/DetailsForm.vue'
import SitePreview from '@/components/wizard/SitePreview.vue'
import WizardShell from '@/components/wizard/WizardShell.vue'
import type { JsonSchema } from '@/domain/schema'
import { buildBrand, buildData, siteAddress, templatePages } from '@/domain/wizard'
import { useWizardStore } from '@/stores/wizard'

const store = useWizardStore()
const router = useRouter()

if (!store.details) router.replace('/new')

const d = computed(() => store.details)
const tpl = computed(() => store.backendTemplate)

const fixCount = computed(
  () => Object.keys(store.errors).length + Object.keys(store.contentErrors).length,
)

// Once something failed, the count follows the typing, so the button comes back by itself.
watch(
  () => store.details,
  () => {
    if (fixCount.value) store.validate()
  },
  { deep: true },
)

function next() {
  if (store.validate()) router.push('/new/review')
}
</script>

<template>
  <WizardShell
    title="Site details"
    subtitle="Your site updates live as you type. Turn a section off to hide it."
    :dirty="store.dirty"
  >
    <DetailsForm
      v-if="d"
      :schema="(tpl?.schema ?? {}) as JsonSchema"
      :details="d"
      :errors="store.errors"
      :content-errors="store.contentErrors"
      @name="store.setName"
      @slug="store.setSlug"
      @submit="next"
    />

    <template #actions>
      <ChangeBrandingLink from="/new/details" />
    </template>

    <template #footer>
      <span class="text-xs text-text-2">{{
        fixCount
          ? `${fixCount} field${fixCount === 1 ? '' : 's'} to fix before you continue`
          : 'Draft kept while you edit'
      }}</span>
      <div class="flex items-center gap-3">
        <UiButton variant="ghost" class="border-0" @click="router.push('/new')">Back</UiButton>
        <UiButton :disabled="!!fixCount" @click="next">Review &amp; publish</UiButton>
      </div>
    </template>

    <template #preview>
      <SitePreview
        v-if="tpl && d"
        title="Live preview"
        :address="siteAddress(d.slug || 'your-site')"
        :template-id="tpl.id"
        :brand="buildBrand(tpl, d)"
        :data="buildData(tpl, d)"
        :pages="templatePages(tpl)"
      />
    </template>
  </WizardShell>
</template>