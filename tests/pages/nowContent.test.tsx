import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import NowContent from '../../components/NowContent'

const base = { lastUpdated: '2026-12-01', focus: null, sections: [] }

test('no Right now block without a focus', () => {
  render(<NowContent data={base} />)
  expect(screen.queryByRole('heading', { name: 'Right now' })).toBeNull()
})

test('shows the focus above Job search', () => {
  render(<NowContent data={{ ...base, focus: { text: 'A player that casts & plays', since: '2026-12-01' } }} />)
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Right now', 'Job search'])
  screen.getByText('A player that casts & plays')
})
