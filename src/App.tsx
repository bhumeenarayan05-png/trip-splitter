import { Routes, Route } from 'react-router-dom'
import { ExpensesPage } from './pages/ExpensesPage'
import { AddExpensePage } from './pages/AddExpensePage'
import { EditExpensePage } from './pages/EditExpensePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { Navbar } from './components/Navbar'

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<ExpensesPage />} />
          <Route path="/expenses/new" element={<AddExpensePage />} />
          <Route path="/expenses/:id/edit" element={<EditExpensePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
