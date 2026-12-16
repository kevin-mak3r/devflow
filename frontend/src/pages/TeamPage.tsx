import { isDemo } from '../services/demo'
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Users, UserPlus, Shield, Mail, Briefcase } from 'lucide-react';

interface Member {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  jobTitle?: string;
  role: number;
}

export const TeamPage: React.FC = () => {
  const { currentOrg } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(3); // Member
  const [isInviting, setIsInviting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMembers = async () => {
    if (!currentOrg) return;
    setIsLoading(true);
    try {
      const res = await api.get<Member[]>(`/organizations/${currentOrg.id}/members`);
      setMembers(res.data);
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [currentOrg]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg || !email.trim()) return;

    setIsInviting(true);
    try {
      await api.post(`/organizations/${currentOrg.id}/members`, {
        email: email.trim(),
        role: Number(role),
      });
      setEmail('');
      fetchMembers();
      alert('Miembro incorporado con éxito a la organización.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al incorporar miembro');
    } finally {
      setIsInviting(false);
    }
  };

  const getRoleName = (r: number) => {
    switch (r) {
      case 1:
        return 'Propietario (Owner)';
      case 2:
        return 'Administrador (Admin)';
      case 3:
        return 'Miembro (Member)';
      default:
        return 'Invitado (Guest)';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Equipo y Permisos
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Gestiona los colaboradores con acceso a los tableros y repositorios de {currentOrg?.name}.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Members List */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Miembros Registrados ({members.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-800/60">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 text-indigo-400 flex items-center justify-center font-bold text-xs">
                    {m.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-200">{m.fullName}</div>
                    <div className="text-[11px] text-slate-400">{m.email}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {getRoleName(m.role)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {isDemo ? <p className="rounded-xl bg-slate-900 p-6 text-sm text-slate-300">Este equipo es ficticio. Las invitaciones están desactivadas en la demo.</p> : currentOrg && ["Owner","Admin"].includes(currentOrg.role) && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-2">
            <UserPlus className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Incorporar Miembro
            </h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Añade a un compañero mediante su correo registrado.
          </p>

          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colaborador@empresa.com"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Rol en la Organización
              </label>
              <select aria-label="Rol del nuevo integrante"
                value={role}
                onChange={(e) => setRole(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                {currentOrg.role === "Owner" && <option value={2}>Administrador</option>}
                <option value={3}>Miembro (Member)</option>
                <option value={4}>Invitado (Guest)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isInviting}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
            >
              {isInviting ? 'Incorporando...' : 'Asignar a Organización'}
            </button>
          </form>
        </div>)}
      </div>
    </div>
  );
};
