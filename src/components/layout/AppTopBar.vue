<script setup lang="ts">
import { useRouter } from 'vue-router'

import MemberAvatar from '@/components/layout/MemberAvatar.vue'
import OrgSwitcher from '@/components/layout/OrgSwitcher.vue'
import { useCurrentProfile } from '@/composables/useCurrentProfile'
import { loadAccess, ORGANIZATIONS_KEY, safeNext, saveAccess } from '@/domain/access'
import type { SavedOrganization } from '@/domain/organizations'
import BrandMark from '@/components/ui/BrandMark.vue'
import UiButton from '@/components/ui/UiButton.vue'

const router = useRouter()

const access = loadAccess()
const profile = useCurrentProfile()

/** A full load, so every store and cache starts again for the chosen organization. */
function switchTo(entry: SavedOrganization) {
  saveAccess(entry)
  window.location.assign(router.resolve(safeNext(undefined)).href)
}

function addOrganization() {
  void router.push({ path: '/setup', query: { add: '1' } })
}
</script>

<template>
  <header class="flex items-center justify-between gap-6 px-8 py-4">
    <div class="flex shrink-0 items-center gap-2">
      <RouterLink to="/">
        <BrandMark />
      </RouterLink>
      <span class="text-text-2" aria-hidden="true">/</span>
      <OrgSwitcher
        :storage-key="ORGANIZATIONS_KEY"
        :current="access"
        :profile="profile"
        @switch="switchTo"
        @add="addOrganization"
      />
    </div>
    <div class="flex shrink-0 items-center gap-3">
      <UiButton variant="ghost" to="/brand">Brand</UiButton>
      <UiButton variant="ghost" to="/analytics">Analytics</UiButton>
      <UiButton to="/new">New site</UiButton>
      <MemberAvatar :name="profile?.member.name" />
    </div>
  </header>
</template>