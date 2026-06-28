// Run this ONCE after setting up Firebase to seed default credentials
// Call seedDefaults() from your App.jsx on first load (it checks before writing)

import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './config'

export async function seedDefaults() {
  const ref = doc(db, 'settings', 'main')
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      regularFundAmount: 2500,
      adminUsername: 'admin',
      adminPassword: 'admin123',
      userUsername:  'user',
      userPassword:  'user123',
    })
    console.log('✅ Default settings seeded to Firestore')
  }
}
