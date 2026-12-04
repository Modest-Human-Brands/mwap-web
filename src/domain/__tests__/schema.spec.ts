import { describe, expect, it } from 'vite-plus/test'

import {
  asSchema,
  blankFor,
  contentPathOf,
  fileNameOf,
  getIn,
  humanize,
  labelFor,
  reviewPages,
  sectionSummary,
  setIn,
  singular,
  siteDescription,
  validateData,
  videoPosterOf,
  widgetFor,
  type JsonSchema,
} from '../schema'
import { contactSchema, editorialTemplate, site, template } from './fixtures'

const schema = contactSchema as JsonSchema

describe('humanize', () => {
  it.each([
    ['titleLines', 'Title lines'],
    ['ogImage', 'OG image'],
    ['primaryCta', 'Primary CTA'],
    ['seo', 'SEO'],
    ['bookingEndpoint', 'Booking endpoint'],
    ['year', 'Year'],
  ])('%s → %s', (key, label) => expect(humanize(key)).toBe(label))

  it('prefers the label the service gives', () => {
    expect(labelFor('ogImage', { label: 'Share image' })).toBe('Share image')
    expect(labelFor('ogImage', { title: 'Social card' })).toBe('Social card')
  })
})

describe('resolve', () => {
  it('reads an optional value (anyOf with null) as its real type', () => {
    const s = { anyOf: [{ type: 'string', format: 'uri' }, { type: 'null' }], title: 'Poster' }
    expect(asSchema(s)).toMatchObject({ type: 'string', format: 'uri', title: 'Poster' })
  })
})

describe('singular', () => {
  it.each([
    ['Title lines', 'Title line'],
    ['Categories', 'Category'],
    ['Stats', 'Stat'],
    ['Progress', 'Progress'],
    ['Status', 'Status'],
  ])('%s → %s', (a, b) => expect(singular(a)).toBe(b))
})

describe('widgetFor', () => {
  it.each([
    ['imageUrl', { type: 'string', format: 'uri' }, 'image'],
    ['portraitUrl', { type: 'string', format: 'uri' }, 'image'],
    ['reelUrl', { type: 'string', format: 'uri' }, 'video'],
    ['bookingEndpoint', { type: 'string', format: 'uri' }, 'url'],
    ['email', { type: 'string', format: 'email' }, 'email'],
    ['enabled', { type: 'boolean' }, 'toggle'],
    ['bio', { type: 'string' }, 'textarea'],
    ['note', { type: 'string', maxLength: 400 }, 'textarea'],
    ['title', { type: 'string' }, 'text'],
    ['count', { type: 'integer' }, 'number'],
    ['tone', { type: 'string', enum: ['a', 'b'] }, 'select'],
  ])('%s → %s', (key, s, expected) => expect(widgetFor(key, s as JsonSchema)).toBe(expected))

  it('follows a hint from the service over the guess', () => {
    expect(widgetFor('hero', { type: 'string', format: 'uri', widget: 'video' })).toBe('video')
    expect(widgetFor('hero', { type: 'string', 'x-widget': 'textarea' })).toBe('textarea')
    expect(widgetFor('hero', { type: 'string', widget: 'bogus' })).toBe('text')
  })
})

describe('getIn / setIn', () => {
  const data = { a: { b: [{ c: 1 }, { c: 2 }] } }

  it('reads nested values and lists', () => {
    expect(getIn(data, ['a', 'b', 1, 'c'])).toBe(2)
    expect(getIn(data, ['a', 'x', 'y'])).toBeUndefined()
  })

  it('returns a changed copy and leaves the original alone', () => {
    const next = setIn(data, ['a', 'b', 0, 'c'], 9)
    expect(getIn(next, ['a', 'b', 0, 'c'])).toBe(9)
    expect(getIn(data, ['a', 'b', 0, 'c'])).toBe(1)
    expect(next.a.b[1]).toBe(data.a.b[1])
  })

  it('creates missing parents and removes a key or list item with undefined', () => {
    expect(setIn({}, ['a', 'b'], 1)).toEqual({ a: { b: 1 } })
    expect(setIn({ a: 1, b: 2 }, ['a'], undefined)).toEqual({ b: 2 })
    expect(setIn({ l: [1, 2, 3] }, ['l', 1], undefined)).toEqual({ l: [1, 3] })
  })
})

describe('blankFor', () => {
  it('fills required fields and switches a section on', () => {
    const cover = schema.properties!.pages!.properties!.home!.properties!.cover!
    expect(blankFor(cover)).toEqual({ enabled: true, title: '', tagline: '' })
  })

  it('starts a list at its minimum length', () => {
    expect(blankFor({ type: 'array', minItems: 2, items: { type: 'string' } })).toEqual(['', ''])
  })
})

