import { isDemo, demoOnly } from '../../services/demo'
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderKanban, 
  CheckSquare, 
  Users, 
  Settings, 
  LogOut, 
  Building2,
  ChevronDown,
  Plus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  onOpenNewOrgModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenNewOrgModal }) => {
  const { currentOrg, organizations, selectOrganization, user, logout } = useAuth();
  const navigate = useNavigate();
  const roleName = (role: string) => ({ Owner: "Propietario", Admin: "Administrador", Member: "Miembro", Guest: "Invitado" }[role] ?? role);
  const [expanded, setExpanded] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  return (
    <aside onKeyDown={e => { if (e.key === "Escape") { setSwitching(false); setExpanded(false); } }} className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between md:h-screen md:fixed left-0 top-0 z-30 select-none">
      <div>
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <span className="text-white font-extrabold text-xl tracking-wider">DF</span>
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
              DevFlow

            </span>
            <p className="text-xs text-slate-400 leading-none">Gestión de proyectos</p>
          </div>
          <button type="button" aria-expanded={expanded} aria-controls="navigation"
            className="ml-auto md:hidden rounded-lg border border-slate-600 px-3 py-2 text-sm text-white"
            onClick={() => setExpanded(!expanded)}>{expanded ? "Cerrar" : "Menú"}</button>
        </div>

        <div id="navigation" className={expanded ? "block" : "hidden md:block"}>
        {/* Organization Switcher */}
        <div className="p-3 border-b border-slate-800/80">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 px-2">
            Organización Activa
          </div>
          <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setSwitching(false); }}>
            <button type="button" aria-expanded={switching} onClick={() => setSwitching(!switching)} className="w-full bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-lg p-2.5 flex items-center justify-between text-left transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5 truncate">
                <div className="w-7 h-7 rounded bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                  {currentOrg?.name.charAt(0) || 'O'}
                </div>
                <div className="truncate">
                  <div className="text-sm font-medium text-slate-200 truncate leading-tight">
                    {currentOrg?.name || 'Seleccionar Org'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {roleName(currentOrg?.role || 'Member')}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Dropdown Menu */}
            <div hidden={!switching} className="absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl p-1 z-50">
              <div className="max-h-48 overflow-y-auto">
                {organizations.map((org) => (
                  <button
                    key={org.id}
                    onClick={() => { if (org.id !== currentOrg?.id) navigate("/"); selectOrganization(org); setSwitching(false); setExpanded(false); }}
                    className={`w-full text-left px-3 py-2 rounded text-xs flex items-center justify-between transition-colors ${
                      org.id === currentOrg?.id ? 'bg-indigo-600/30 text-indigo-300 font-semibold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{org.name}</span>
                    <span className="text-[10px] text-slate-400">{roleName(org.role)}</span>
                  </button>
                ))}
              </div>
              {!isDemo && onOpenNewOrgModal && (
                <button
                  onClick={() => { setSwitching(false); onOpenNewOrgModal(); }}
                  className="w-full text-left px-3 py-2 mt-1 border-t border-slate-800 rounded text-xs flex items-center gap-2 text-indigo-400 hover:bg-indigo-950/40"
                >
                  <Plus className="w-3.5 h-3.5" /> Nueva Organización
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav onClick={() => setExpanded(false)} className="p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 py-1">
            Plataforma
          </div>

          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </NavLink>

          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <FolderKanban className="w-4 h-4" />
            Proyectos
          </NavLink>

          <NavLink
            to="/team"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <Users className="w-4 h-4" />
            Equipo y Roles
          </NavLink>
        </nav>
        </div>
      </div>

      {/* User Footer Profile */}
      <div className={(expanded ? "block" : "hidden md:block") + " p-3 border-t border-slate-800/80"}>
        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-850/50 hover:bg-slate-800/60 transition-colors">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center font-bold text-xs ring-2 ring-indigo-500/30">
              {user?.fullName.charAt(0) || 'U'}
            </div>
            <div className="truncate">
              <div className="text-xs font-semibold text-slate-200 truncate">
                {user?.fullName}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {user?.email}
              </div>
            </div>
          </div>
          <button hidden={demoOnly}
            onClick={() => {
              logout();
              if (!isDemo) navigate('/login');
            }}
            title={isDemo ? "Salir de la demo" : "Cerrar sesión"}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
