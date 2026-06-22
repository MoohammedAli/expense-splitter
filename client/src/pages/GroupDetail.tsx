import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'

interface Member {
  id: string,
  email: string
}

interface Expense {
  id: string,
  description: string,
  amount: number,
  paidBy: string,
  createdAt: string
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
    setDescription(res.data.description)
    setAmount(res.data.Amount as string)
  }

  async function fetchBalances() {
    const res = await axios.get(`api/expenses/balances/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setBalances(res.data)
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
        <p className='text-gray-500 mb-8 '>{members.length} memebers</p>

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
      </div>
    </div>
  )

}
