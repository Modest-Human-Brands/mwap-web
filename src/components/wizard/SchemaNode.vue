<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import IconArrowDown from '~icons/lucide/arrow-down'
import IconArrowUp from '~icons/lucide/arrow-up'
import IconChevron from '~icons/lucide/chevron-down'
import IconPlay from '~icons/lucide/play'
import IconPlus from '~icons/lucide/plus'
import IconX from '~icons/lucide/x'

import { http } from '@/api/http'
import { rowInput, smallButton } from '@/components/ui/field'
import { iconFor } from '@/components/ui/fieldIcons'
import UiRow from '@/components/ui/UiRow.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import {
  asSchema,
  blankFor,
  fileNameOf,
  fileSizeLabel,
  getIn,
  helpFor,
  labelFor,
  pathKey,
  sectionSummary,
  singular,
  videoPosterOf,
  widgetFor,
  type JsonSchema,
  type Path,
} from '@/domain/schema'

const props = withDefaults(
  defineProps<{
    /** Property name; for a list item, its position. */
    name: string
    schema: JsonSchema
    value: unknown
    path: Path
    errors: Record<string, string>
    required?: boolean
    /** Sections start closed unless asked; a section with an error always opens. */
    defaultOpen?: boolean
    /** Replaces the label, e.g. "Client 2" for a list entry. */
    title?: string
  }>(),
  { required: false, defaultOpen: false, title: undefined },
)
const emit = defineEmits<{ change: [path: Path, value: unknown] }>()

const key = computed(() => pathKey(props.path))
const id = computed(() => `f-${key.value.replace(/[^a-zA-Z0-9]+/g, '-')}`)
const label = computed(() => props.title ?? labelFor(props.name, props.schema))
const help = computed(() => helpFor(props.schema))
const error = computed(() => props.errors[key.value])

const issues = computed(
  () =>
    Object.keys(props.errors).filter((k) => k === key.value || k.startsWith(`${key.value}.`))
      .length,
)

// --- object sections -------------------------------------------------------------------------
const children = computed(() =>
  Object.entries(props.schema.properties ?? {})
    .filter(([k]) => k !== 'enabled')
    .map(([k, child]) => [k, asSchema(child)] as const),
)
const toggle = computed(() => 'enabled' in (props.schema.properties ?? {}))
const enabled = computed(() => getIn(props.value, ['enabled']) !== false)
const open = ref(props.defaultOpen)
watch(issues, (n) => n > 0 && (open.value = true), { immediate: true })
const summary = computed(() => sectionSummary(props.schema, props.value))

const valueOf = (k: string) => getIn(props.value, [k])

// --- lists -------------------------------------------------------------------------------------
const itemSchema = computed(() => asSchema(props.schema.items))
const list = computed(() => (Array.isArray(props.value) ? (props.value as unknown[]) : []))
const itemsAreObjects = computed(() => itemSchema.value.type === 'object')
const canAdd = computed(
  () => props.schema.maxItems === undefined || list.value.length < props.schema.maxItems,
)
const canRemove = computed(() => list.value.length > (props.schema.minItems ?? 0))
const itemName = computed(() => singular(labelFor(props.name, props.schema)))
const itemChildren = computed(() =>
  Object.entries(itemSchema.value.properties ?? {})
    .filter(([k]) => k !== 'enabled')
    .map(([k, child]) => [k, asSchema(child)] as const),
)
/** "2 of 6 used. At least 1 is needed." */
const listNote = computed(() => {
  const { minItems, maxItems } = props.schema
  const used = maxItems ? `${list.value.length} of ${maxItems} used.` : `${list.value.length} used.`
  return minItems ? `${used} At least ${minItems} ${minItems === 1 ? 'is' : 'are'} needed.` : used
})

function move(i: number, by: -1 | 1) {
  const next = [...list.value]
  const j = i + by
  if (j < 0 || j >= next.length) return
  ;[next[i], next[j]] = [next[j]!, next[i]!]
  emit('change', props.path, next)
}
const add = () => emit('change', props.path, [...list.value, blankFor(itemSchema.value)])
const remove = (i: number) =>
  emit(
    'change',
    props.path,
    list.value.filter((_, n) => n !== i),
  )

