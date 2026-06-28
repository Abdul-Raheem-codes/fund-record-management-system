import { createContext, useContext, useState, useEffect } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('frms_user')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(false)

  const login = async (username, password) => {
    setLoading(true)
    try {
      const snap = await getDoc(doc(db, 'settings', 'main'))
      if (!snap.exists()) throw new Error('Settings not found. Please seed the database.')
      const s = snap.data()

      if (username === s.adminUsername && password === s.adminPassword) {
        const u = { role: 'admin', username }
        setUser(u)
        sessionStorage.setItem('frms_user', JSON.stringify(u))
        return { success: true, role: 'admin' }
      }
      if (username === s.userUsername && password === s.userPassword) {
        const u = { role: 'user', username }
        setUser(u)
        sessionStorage.setItem('frms_user', JSON.stringify(u))
        return { success: true, role: 'user' }
      }
      return { success: false, message: 'Invalid username or password' }
    } catch (e) {
      return { success: false, message: e.message }
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    sessionStorage.removeItem('frms_user')
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
