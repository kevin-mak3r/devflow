import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { DashboardMetrics } from '../types';
import { 
  FolderKanban, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { currentOrg } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!currentOrg) return;

    const fetchMetrics = async () => {
      setIsLoading(true);
      try {
        const res = await api.get<DashboardMetrics>(`/organizations/${currentOrg.id}/dashboard`);
        setMetrics(res.data);
      } catch (err) {
        console.error('Error fetching dashboard metrics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, [currentOrg]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-900 rounded w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-900 rounded-xl border border-slate-800"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Resumen General — {currentOrg?.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitoreo en tiempo real de actividades, volumen de tareas y rendimiento de sprints.
          </p>
        </div>

        <Link
          to="/projects"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
        >
          <span>Ir a Tableros</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Proyectos Activos</span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{metrics?.totalProjects || 0}</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-400" />
            <span>Capacidad activa de la organización</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Tareas</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{metrics?.totalTasks || 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {metrics?.pendingTasks || 0} en curso o pendientes
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Completadas</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-400">{metrics?.completedTasks || 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {metrics?.totalTasks ? Math.round(((metrics.completedTasks) / metrics.totalTasks) * 100) : 0}% de tasa de finalización
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Alta Prioridad</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-400">{metrics?.highPriorityTasks || 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Requieren atención del equipo
          </div>
        </div>
      </div>

      {/* Main Grid: Projects & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Projects Table */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Proyectos Recientes
            </h2>
            <Link to="/projects" className="text-xs text-indigo-400 hover:text-indigo-300">
              Ver todos →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="pb-3 font-semibold">Clave & Nombre</th>
                  <th className="pb-3 font-semibold">Estado</th>
                  <th className="pb-3 font-semibold">Tareas</th>
                  <th className="pb-3 font-semibold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {metrics?.recentProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-indigo-400 font-bold">
                          {p.key}
                        </span>
                        <span className="font-medium text-slate-200">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400 font-medium">
                      {p.tasksCount} tareas
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/projects/${p.id}/board`}
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                      >
                        Abrir Tablero
                      </Link>
                    </td>
                  </tr>
                ))}
                {(!metrics?.recentProjects || metrics.recentProjects.length === 0) && (
                  <tr>
                    <td colSpan={4} className="text-center py-6 text-slate-400">
                      No hay proyectos aún. ¡Crea el primero para comenzar!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Activity Stream */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Auditoría de Actividad
              </h2>
            </div>

            <div className="space-y-4">
              {metrics?.recentActivities.map((act) => (
                <div key={act.id} className="flex gap-3 text-xs border-l-2 border-indigo-500/40 pl-3">
                  <div>
                    <div className="text-slate-200 font-medium">
                      <span className="text-indigo-400 font-semibold">{act.userName}</span>: {act.action}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{act.details}</div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {new Date(act.createdAtUtc).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                  </div>
                </div>
              ))}
              {(!metrics?.recentActivities || metrics.recentActivities.length === 0) && (
                <div className="text-center py-8 text-slate-400 text-xs">
                  Aún no se han registrado eventos de auditoría.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
