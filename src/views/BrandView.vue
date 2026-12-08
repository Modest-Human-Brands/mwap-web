<script setup lang="ts">
import { Form, useForm } from 'notform'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import IconAddress from '~icons/lucide/map-pin'
import IconBank from '~icons/lucide/landmark'
import IconBuilding from '~icons/lucide/building'
import IconCalendar from '~icons/lucide/calendar'
import IconCheck from '~icons/lucide/check'
import IconChevron from '~icons/lucide/chevron-right'
import IconDown from '~icons/lucide/chevron-down'
import IconFont from '~icons/lucide/type'
import IconHash from '~icons/lucide/hash'
import IconLink from '~icons/lucide/link'
import IconLogo from '~icons/lucide/image'
import IconMail from '~icons/lucide/mail'
import IconPalette from '~icons/lucide/palette'
import IconPhone from '~icons/lucide/phone'
import IconTag from '~icons/lucide/tag'
import IconUser from '~icons/lucide/user'

import FontDialog from '@/components/brand/FontDialog.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { rowInput, smallButton } from '@/components/ui/field'
import UiRow from '@/components/ui/UiRow.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import SitePreview from '@/components/wizard/SitePreview.vue'
import WizardShell from '@/components/wizard/WizardShell.vue'
import { loadFont } from '@/composables/useFontLoader'
import {
  bankSummary,
  contactSummary,
  ENTITY_TYPES,
  FALLBACK_FONT,
  normalizeHex,
  siteBrand,
  SOCIAL_KEYS,
  socialsSummary,
  TRADE_RELATIONSHIPS,
  type BrandErrors,
  type OrgBrand,
  validateBrand,
} from '@/domain/brand'
import { errorsByPath, schemaFrom } from '@/domain/forms'
import { siteAddress, templatePages } from '@/domain/wizard'
import { useBrandStore } from '@/stores/brand'
import { useWizardStore } from '@/stores/wizard'

const route = useRoute()
const router = useRouter()
const store = useBrandStore()
const wizard = useWizardStore()

const clone = (b: OrgBrand) => JSON.parse(JSON.stringify(b)) as OrgBrand
/** Where "Save & continue" and Close go: the screen that sent the user here, if it is one of ours. */
const from = computed(() => {
  const f = typeof route.query.from === 'string' ? route.query.from : ''
  return f.startsWith('/') && !f.startsWith('//') ? f : '/'
})

const form = useForm({
  schema: schemaFrom<OrgBrand>((b) => validateBrand(b)),
  initialValues: clone(store.brand),
})
const draft = computed(() => form.values as OrgBrand)
const dirty = computed(() => form.isDirty)
const errors = computed(() => errorsByPath(form.errors) as BrandErrors)
const open = ref<Record<'bank' | 'contact' | 'socials', boolean>>({
  bank: false,
  contact: false,
  socials: false,
})
const dialog = ref<'font' | 'unavailable' | null>(null)
const pendingFont = ref('')

onMounted(() => {
  void store.migrate()
  void wizard.loadCatalog()
})
// A brand carried over from an existing site arrives after load: show it unless the user already typed.
watch(
  () => store.brand,
  (b) => {
    if (dirty.value) return
    form.reset(clone(b))
  },
)

const entityOptions = [
  { value: '', label: 'Not set' },
  ...ENTITY_TYPES.map((v) => ({ value: v as string, label: v })),
]
const relationshipOptions = [
  { value: '', label: 'Not set' },
  ...TRADE_RELATIONSHIPS.map((v) => ({ value: v as string, label: v })),
]
const SOCIAL_LABEL: Record<(typeof SOCIAL_KEYS)[number], string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
}

const logoName = computed(() => {
  const url = draft.value.logoUrl.trim()
  if (!url) return 'No logo'
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() ?? url)
  } catch {
    return url
  }
})
const logoBroken = ref(false)
watch(
  () => draft.value.logoUrl,
  () => (logoBroken.value = false),
)

/** The logo link field shows when there is no logo yet, when Replace was pressed, or on an error. */
const replacing = ref(false)
const showLogoField = computed(
  () => replacing.value || !draft.value.logoUrl.trim() || !!errors.value.logoUrl,
)
const COLOURS = [
  { key: 'primary', label: 'Primary' },
  { key: 'accent', label: 'Accent' },
] as const
const GROUPS = computed(() => [
  { key: 'bank' as const, title: 'Bank details', summary: bankSummary(draft.value) },
  { key: 'contact' as const, title: 'Contact', summary: contactSummary(draft.value) },
  { key: 'socials' as const, title: 'Website & socials', summary: socialsSummary(draft.value) },
])

