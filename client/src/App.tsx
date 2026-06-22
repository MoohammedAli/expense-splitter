import Login from "./pages/Login"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import Register from "./pages/Register"
import Dashboard from "./pages/Dashboard"
import GroupDetail from "./pages/GroupDetail"

const App = () => {
  return (
    <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path='/groups/:id' element={<GroupDetail />} />
    </Routes>
    </BrowserRouter>
  )
}
export default App
