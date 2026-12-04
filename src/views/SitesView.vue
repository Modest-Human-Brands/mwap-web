<script setup lang="ts">
import { onMounted, ref } from 'vue'

import DeleteSiteDialog from '@/components/sites/DeleteSiteDialog.vue'
import SiteColumn from '@/components/sites/SiteColumn.vue'
import SitesEmpty from '@/components/sites/SitesEmpty.vue'
import SitesSkeleton from '@/components/sites/SitesSkeleton.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import type { SiteCard } from '@/domain/site'
import { useSitesStore } from '@/stores/sites'

const store = useSitesStore()
const archiving = ref<SiteCard>()
const deleting = ref<SiteCard>()

onMounted(() => store.load())

function confirmArchive() {
  if (archiving.value) store.setStatus(archiving.value.slug, 'archived')
  archiving.value = undefined
}
</script>

<template>
  <main class="flex flex-col gap-5 p-8">
    <div class="flex h-9 items-center justify-between gap-3">
      <h1 class="text-lg font-medium">Sites</h1>
      <input
        v-model="store.search"
        type="search"
        placeholder="Search sites"
        aria-label="Search sites"
        class="field-sizing-content h-9 max-w-64 min-w-[105px] rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-subtle focus:border-electric focus:outline-none"
      />
    </div>

    <p v-if="store.error" role="alert" class="text-sm text-text-2">
      {{ store.error }}
      <button class="ml-2 cursor-pointer underline" @click="store.load()">Retry</button>
    </p>
    <SitesSkeleton v-else-if="!store.loaded" />
    <SitesEmpty
      v-else-if="!store.filtered.length"
      :searching="!!store.search.trim()"
      @clear="store.search = ''"
    />
    <div v-else class="flex items-start gap-3 overflow-x-auto pb-4">
      <SiteColumn
        v-for="col in store.columns"
        :key="col.status"
        :status="col.status"
        :sites="col.sites"
        @archive="archiving = $event"
        @delete="deleting = $event"
      />
    </div>

    <UiDialog
      v-if="archiving"
      :title="`Archive &quot;${archiving.name}&quot;?`"
      @close="archiving = undefined"
    >
      It moves to Archived and stays there until you restore it.
      <template #actions>
        <UiButton variant="ghost" class="border-0" @click="archiving = undefined">Cancel</UiButton>
        <UiButton @click="confirmArchive">Archive</UiButton>
      </template>
    </UiDialog>

    <DeleteSiteDialog
      v-if="deleting"
      :name="deleting.name"
      :slug="deleting.slug"
      @close="deleting = undefined"
      @deleted="(store.remove(deleting.slug), (deleting = undefined))"
    />
  </main>
</template>