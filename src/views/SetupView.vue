<script setup lang="ts">
import { Form, useForm } from 'notform'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import IconHash from '~icons/lucide/hash'
import IconKey from '~icons/lucide/key-round'
import IconUser from '~icons/lucide/user'

import { ApiError } from '@/api'
import { verifyAccess } from '@/api/access'
import { accessErrors, loadAccess, safeNext, saveAccess, type Access } from '@/domain/access'
import { errorsByPath, schemaFrom } from '@/domain/forms'

const route = useRoute()

// Only what was saved in this browser is offered back. The runtime and build values are never shown or copied into the form.
const notForm = useForm({ schema: schemaFrom<Access>(accessErrors), initialValues: loadAccess() })
const form = notForm.values
const busy = ref(false)
const serverError = ref('')

const fields = [
  {
    key: 'organizationId',
    label: 'Organization ID',
    icon: IconHash,
    placeholder: 'modest-human-brands',
    autocomplete: 'organization',
  },
  {
    key: 'userId',
    label: 'User ID',
    icon: IconUser,
    placeholder: 'Your user id',
    autocomplete: 'username',
  },
  {
    key: 'apiKey',
    label: 'API key',
    icon: IconKey,
    placeholder: '••••••••••••',
    autocomplete: 'current-password',
    type: 'password',
  },
] as const

/** Continue stays off until all three details are typed. */
const ready = computed(() => fields.every(({ key }) => form[key].trim() !== ''))
const errors = computed(() => errorsByPath(notForm.errors) as Partial<Record<keyof Access, string>>)

// Once a submit showed errors, they follow the typing.
watch(
  () => ({ ...form }),
  () => {
    if (notForm.errors.length) void notForm.validate()
  },
)

async function connect() {
  serverError.value = ''
  if ((await notForm.validate()).issues) return
  busy.value = true
  try {
    await verifyAccess(form)
    saveAccess(form)
    // A full load, so the API client and every store start from the saved details.
    window.location.assign(
      `${import.meta.env.BASE_URL.replace(/\/$/, '')}${safeNext(route.query.next)}`,
    )
  } catch (error) {
    serverError.value =
      error instanceof ApiError ? error.message : 'Could not reach MWap. Try again in a moment.'
    busy.value = false
  }
}
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-midnight p-4">
    <Form
      :form="notForm"
      class="flex w-full max-w-md flex-col gap-5 rounded-2xl bg-slate p-6"
      aria-labelledby="connect-title"
      novalidate
      @submit.prevent="connect"
    >
      <div class="flex items-center gap-2 text-sm font-medium text-white">
        <span
          class="grid size-6 place-items-center rounded bg-white text-xs font-bold text-midnight"
          aria-hidden="true"
        >
          M
        </span>
        MWap
      </div>

      <h1 id="connect-title" class="text-lg font-medium text-white">Connect to MWap</h1>
      <p class="text-sm text-text-2">
        The organization scopes what you see. The API key grants access. Details stay in this
        browser.
      </p>

      <div>
        <div v-for="field in fields" :key="field.key">
          <label class="flex items-center gap-3 border-b border-white/10 py-4">
            <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-text-2">
              <component :is="field.icon" class="size-4 opacity-70" aria-hidden="true" />
              {{ field.label }}
            </span>
            <input
              v-model="form[field.key]"
              :type="'type' in field ? field.type : 'text'"
              :placeholder="field.placeholder"
              :autocomplete="field.autocomplete"
              autocapitalize="off"
              spellcheck="false"
              :aria-invalid="!!errors[field.key]"
              class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-text-2"
            />
          </label>
          <p v-if="errors[field.key]" role="alert" class="pt-1.5 text-xs text-error">
            {{ errors[field.key] }}
          </p>
        </div>
      </div>

      <p v-if="serverError" role="alert" class="text-sm text-error">{{ serverError }}</p>

      <button
        type="submit"
        :disabled="busy || !ready"
        class="h-10 w-full cursor-pointer rounded-md bg-white text-sm font-medium text-midnight disabled:cursor-not-allowed disabled:bg-divider disabled:text-text-2"
      >
        {{ busy ? 'Checking…' : 'Continue' }}
      </button>
    </Form>
  </main>
</template>