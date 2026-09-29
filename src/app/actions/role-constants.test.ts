import { describe, it, expect } from 'vitest'
import { DEFAULT_ROLES, FEATURES_LIST } from './role-constants'

// These guard the "5 places" rule (AGENTS.md): a feature key missing from a role or from
// FEATURES_LIST silently locks users out or hides the row in the Roles UI.
describe('role-constants', () => {
  it('FEATURES_LIST has no duplicates', () => {
    expect(new Set(FEATURES_LIST).size).toBe(FEATURES_LIST.length)
  })

  it('role names are unique', () => {
    const names = DEFAULT_ROLES.map(r => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it.each(DEFAULT_ROLES.map(r => [r.name, r] as const))(
    '%s defines view/edit/delete booleans for every feature in FEATURES_LIST',
    (_name, role) => {
      for (const feature of FEATURES_LIST) {
        const perm = role.permissions[feature]
        expect(perm, `${role.name}.${feature}`).toBeDefined()
        expect(typeof perm.view).toBe('boolean')
        expect(typeof perm.edit).toBe('boolean')
        expect(typeof perm.delete).toBe('boolean')
      }
    },
  )

  it('every permission key on a role is listed in FEATURES_LIST (so the Roles UI shows it)', () => {
    for (const role of DEFAULT_ROLES) {
      for (const key of Object.keys(role.permissions)) {
        if (key === 'communityActions') continue
        expect(FEATURES_LIST, `${role.name}.${key}`).toContain(key)
      }
    }
  })

  it('Admin has full access to every feature', () => {
    const admin = DEFAULT_ROLES.find(r => r.name === 'Admin')!
    for (const feature of FEATURES_LIST) {
      expect(admin.permissions[feature], feature).toEqual({ view: true, edit: true, delete: true })
    }
  })

  it('pending users can only reach their own Settings', () => {
    const pending = DEFAULT_ROLES.find(r => r.name === 'pending')!
    for (const feature of FEATURES_LIST) {
      const perm = pending.permissions[feature]
      if (feature === 'Settings') continue
      expect(perm, feature).toEqual({ view: false, edit: false, delete: false })
    }
  })

  it('only Admin can manage Users by default', () => {
    for (const role of DEFAULT_ROLES) {
      if (role.name === 'Admin') continue
      expect(role.permissions.Users, role.name).toEqual({ view: false, edit: false, delete: false })
    }
  })
})