// --- leaf fields -------------------------------------------------------------------------------
const widget = computed(() => widgetFor(props.name, props.schema))
const isMedia = computed(() => widget.value === 'image' || widget.value === 'video')
const text = computed(() => (typeof props.value === 'string' ? props.value : ''))
const broken = ref(false)
/** Replacing a link shows the field again; an empty or invalid value always shows it. */
const editing = ref(false)
const size = ref('')
const weight = ref('')
watch(text, () => {
  broken.value = false
  size.value = ''
  weight.value = ''
})
const showField = computed(() => !isMedia.value || !text.value || editing.value || !!error.value)
const poster = computed(() => (widget.value === 'video' ? videoPosterOf(text.value) : undefined))
const mediaName = computed(() => fileNameOf(text.value))
const mediaHint = computed(() => {
  if (widget.value === 'video')
    return poster.value ? 'YouTube link · preview loads on the site' : 'Video link'
  return [size.value, weight.value].filter(Boolean).join(' · ') || 'Image link'
})

function onImageLoad(e: Event) {
  const img = e.target as HTMLImageElement
  size.value = img.naturalWidth ? `${img.naturalWidth} × ${img.naturalHeight}` : ''
  void readWeight(text.value)
}
/** The file size, when the host of the picture lets this app read it; otherwise the line leaves it out. */
async function readWeight(url: string) {
  try {
    const res = await http.raw(url, { method: 'HEAD', ignoreResponseError: true })
    const label = res.ok ? fileSizeLabel(Number(res.headers.get('content-length'))) : ''
    if (url === text.value) weight.value = label
  } catch {
    // The host does not allow it.
  }
}

/** An emptied optional field is left out of the data; a required one stays as an empty string. */
function setText(v: string) {
  emit('change', props.path, v === '' && !props.required ? undefined : v)
}
function clear() {
  editing.value = false
  emit('change', props.path, props.required ? '' : undefined)
}
function setNumber(v: string) {
  emit('change', props.path, v === '' ? (props.required ? 0 : undefined) : Number(v))
}
const options = computed(() =>
  (props.schema.enum ?? []).map((o) => ({ value: String(o), label: String(o) })),
)
</script>

