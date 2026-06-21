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
  useId: string,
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
    // fetchBalance()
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
    const res = await axios.get(`api/balances/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
  }
  return (
    <></>
  )

}
