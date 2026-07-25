import { createContext, useContext, useState, useEffect } from 'react'
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/config'

const AuthContext = createContext(null)

// Admin email — yeh check karne ke liye ke kaun admin hai
const ADMIN_EMAIL = 'admin@gmail.com'

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          email: firebaseUser.email,
          role:  firebaseUser.email === ADMIN_EMAIL ? 'admin' : 'user',
          uid:   firebaseUser.uid,
        })
      } else {
        setUser(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const login = async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password)
      const role = result.user.email === ADMIN_EMAIL ? 'admin' : 'user'
      return { success: true, role }
    } catch (e) {
      let message = 'Invalid email or password'
      if (e.code === 'auth/user-not-found')    message = 'User not found'
      if (e.code === 'auth/wrong-password')    message = 'Wrong password'
      if (e.code === 'auth/invalid-email')     message = 'Invalid email'
      if (e.code === 'auth/too-many-requests') message = 'Too many attempts. Try later'
      return { success: false, message }
    }
  }

  const logout = async () => {
    await signOut(auth)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}