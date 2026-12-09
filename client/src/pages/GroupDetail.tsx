import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'

interface Member {
  id: string,
  email: string
}

interface Split {
  id: string,
  email: string,
  amount: number,
  settled: boolean
}

interface Expense {
  id: string,
  description: string,
  amount: number,
  paidByEmail: string,
  paidByMe: boolean,
  createdAt: string,
  splits: Split[]
}

interface Balance {
  userId: string,
  email: string,
  balance: number
}

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>()
  const { token } = useAuth()

  const [members, setMembers] = useState<Member[]>([])
  const [groupName, setGroupName] = useState('')
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [balances, setBalances] = useState<Balance[]>([])
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [memberError, setMemberError] = useState('')

  useEffect(() => {
    fetchGroup()
    fetchExpenses()
    fetchBalances()
  }, [])

  async function fetchGroup() {
    const res = await axios.get(`/api/groups/${id}`, {
      headers: {Authorization: `Bearer ${token}`},
    })
    setGroupName(res.data.name)
    setMembers(res.data.members)
  }

  async function fetchExpenses() {
    const res = await axios.get(`/api/expenses/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    setExpenses(res.data)
  }

  async function fetchBalances() {
    const res = await axios.get(`/api/expenses/balances/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setBalances(res.data)
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault()
    if (!newMemberEmail.trim()) return
    setMemberError('')

    try {
      await axios.post(`/api/groups/${id}/members`,
        { email: newMemberEmail.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setNewMemberEmail('')
      fetchGroup()
      fetchBalances()
    } catch (err) {
      const message = axios.isAxiosError(err) ? err.response?.data?.error : null
      setMemberError(typeof message === 'string' ? message : 'could not add member')
    }
  }

  async function handleSettle(splitId: string) {
    await axios.patch(`/api/expenses/settle/${splitId}`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    fetchExpenses()
    fetchBalances()
  }

  async function handleAddExpense (e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() || !amount) return

    await axios.post('/api/expenses',
      { groupId: id,  description, amount: parseFloat(amount)},
      { headers: { Authorization: `Bearer ${token}` } }
    )

    setDescription('')
    setAmount('')
    fetchExpenses()
    fetchBalances()
  }

  return (
    <div className='min-h-screen bg-gray-950 text-white px-4 py-12'>
      <div className='max-w-2xl mx-auto'>
        <Link to='/dashboard' className='text-gray-500 hover:text-white text-sm mb-4 inline-block'>
          ← Back
        </Link>

        <h1 className='text-3xl font-bold mb-2'>{groupName}</h1>
        <p className='text-gray-500 mb-4'>
          {members.length} {members.length === 1 ? 'member' : 'members'}: {members.map(m => m.email).join(', ')}
        </p>

        <form onSubmit={handleAddMember} className='flex gap-2 mb-2'>
          <input
            type='email'
            placeholder="add a member by email (they must be registered)"
            value={newMemberEmail}
            onChange={e => setNewMemberEmail(e.target.value)}
            className='flex-1 rounded-lg p-3 bg-gray-900 outline-none border border-transparent focus:border-gray-600'
          />
          <button
            type='submit'
            className='bg-gray-900 text-white px-6 rounded-lg font-bold cursor-pointer hover:bg-gray-800 transition-colors'
          >
            add member
          </button>
        </form>
        {memberError && <p className='text-red-400 text-sm mb-6'>{memberError}</p>}
        {!memberError && <div className='mb-6' />}

        <div className='bg-gray-900 rounded-xl p-6 mb-8'>
          <h2 className='font-bold mb-4'>balances</h2>
          <div className='flex flex-col gap-2'>
            {balances.map(b => (
              <div key={b.userId} className='flex justify-between'>
                <span>{b.email}</span>
                <span className={b.balance >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {b.balance >= 0 ? '+' : ''}{b.balance.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddExpense} className='flex gap-2 mb-8'>
          <input
            type='text'
            placeholder='description'
            value={description}
            onChange={e => setDescription(e.target.value)}
            className='flex-1 rounded-lg p-3 bg-gray-900 outline-none border border-transparent focus:border-gray-600'
          />

           <input
            type='number'
            placeholder='amount'
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className='w-32 rounded-lg p-3 bg-gray-900 outline-none border border-transparent focus:border-gray-600'
          />

          <button
            type='submit'
            className='bg-gray-900 text-white px-6 rounded-lg font-bold cursor-pointer hover:bg-gray-800 transition-colors'
          >
            add
          </button>
        </form>

        <div className='flex flex-col gap-2'>
          {expenses.map(exp => (
            <div key={exp.id} className='bg-gray-900 rounded-lg p-4'>
              <div className='flex justify-between'>
                <div>
                  <p>{exp.description}</p>
                  <p className='text-gray-500 text-sm'>paid by {exp.paidByMe ? 'you' : exp.paidByEmail}</p>
                </div>
                <span className='font-bold'>{exp.amount.toFixed(2)}</span>
              </div>

              {exp.splits.length > 0 && (
                <div className='mt-3 flex flex-col gap-1 text-sm'>
                  {exp.splits.map(split => (
                    <div key={split.id} className='flex justify-between items-center text-gray-400'>
                      <span>{split.email} owes {split.amount.toFixed(2)}</span>
                      {split.settled ? (
                        <span className='text-green-400'>settled</span>
                      ) : exp.paidByMe ? (
                        <button
                          onClick={() => handleSettle(split.id)}
                          className='text-white hover:underline cursor-pointer'
                        >
                          mark as paid
                        </button>
                      ) : (
                        <span>unsettled</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {expenses.length === 0 && (
            <p className='text-gray-500 text-center py-8'>no expenses yet</p>
          )}
        </div>
      </div>
    </div>
  )

}
