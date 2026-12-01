import now from '../../data/now.json'

test('data/now.json has the shape the page and /blogthis expect', () => {
  const iso = /^\d{4}-\d{2}-\d{2}$/
  expect(now.lastUpdated).toMatch(iso)
  const focus = now.focus as null | { text: string; since: string }
  if (focus) {
    expect(focus.text.trim()).not.toBe('')
    expect(focus.since).toMatch(iso)
  }
  expect(now.sections.map((s) => s.title)).toEqual(['Building', 'Experimenting with', 'Reading and learning'])
  for (const s of now.sections) for (const i of s.items) expect(i.text.trim()).not.toBe('')
})
