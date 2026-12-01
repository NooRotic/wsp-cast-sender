import React from 'react'
import { render } from '@testing-library/react'
import '@testing-library/jest-dom'
import NowPage from '../../app/now/page'

test('the /now page reads the same', () => {
  const { container } = render(<NowPage />)
  expect(container.textContent).toMatchSnapshot()
})
