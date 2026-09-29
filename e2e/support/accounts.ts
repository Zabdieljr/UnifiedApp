// Ephemeral E2E test accounts, created before each run and deleted after it.
// Uses the Admin SDK with Application Default Credentials (the owner's `gcloud auth
// application-default login`). No standing test credentials exist anywhere: passwords are random
// per run and live only in the git-ignored e2e/.auth/ folder until teardown.
import { config as loadEnv } from 'dotenv'
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { randomBytes } from 'node:crypto'

loadEnv()

export const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || ''

export type E2ERole = 'Admin' | 'Regular'
export interface E2EAccount {
  key: 'admin' | 'member'
  role: E2ERole
  email: string
  password: string
  displayName: string
  storageState: string
}

export const ACCOUNTS: Omit<E2EAccount, 'password'>[] = [
  { key: 'admin', role: 'Admin', email: 'e2e-admin@beza-e2e.test', displayName: 'E2E Admin (automated test)', storageState: 'e2e/.auth/admin.json' },
  { key: 'member', role: 'Regular', email: 'e2e-member@beza-e2e.test', displayName: 'E2E Member (automated test)', storageState: 'e2e/.auth/member.json' },
]

/** Tag written on everything the tests create, so teardown can find and remove it. */
export const E2E_TAG = '[E2E]'

function admin() {
  if (!PROJECT_ID) throw new Error('FIREBASE_PROJECT_ID is not set (.env)')
  const app = getApps()[0] ?? initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID })
  return { auth: getAuth(app), db: getFirestore(app) }
}

async function removeUser(email: string) {
  const { auth, db } = admin()
  try {
    const u = await auth.getUserByEmail(email)
    await db.recursiveDelete(db.collection('users').doc(u.uid))
    await auth.deleteUser(u.uid)
  } catch (e: any) {
    if (e?.code !== 'auth/user-not-found') throw e
  }
}

/** Create fresh accounts (removing leftovers from a crashed run first). */
export async function createAccounts(): Promise<E2EAccount[]> {
  const { auth, db } = admin()
  const out: E2EAccount[] = []
  for (const a of ACCOUNTS) {
    await removeUser(a.email)
    const password = randomBytes(18).toString('base64url')
    const user = await auth.createUser({ email: a.email, password, displayName: a.displayName, emailVerified: true })
    await auth.setCustomUserClaims(user.uid, {
      role: a.role,
      isAdmin: a.role === 'Admin',
      isAdvisor: a.role === 'Admin',
    })
    await db.collection('users').doc(user.uid).set({
      uid: user.uid,
      email: a.email,
      displayName: a.displayName,
      role: a.role,
      e2e: true,
      createdAt: new Date(),
    })
    out.push({ ...a, password })
  }
  return out
}

/** Delete the accounts and anything the tests created (tagged with E2E_TAG). */
export async function cleanup(): Promise<void> {
  const { db } = admin()
  const rooms = await db.collection('rooms').where('title', '>=', E2E_TAG).where('title', '<', E2E_TAG + '').get()
  for (const doc of rooms.docs) await db.recursiveDelete(doc.ref)
  for (const a of ACCOUNTS) await removeUser(a.email)
}
