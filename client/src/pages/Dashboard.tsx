import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { Link, useNavigate } from 'react-router-dom'

interface Group {
  id: string,
  name: string
}

export default function Dashboard() {
  const [groups, setGroups] = useState<Group[]>([])
  const [newGroupName, setNewGroupName] = useState('')
  const { token, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchGroups()
  }, [])

  async function fetchGroups() {
    const res = await axios.get('/api/groups', {
      headers: { Authorization: `Bearer ${token}` },
    })
    console.log('groups response', res.data)
    setGroups(res.data)
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault()
    if (!newGroupName.trim()) return

    await axios.post(
      '/api/groups',
      { name: newGroupName },
      { headers: { Authorization: `Bearer ${token}` } }
    )

    setNewGroupName('')
    fetchGroups()
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className='min-h-screen bg-gray-950 text-white px-4 py-12'>
      <div className='max-w-2xl mx-auto'>
        <div className='flex justify-between items-center mb-8'>
          <h1 className='text-3xl font-bold'>Your groups</h1>
          <button onClick={handleLogout} className='text-gray-500 hover:text-white text-sm cursor-pointer'>
            logout
          </button>
        </div>

        <form onSubmit={handleCreateGroup} className='flex gap-2 mb-8'>
          <input
            type='text'
            placeholder='new group name'
            value={newGroupName}
            onChange={e => setNewGroupName(e.target.value)}
            className='flex-1 bg-gray-900 rounded-lg p-3 outline-none border border-transparent focus:border-gray-600'
          />
          <button type='submit' className='bg-white text-gray-950 px-6 rounded-lg font-bold hover:bg-gray-200 transition-colors cursor-pointer'>
            create
          </button>
        </form>

        <div className='flex flex-col gap-3'>
          {groups.map((group: Group) => (
            <Link
              key={group.id}
              to={`/groups/${group.id}`}
              className='bg-gray-900 rounded-lg p-4 hover:bg-gray-800 transition colors'
            >
              {group.name}
            </Link>
          ))}
          {groups.length === 0 && (
            <p className='text-center text-gray-500 py-8'>no groups yet - create one above</p>
          )}
        </div>

      </div>
    </div>
  )
}
