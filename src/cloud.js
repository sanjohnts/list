import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { doc, getFirestore, runTransaction } from 'firebase/firestore/lite'

// These values are public by design. firestore.rules is what keeps lists private.
const app = initializeApp({
  apiKey: 'AIzaSyDhrJ3i1GZHEDCR4ENsjBvrThseDsTNpMA',
  authDomain: 'wishlist-bfdab.firebaseapp.com',
  projectId: 'wishlist-bfdab',
  storageBucket: 'wishlist-bfdab.firebasestorage.app',
  messagingSenderId: '777124627476',
  appId: '1:777124627476:web:67889067b2b0d0cd251301',
})
const auth = getAuth(app)
const db = getFirestore(app)

export const watchUser = (listener) => onAuthStateChanged(auth, listener)
export const currentUid = () => auth.currentUser?.uid ?? null
export const logOut = () => signOut(auth)

export function logIn() {
  const google = new GoogleAuthProvider()
  google.setCustomParameters({ prompt: 'select_account' })
  return signInWithPopup(auth, google)
}

// Combines the account's saved list with this device's and saves the result.
// `combine` gets the saved list (null the first time) and returns the list to
// save, or null when nothing changed. Resolves to the list that was saved before.
// A transaction, so two devices saving at once can't overwrite each other.
export function exchange(uid, combine) {
  const ref = doc(db, 'wishlists', uid)
  return runTransaction(db, async (transaction) => {
    const saved = (await transaction.get(ref)).data()?.payload ?? null
    const next = combine(saved)
    if (next !== null) transaction.set(ref, { payload: next })
    return saved
  })
}
