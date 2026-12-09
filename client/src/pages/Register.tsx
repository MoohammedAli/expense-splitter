import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit (e: React.FormEvent) {
    e.preventDefault()
    setError('')

    try {
      await axios.post('/api/auth/register', { email, password })
      navigate('/login')
    } catch (err) {
      // Validation errors come back as an object of field errors, so only show string messages directly.
      const message = axios.isAxiosError(err) ? err.response?.data?.error : null
      setError(typeof message === 'string' ? message : 'register failed: check your email and password (min 6 characters)')
    }
  }
  return (
    <div className='min-h-screen bg-gray-950 flex justify-center items-center text-white'>
      <div className='w-full max-w-sm'>
        <h1 className='text-3xl m-8 text-center font-bold'>create account</h1>

        <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
          <input
            type='email'
            placeholder='email'
            value={email}
            onChange={e => setEmail(e.target.value)}
            className='bg-gray-900 p-3 rounded-lg outline-none border border-transparent focus:border-gray-500'
          />

          <input
            type='password'
            placeholder='password'
            value={password}
            onChange={e => setPassword(e.target.value)}
            className='bg-gray-900 p-3 rounded-lg outline-none border border-transparent focus:border-gray-500'
          />

          {error && <p className='text-red-400 text-sm'>{error}</p>}

          <button
            type='submit'
            className='p-3 bg-white text-gray-950 rounded-lg font-bold cursor-pointer hover:bg-gray-200 transition-colors ease-in-out'
          >
            Register
          </button>
        </form>

        <p className='text-sm text-center text-gray-500 mt-6'>Already have an account ? <Link to={'/login'} className='text-white underline' >login</Link></p>
      </div>
    </div>
  )
}