<template>
  <!-- A group of fields: a section, a block such as contact -->
  <section
    v-if="schema.type === 'object'"
    class="rounded-md border border-nickel"
    :class="toggle && !enabled && 'opacity-60'"
  >
    <header class="flex items-center gap-2.5 px-3.5 py-3">
      <button
        type="button"
        class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        :aria-expanded="open"
        :aria-controls="`${id}-body`"
        @click="open = !open"
      >
        <IconChevron
          class="size-4 shrink-0 text-text-2 transition-transform"
          :class="open ? '' : '-rotate-90'"
        />
        <span class="shrink-0 text-sm font-medium">{{ label }}</span>
        <span class="truncate text-xs text-subtle"
          >{{ name }}{{ issues ? ` · ${issues} to fix` : summary ? ` · ${summary}` : '' }}</span
        >
      </button>
      <span v-if="issues" class="shrink-0 rounded-full bg-error/15 px-2 py-0.5 text-xs text-error"
        >{{ issues }} to fix</span
      >
      <button
        v-if="toggle"
        type="button"
        role="switch"
        :aria-checked="enabled"
        :aria-label="`Show ${label} on the site`"
        class="relative h-4.5 w-8 shrink-0 cursor-pointer rounded-full transition-colors"
        :class="enabled ? 'bg-electric' : 'bg-nickel'"
        @click="emit('change', [...path, 'enabled'], !enabled)"
      >
        <span
          class="absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white transition-transform"
          :class="enabled ? 'translate-x-3.5' : ''"
        />
      </button>
    </header>
    <div v-show="open" :id="`${id}-body`" class="flex flex-col gap-3 border-t border-nickel p-3.5">
      <p v-if="help" class="text-xs text-text-2">{{ help }}</p>
      <SchemaNode
        v-for="[k, child] in children"
        :key="k"
        :name="k"
        :schema="child"
        :value="valueOf(k)"
        :path="[...path, k]"
        :errors="errors"
        :required="schema.required?.includes(k)"
        :default-open="false"
        @change="(p, v) => emit('change', p, v)"
      />
    </div>
  </section>

  <!-- A list: one card per item, with reorder and remove -->
  <fieldset v-else-if="schema.type === 'array'" class="flex flex-col gap-3">
    <legend class="mb-1 text-sm font-medium">{{ label }}</legend>
    <p v-if="help" class="text-xs text-text-2">{{ help }}</p>

    <div
      v-for="(item, i) in list"
      :key="i"
      :class="
        itemsAreObjects ? 'rounded-md border border-nickel px-3 py-2' : 'flex items-center gap-2'
      "
    >
      <template v-if="itemsAreObjects">
        <div class="mb-2 flex items-center justify-between gap-2">
          <span class="truncate text-xs text-text-2">{{ itemName }} {{ i + 1 }}</span>
          <span class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              :aria-label="`Move ${itemName} ${i + 1} up`"
              :disabled="i === 0"
              @click="move(i, -1)"
            >
              <IconArrowUp class="size-4" />
            </button>
            <button
              type="button"
              class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              :aria-label="`Move ${itemName} ${i + 1} down`"
              :disabled="i === list.length - 1"
              @click="move(i, 1)"
            >
              <IconArrowDown class="size-4" />
            </button>
            <button
              type="button"
              class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              :aria-label="`Remove ${itemName} ${i + 1}`"
              :disabled="!canRemove"
              @click="remove(i)"
            >
              <IconX class="size-4" />
            </button>
          </span>
        </div>
        <div class="flex flex-col">
          <SchemaNode
            v-for="[k, child] in itemChildren"
            :key="k"
            :name="k"
            :schema="child"
            :value="getIn(item, [k])"
            :path="[...path, i, k]"
            :errors="errors"
            :required="itemSchema.required?.includes(k)"
            @change="(p, v) => emit('change', p, v)"
          />
        </div>
      </template>
      <template v-else>
        <div class="min-w-0 flex-1">
          <SchemaNode
            :name="name"
            :title="`${itemName} ${i + 1}`"
            :schema="itemSchema"
            :value="item"
            :path="[...path, i]"
            :errors="errors"
            required
            @change="(p, v) => emit('change', p, v)"
          />
        </div>
        <span class="flex shrink-0 items-center gap-1">
          <button
            type="button"
            class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            :aria-label="`Move ${itemName} ${i + 1} up`"
            :disabled="i === 0"
            @click="move(i, -1)"
          >
            <IconArrowUp class="size-4" />
          </button>
          <button
            type="button"
            class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            :aria-label="`Move ${itemName} ${i + 1} down`"
            :disabled="i === list.length - 1"
            @click="move(i, 1)"
          >
            <IconArrowDown class="size-4" />
          </button>
          <button
            type="button"
            class="cursor-pointer rounded p-1 text-text-2 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            :aria-label="`Remove ${itemName} ${i + 1}`"
            :disabled="!canRemove"
            @click="remove(i)"
          >
            <IconX class="size-4" />
          </button>
        </span>
      </template>
    </div>

    <p v-if="error" role="alert" class="text-xs text-error">{{ error }}</p>
    <button
      v-if="canAdd"
      type="button"
      class="flex cursor-pointer items-center gap-1.5 self-start text-sm text-vite hover:text-white"
      @click="add"
    >
      <IconPlus class="size-4" /> Add {{ itemName.toLowerCase() }}
    </button>
    <p class="text-xs text-text-2">{{ listNote }}</p>
  </fieldset>

  <!-- A single value -->
  <UiRow
    v-else-if="widget === 'toggle'"
    :label="label"
    :for="id"
    :icon="iconFor(name, widget)"
    :error="error"
    :help="help"
  >
    <button
      :id="id"
      type="button"
      role="switch"
      :aria-checked="value === true"
      class="relative mx-2 h-4.5 w-8 cursor-pointer rounded-full transition-colors"
      :class="value === true ? 'bg-electric' : 'bg-nickel'"
      @click="emit('change', path, value !== true)"
    >
      <span
        class="absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white transition-transform"
        :class="value === true ? 'translate-x-3.5' : ''"
      />
    </button>
  </UiRow>

  <!-- Image and video: a file card once there is a link, a dashed box to paste one -->
  <div v-else-if="isMedia" class="flex flex-col gap-1.5">
    <label :for="id" class="text-sm font-medium text-stroke">{{ label }}</label>
    <div
      v-if="!showField"
      class="flex items-center gap-3 rounded-md bg-slate p-2"
      :aria-label="`${label}: ${mediaName}`"
    >
      <span
        class="relative flex h-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-divider"
        :class="widget === 'video' ? 'w-24' : 'w-14'"
      >
        <img
          v-if="widget === 'image' && !broken"
          :src="text"
          alt=""
          loading="lazy"
          class="size-full object-cover"
          @load="onImageLoad"
          @error="broken = true"
        />
        <img
          v-else-if="poster && !broken"
          :src="poster"
          alt=""
          loading="lazy"
          class="size-full object-cover"
          @error="broken = true"
        />
        <IconPlay
          v-if="widget === 'video'"
          class="absolute size-5 rounded-full bg-white p-1 text-midnight"
        />
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="block truncate text-sm">{{ mediaName }}</span>
        <span class="block truncate text-xs text-subtle">{{
          broken ? 'No preview for this link. It may still work on the site.' : mediaHint
        }}</span>
      </span>
      <button type="button" :class="smallButton" @click="editing = true">Replace</button>
      <button v-if="!required" type="button" :class="smallButton" @click="clear">Remove</button>
    </div>
    <div
      v-else
      class="flex flex-col items-center gap-1 rounded-md border border-dashed p-3 text-center"
      :class="error ? 'border-error' : 'border-nickel'"
    >
      <input
        :id="id"
        :value="text"
        :placeholder="
          widget === 'video' ? 'Paste a YouTube or video link' : 'Paste an image link (https://…)'
        "
        inputmode="url"
        autocomplete="off"
        :class="[rowInput(false), 'text-center placeholder:text-vite']"
        @input="setText(($event.target as HTMLInputElement).value)"
      />
      <span class="text-xs text-subtle">{{
        widget === 'video'
          ? `YouTube or video link${required ? '' : ' · optional'}`
          : `JPG, PNG or WebP link${required ? '' : ' · optional'}`
      }}</span>
      <button v-if="editing && text" type="button" :class="smallButton" @click="editing = false">
        Done
      </button>
    </div>
    <p v-if="error" role="alert" class="text-xs text-error">{{ error }}</p>
    <p v-else-if="help" class="text-xs text-subtle">{{ help }}</p>
  </div>

  <UiRow
    v-else
    :label="label"
    :for="id"
    :icon="iconFor(name, widget)"
    :error="error"
    :help="help"
    :multiline="widget === 'textarea'"
  >
    <UiSelect
      v-if="widget === 'select'"
      :id="id"
      class="w-full"
      variant="row"
      :model-value="String(value ?? '')"
      :options="options"
      :invalid="!!error"
      @update:model-value="emit('change', path, $event)"
    />
    <textarea
      v-else-if="widget === 'textarea'"
      :id="id"
      :value="text"
      rows="3"
      :class="[rowInput(!!error), 'field-sizing-content h-auto min-h-18 resize-y py-2']"
      @input="setText(($event.target as HTMLTextAreaElement).value)"
    />
    <input
      v-else-if="widget === 'number'"
      :id="id"
      type="number"
      :value="typeof value === 'number' ? value : ''"
      :min="schema.minimum"
      :max="schema.maximum"
      :class="rowInput(!!error)"
      @input="setNumber(($event.target as HTMLInputElement).value)"
    />
    <input
      v-else
      :id="id"
      :type="widget === 'email' ? 'email' : 'text'"
      :value="text"
      :placeholder="widget === 'url' ? 'https://…' : undefined"
      :inputmode="widget === 'email' ? 'email' : widget === 'text' ? undefined : 'url'"
      autocomplete="off"
      :class="rowInput(!!error)"
      @input="setText(($event.target as HTMLInputElement).value)"
    />
  </UiRow>
</template>