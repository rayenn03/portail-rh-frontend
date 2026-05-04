import { Routes, Route } from 'react-router-dom'
import Landing      from './pages/Landing'
import Login        from './pages/Login'
import Dashboard    from './pages/Dashboard'
import Demandes     from './pages/Demandes'
import AllDemandes  from './pages/AllDemandes'
import Employes     from './pages/Employes'
import Profil       from './pages/Profil'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword  from './pages/ResetPassword'
import PasswordResets from './pages/PasswordResets'
import VerifyDocument from './pages/VerifyDocument'
import Chatbot        from './pages/Chatbot'
import Messages       from './pages/Messages'
import PrivateRoute from './components/PrivateRoute'

function App() {
  return (
    <Routes>
      <Route path="/"                element={<Landing />} />
      <Route path="/login"           element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password"  element={<ResetPassword />} />
      <Route path="/verify"          element={<VerifyDocument />} />
      <Route path="/dashboard"       element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/demandes"        element={<PrivateRoute><Demandes /></PrivateRoute>} />
      <Route path="/all-demandes"    element={<PrivateRoute><AllDemandes /></PrivateRoute>} />
      <Route path="/employes"        element={<PrivateRoute><Employes /></PrivateRoute>} />
      <Route path="/password-resets" element={<PrivateRoute><PasswordResets /></PrivateRoute>} />
      <Route path="/profil"          element={<PrivateRoute><Profil /></PrivateRoute>} />
      <Route path="/chatbot"         element={<PrivateRoute><Chatbot /></PrivateRoute>} />
      <Route path="/messages"        element={<PrivateRoute><Messages /></PrivateRoute>} />
    </Routes>
  )
}

export default App