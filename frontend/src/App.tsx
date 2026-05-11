import { Routes, Route, Navigate } from "react-router-dom"
import Auth from "./pages/auth"
import Home from "./pages/Home"
import Conversation from "./pages/Conversation"
import { Layout } from "@/components/Layout"
import { RequireAuth } from "@/components/RequireAuth"

function App() {
  return (
    <Routes>
      <Route path="/auth" element={<Auth />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/c/:conversationId" element={<Conversation />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