/** A valid colour keeps its swatch; a half-typed one shows the last good one. */
const swatch = (v: string) => normalizeHex(v) ?? '#000000'

async function useFont(family: string) {
  dialog.value = null
  if (await loadFont(family)) {
    draft.value.fontFamily = family
    return
  }
  pendingFont.value = family
  dialog.value = 'unavailable'
}
function useFallback() {
  draft.value.fontFamily = FALLBACK_FONT
  dialog.value = null
}

const tpl = computed(() => wizard.backendTemplate)
const previewBrand = computed(() =>
  siteBrand(draft.value, draft.value.businessName.trim() || 'Your brand'),
)

async function save() {
  await form.validate()
  replacing.value = false
  const keys = Object.keys(errors.value)
  if (keys.length) {
    // Open every collapsed group that holds an error, so none stays hidden.
    for (const k of keys) {
      if (k.startsWith('bank.')) open.value.bank = true
      else if (k === 'website' || k.startsWith('socials.')) open.value.socials = true
      else if (['contactEmail', 'billingEmail', 'phone', 'whatsapp'].includes(k))
        open.value.contact = true
    }
    return
  }
  store.save(draft.value)
  form.reset(clone(draft.value))
  void router.push(from.value)
}
</script>

<template>
  <WizardShell
    :show-stepper="false"
    :dirty="dirty"
    :leave-to="from"
    title="Brand"
    subtitle="Set it once. Every site you create uses it."
  >
    <Form :form="form" class="flex flex-col gap-3" novalidate @submit.prevent="save">
      <section class="rounded-md border border-nickel p-3" aria-label="Logo">
        <div class="flex items-center gap-3">
          <span class="flex size-10 shrink-0 items-center justify-center overflow-hidden">
            <img
              v-if="draft.logoUrl.trim() && !logoBroken"
              :src="draft.logoUrl"
              alt=""
              class="size-full object-contain"
              @error="logoBroken = true"
            />
            <IconLogo v-else class="size-5 text-subtle" />
          </span>
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <p class="truncate text-sm font-medium">{{ logoName }}</p>
            <p class="text-xs text-subtle">
              {{ logoBroken ? 'No preview for this link.' : 'SVG or PNG, square works best' }}
            </p>
          </div>
          <button type="button" :class="smallButton" @click="replacing = !replacing">
            Replace
          </button>
        </div>
        <UiRow
          v-if="showLogoField"
          class="mt-2"
          label="Logo link"
          for="logo"
          :icon="IconLink"
          :error="errors.logoUrl"
        >
          <input
            id="logo"
            v-model="draft.logoUrl"
            placeholder="https://…"
            inputmode="url"
            autocomplete="off"
            :class="rowInput(!!errors.logoUrl)"
          />
        </UiRow>
      </section>

      <div class="flex flex-col">
        <UiRow label="Business name" for="bname" :icon="IconBuilding" :error="errors.businessName">
          <input
            id="bname"
            v-model="draft.businessName"
            placeholder="Modest Human Brands"
            autocomplete="organization"
            :class="rowInput(!!errors.businessName)"
          />
        </UiRow>
        <UiRow label="Legal name" for="lname" :icon="IconBuilding" :error="errors.legalName">
          <input
            id="lname"
            v-model="draft.legalName"
            placeholder="Modest Human Brands LLP"
            :class="rowInput(!!errors.legalName)"
          />
        </UiRow>
      </div>

      <UiRow label="Address" for="address" :icon="IconAddress" hint="optional" multiline>
        <textarea
          id="address"
          v-model="draft.address"
          rows="3"
          autocomplete="street-address"
          :class="[rowInput(false), 'field-sizing-content h-auto min-h-18 resize-y py-2']"
        />
      </UiRow>

      <div class="flex flex-col">
        <UiRow label="Entity" for="entity" :icon="IconBuilding">
          <UiSelect
            id="entity"
            v-model="draft.entity"
            class="w-full"
            variant="row"
            :options="entityOptions"
          />
        </UiRow>
        <UiRow label="Trade relationship" for="trade" :icon="IconTag">
          <UiSelect
            id="trade"
            v-model="draft.tradeRelationship"
            class="w-full"
            variant="row"
            :options="relationshipOptions"
          />
        </UiRow>
        <UiRow
          label="Founded"
          for="founded"
          :icon="IconCalendar"
          hint="optional"
          :error="errors.foundedYear"
        >
          <input
            id="founded"
            v-model="draft.foundedYear"
            inputmode="numeric"
            placeholder="2025"
            :class="rowInput(!!errors.foundedYear)"
          />
        </UiRow>
      </div>

      <div class="flex flex-col">
        <UiRow label="PAN" for="pan" :icon="IconHash" hint="optional" :error="errors.pan">
          <input
            id="pan"
            v-model="draft.pan"
            placeholder="ABCDE0123F"
            autocomplete="off"
            :class="[rowInput(!!errors.pan), 'uppercase']"
          />
        </UiRow>
        <UiRow label="GSTIN" for="gstin" :icon="IconHash" hint="optional" :error="errors.gstin">
          <input
            id="gstin"
            v-model="draft.gstin"
            placeholder="Not registered"
            autocomplete="off"
            :class="[rowInput(!!errors.gstin), 'uppercase placeholder:normal-case']"
          />
        </UiRow>
      </div>

      <div class="flex flex-col">
        <UiRow
          v-for="c in COLOURS"
          :key="c.key"
          :label="c.label"
          :for="c.key"
          :icon="IconPalette"
          :error="errors[c.key]"
        >
          <span
            class="flex h-9 items-center gap-2 rounded-md border px-2 focus-within:border-vite focus-within:bg-white/8 hover:bg-white/8"
            :class="errors[c.key] ? 'border-error' : 'border-transparent'"
          >
            <input
              type="color"
              :value="swatch(draft[c.key])"
              :aria-label="`Pick the ${c.label.toLowerCase()} colour`"
              class="size-5.5 shrink-0 cursor-pointer appearance-none rounded-sm border border-divider bg-transparent p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
              @input="draft[c.key] = ($event.target as HTMLInputElement).value.toUpperCase()"
            />
            <input
              :id="c.key"
              v-model="draft[c.key]"
              maxlength="7"
              autocomplete="off"
              class="w-20 bg-transparent text-sm text-white uppercase focus:outline-none"
            />
          </span>
        </UiRow>
        <UiRow label="Font" for="font" :icon="IconFont" :error="errors.fontFamily">
          <button
            id="font"
            type="button"
            :class="[
              rowInput(!!errors.fontFamily),
              'flex cursor-pointer items-center justify-between gap-2 text-left',
            ]"
            @click="dialog = 'font'"
          >
            <span class="truncate">{{ draft.fontFamily }}</span>
            <IconDown class="size-4 shrink-0 text-text-2" />
          </button>
        </UiRow>
      </div>

      <!-- Collapsed groups: a summary line stands in for the fields -->
      <section v-for="g in GROUPS" :key="g.key" class="rounded-md border border-nickel bg-slate">
        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-3 p-3 text-left"
          :aria-expanded="open[g.key]"
          @click="open[g.key] = !open[g.key]"
        >
          <span
            class="flex size-5 shrink-0 items-center justify-center rounded-full"
            :class="g.summary === 'Not set' ? 'bg-nickel' : 'bg-success-subtle'"
            aria-hidden="true"
          >
            <IconCheck v-if="g.summary !== 'Not set'" class="size-3 text-success-bright" />
          </span>
          <span class="flex-1 text-sm font-medium">{{ g.title }}</span>
          <span class="text-xs text-subtle">{{ g.summary }}</span>
          <IconChevron
            class="size-3.5 shrink-0 text-text-2 transition-transform"
            :class="open[g.key] && 'rotate-90'"
          />
        </button>
        <div v-show="open[g.key]" class="flex flex-col border-t border-nickel px-3 py-1">
          <template v-if="g.key === 'bank'">
            <UiRow label="Account name" for="acc-name" :icon="IconUser">
              <input id="acc-name" v-model="draft.bank.accountName" :class="rowInput()" />
            </UiRow>
            <UiRow label="Bank" for="bank-name" :icon="IconBank">
              <input id="bank-name" v-model="draft.bank.bankName" :class="rowInput()" />
            </UiRow>
            <UiRow label="IFSC" for="ifsc" :icon="IconHash" :error="errors['bank.ifscCode']">
              <input
                id="ifsc"
                v-model="draft.bank.ifscCode"
                placeholder="HDFC0001234"
                :class="[rowInput(!!errors['bank.ifscCode']), 'uppercase']"
              />
            </UiRow>
            <UiRow
              label="Account number"
              for="acc-no"
              :icon="IconHash"
              :error="errors['bank.accountNumber']"
            >
              <input
                id="acc-no"
                v-model="draft.bank.accountNumber"
                inputmode="numeric"
                autocomplete="off"
                :class="rowInput(!!errors['bank.accountNumber'])"
              />
            </UiRow>
          </template>
          <template v-else-if="g.key === 'contact'">
            <UiRow label="Contact email" for="c-mail" :icon="IconMail" :error="errors.contactEmail">
              <input
                id="c-mail"
                v-model="draft.contactEmail"
                type="email"
                :class="rowInput(!!errors.contactEmail)"
              />
            </UiRow>
            <UiRow label="Billing email" for="b-mail" :icon="IconMail" :error="errors.billingEmail">
              <input
                id="b-mail"
                v-model="draft.billingEmail"
                type="email"
                :class="rowInput(!!errors.billingEmail)"
              />
            </UiRow>
            <UiRow label="Phone" for="phone" :icon="IconPhone" :error="errors.phone">
              <input
                id="phone"
                v-model="draft.phone"
                type="tel"
                placeholder="+91 …"
                :class="rowInput(!!errors.phone)"
              />
            </UiRow>
            <UiRow label="WhatsApp" for="wa" :icon="IconPhone" :error="errors.whatsapp">
              <input
                id="wa"
                v-model="draft.whatsapp"
                type="tel"
                placeholder="+91 …"
                :class="rowInput(!!errors.whatsapp)"
              />
            </UiRow>
          </template>
          <template v-else>
            <UiRow label="Website" for="website" :icon="IconLink" :error="errors.website">
              <input
                id="website"
                v-model="draft.website"
                placeholder="https://…"
                inputmode="url"
                :class="rowInput(!!errors.website)"
              />
            </UiRow>
            <UiRow
              v-for="k in SOCIAL_KEYS"
              :key="k"
              :label="SOCIAL_LABEL[k]"
              :for="`social-${k}`"
              :icon="IconLink"
              :error="errors[`socials.${k}`]"
            >
              <input
                :id="`social-${k}`"
                v-model="draft.socials[k]"
                placeholder="https://…"
                inputmode="url"
                :class="rowInput(!!errors[`socials.${k}`])"
              />
            </UiRow>
          </template>
        </div>
      </section>
      <button type="submit" class="hidden" aria-hidden="true" tabindex="-1" />
    </Form>

    <UiDialog v-if="dialog === 'unavailable'" title="Font unavailable" @close="dialog = null">
      We couldn’t load “{{ pendingFont }}” for your site.
      <div
        class="mt-3 flex flex-col items-center gap-1 rounded-md border border-nickel bg-midnight p-6 text-center"
      >
        <p class="text-sm text-warning">Falls back to {{ FALLBACK_FONT }}</p>
        <p class="text-xs">Pick another font or continue with the fallback</p>
      </div>
      <template #actions>
        <UiButton variant="ghost" @click="dialog = 'font'">Pick another</UiButton>
        <UiButton @click="useFallback">Use fallback</UiButton>
      </template>
    </UiDialog>
    <FontDialog
      v-if="dialog === 'font'"
      :current="draft.fontFamily"
      @close="dialog = null"
      @use="useFont"
    />

    <template #footer>
      <span class="text-xs text-text-2">Saved to your organisation</span>
      <div class="flex items-center gap-3">
        <UiButton variant="ghost" class="border-0" :to="from">Cancel</UiButton>
        <UiButton @click="save">Save &amp; continue</UiButton>
      </div>
    </template>

    <template #preview>
      <SitePreview
        v-if="tpl"
        title="Preview · Branded"
        :address="siteAddress('your-site')"
        :template-id="tpl.id"
        :brand="previewBrand"
        :data="{}"
        :pages="templatePages(tpl)"
      />
    </template>
  </WizardShell>
</template>