describe('validateData', () => {
  it('accepts the sample of the template', () => {
    expect(validateData(schema, template.sample)).toEqual({})
  })

  it('flags an invalid email, a link that is not a URL and a missing required field', () => {
    const data = setIn(
      setIn(site.data, ['contact', 'email'], 'nope'),
      ['pages', 'home', 'cover', 'imageUrl'],
      'not a url',
    )
    const errors = validateData(schema, setIn(data, ['seo'], undefined))
    expect(errors['contact.email']).toMatch(/email/)
    expect(errors['pages.home.cover.imageUrl']).toMatch(/URL/)
    expect(errors['seo']).toBe('SEO is required.')
  })

  it('checks the minimum length of a required text', () => {
    const errors = validateData(schema, setIn(site.data, ['pages', 'home', 'cover', 'title'], ''))
    expect(errors['pages.home.cover.title']).toBe('Title is required.')
  })

  it('checks list sizes and every item', () => {
    const none = setIn(site.data, ['pages', 'home', 'compCard', 'measurements'], [])
    expect(validateData(schema, none)['pages.home.compCard.measurements']).toBe('Add at least 1.')

    const nav = setIn(
      site.data,
      ['navigation'],
      [
        { label: 'A', href: '#a' },
        { label: 'B', href: 'nope' },
        { label: 'C', href: '#c' },
      ],
    )
    const errors = validateData(schema, nav)
    expect(errors['navigation']).toBe('Use at most 2.')
    expect(errors['navigation.1.href']).toMatch(/link/)
  })

  it('skips optional fields that are left out', () => {
    expect(validateData(schema, template.sample)['pages.home.cover.imageUrl']).toBeUndefined()
  })
})

describe('page helpers', () => {
  it('maps a service error field to an editor path', () => {
    expect(contentPathOf('data.pages.home.cover.title')).toBe('pages.home.cover.title')
    expect(contentPathOf('brand.name')).toBeUndefined()
  })

  it('describes every section of a page, on or off', () => {
    const [home] = reviewPages(schema, site.data)
    expect(home).toMatchObject({ key: 'home', title: 'Home page', on: 2 })
    expect(home!.rows.map(([label]) => label)).toEqual(['Cover', 'Comp card'])

    const off = setIn(site.data, ['pages', 'home', 'cover', 'enabled'], false)
    const [changed] = reviewPages(schema, off)
    expect(changed!.on).toBe(1)
    expect(changed!.rows[0]).toEqual(['Cover', 'Off · hidden on the site'])
  })

  it('reads a card description from the first page, if it has one', () => {
    expect(siteDescription(site.data)).toBe('')
    expect(siteDescription(setIn(site.data, ['pages', 'home', 'description'], 'Hi'))).toBe('Hi')
    expect(siteDescription(editorialTemplate.sample)).toBe('')
  })
})
describe('media cards', () => {
  it('names the file a link points at', () => {
    expect(fileNameOf('https://cdn.test/a/nova-hero.jpg?v=2')).toBe('nova-hero.jpg')
    expect(fileNameOf('https://www.youtube.com/watch?v=nova-reel-2026')).toBe(
      'youtube.com/watch?v=nova-reel-2026',
    )
    expect(fileNameOf('not a link')).toBe('not a link')
  })

  it('gives a YouTube link a still image and other links none', () => {
    expect(videoPosterOf('https://www.youtube.com/watch?v=abcDEF123')).toBe(
      'https://img.youtube.com/vi/abcDEF123/hqdefault.jpg',
    )
    expect(videoPosterOf('https://youtu.be/abcDEF123')).toContain('/abcDEF123/')
    expect(videoPosterOf('https://cdn.test/reel.mp4')).toBeUndefined()
  })
})

describe('sectionSummary', () => {
  const media: JsonSchema = {
    type: 'object',
    properties: {
      enabled: { type: 'boolean' },
      cover: { type: 'string', format: 'uri' },
      title: { type: 'string' },
      photos: { type: 'array', items: { type: 'string', format: 'uri' } },
      stats: { type: 'array', items: { type: 'object' } },
    },
  }
  it('counts what a section holds', () => {
    expect(
      sectionSummary(media, {
        cover: 'x',
        title: 'y',
        photos: ['a', 'b'],
        stats: [{}, {}, {}, {}],
      }),
    ).toBe('text, 3 images, 4 stats')
  })
  it('says how many list items are switched on', () => {
    expect(sectionSummary(media, { stats: [{ enabled: false }, {}] })).toContain('1 of 2 stats')
  })
  it('is empty for a section without fields', () => {
    expect(
      sectionSummary({ type: 'object', properties: { enabled: { type: 'boolean' } } }, {}),
    ).toBe('')
  })
})

describe('validation copy', () => {
  it('says how far over a length limit the text is', () => {
    const s: JsonSchema = {
      type: 'object',
      properties: { label: { type: 'string', maxLength: 24 } },
    }
    expect(validateData(s, { label: 'x'.repeat(46) }).label).toBe(
      'Use 24 characters or fewer. This is 46.',
    )
  })
})