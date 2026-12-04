import type { Component } from 'vue'
import IconAddress from '~icons/lucide/map-pin'
import IconCalendar from '~icons/lucide/calendar'
import IconHash from '~icons/lucide/hash'
import IconLink from '~icons/lucide/link'
import IconMail from '~icons/lucide/mail'
import IconPhone from '~icons/lucide/phone'
import IconProject from '~icons/lucide/folder'
import IconSelect from '~icons/lucide/list'
import IconText from '~icons/lucide/align-left'
import IconToggle from '~icons/lucide/toggle-right'
import IconUser from '~icons/lucide/user'

import type { Widget } from '@/domain/schema'

const BY_NAME: [RegExp, Component][] = [
  [/^(client|author|person)$|clientname/i, IconUser],
  [/project/i, IconProject],
  [/year|date|since|period/i, IconCalendar],
  [/address|location|city/i, IconAddress],
  [/phone|whatsapp/i, IconPhone],
]

const BY_WIDGET: Partial<Record<Widget, Component>> = {
  email: IconMail,
  url: IconLink,
  number: IconHash,
  select: IconSelect,
  toggle: IconToggle,
}

/** The row icon of a generated field: from what it holds, else from what its name says. */
export const iconFor = (name: string, widget: Widget): Component =>
  BY_WIDGET[widget] ?? BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? IconText