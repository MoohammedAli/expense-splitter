import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit (e: React.FormEvent) {
    e.preventDefault()
    setError('')

    try {
      const res = await axios.post('/api/auth/login', { email, password })
      login(res.data.user, res.data.token)
      navigate('/dashboard')

    } catch (err) {
      // Validation errors come back as an object of field errors, so only show string messages directly.
      const message = axios.isAxiosError(err) ? err.response?.data?.error : null
      setError(typeof message === 'string' ? message : 'login failed: check your email and password (min 6 characters)')
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold m-8 text-center">Expense splitter</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="bg-gray-900 rounded-lg p-3 outline-none border border-transparent focus:border-gray-600"
          />

          <input
            type="password"
            placeholder="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="bg-gray-900 rounded-lg p-3 outline-none border border-transparent focus:border-gray-600"
          />

          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            className="bg-white text-gray-950 rounded-lg p-3 font-bold hover:bg-gray-200 cursor-pointer transition-colors ease-in-out"
          >
            login
          </button>
        </form>

        <p className="text-sm text-center text-gray-500 mt-6">
          don't have an account? <Link to='/register' className="text-white underline">register</Link>
        </p>

        <button
          type="button"
          onClick={() => { setEmail('demo@example.com'); setPassword('demo1234') }}
          className="w-full text-sm text-center text-gray-500 hover:text-white mt-2 cursor-pointer"
        >
          just looking? fill in the demo account
        </button>
      </div>
    </div>
  )
}
