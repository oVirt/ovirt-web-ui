/* eslint-env jest */
import { call } from 'redux-saga/effects'

import { refreshSettingsPage } from './background-refresh'
import { loadUserOptions } from './options'

describe('refreshSettingsPage()', () => {
  it('loads the user options when navigating to the settings page', () => {
    const saga = refreshSettingsPage({ pageRouterRefresh: true })

    expect(saga.next().value).toEqual(call(loadUserOptions))
    expect(saga.next().done).toBe(true)
  })

  it.each([
    ['manual', { manualRefresh: true }],
    ['scheduled', { schedulerRefresh: true }],
  ])('does not reload the user options on a %s refresh', (_name, refreshType) => {
    const saga = refreshSettingsPage({ pageRouterRefresh: false, ...refreshType })

    expect(saga.next().done).toBe(true)
  })
})
