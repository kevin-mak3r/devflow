import { Link, useLocation } from 'react-router-dom'
import { RotateCcw, Search } from 'lucide-react'
import { isDemo } from '../../services/demo'
import { useAuth } from '../../context/AuthContext'

export function Topbar() {
  const location = useLocation()
  const {currentOrg} = useAuth()
  return <header className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3 md:px-8">
    <a href="#content" className="sr-only focus:not-sr-only">Saltar al contenido</a>
    <span className="truncate text-sm font-medium text-slate-300">{isDemo ? 'Demo · Datos ficticios' : currentOrg?.name}</span>
    {isDemo ? <button type="button" className="flex items-center gap-2 text-sm text-indigo-200" onClick={() => window.location.assign('/demo')}>
      <RotateCcw size={16}/> Reiniciar demo
    </button> : <Link onClick={() => { if (location.pathname === "/projects") document.getElementById("project-search")?.focus() }} className="flex items-center gap-2 text-sm text-indigo-200" to="/projects?buscar=1"><Search size={16}/> Buscar proyectos</Link>}
  </header>
}