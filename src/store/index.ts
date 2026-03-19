import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Tipos
export interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  department: string | null;
  avatar: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  requestId: string | null;
  read: boolean;
  createdAt: string;
}

interface AppState {
  // Usuario
  user: User | null;
  isAuthenticated: boolean;
  
  // UI State
  sidebarOpen: boolean;
  currentModule: string;
  notifications: Notification[];
  unreadCount: number;
  
  // Loading states
  isLoading: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  logout: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCurrentModule: (module: string) => void;
  addNotification: (notification: Notification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      isAuthenticated: false,
      sidebarOpen: true,
      currentModule: 'dashboard',
      notifications: [],
      unreadCount: 0,
      isLoading: false,

      // Actions
      setUser: (user) => set({ 
        user, 
        isAuthenticated: !!user,
        currentModule: user ? 'dashboard' : 'login'
      }),

      logout: () => set({ 
        user: null, 
        isAuthenticated: false,
        currentModule: 'login',
        notifications: [],
        unreadCount: 0
      }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      setCurrentModule: (module) => set({ currentModule: module }),

      addNotification: (notification) => {
        const state = get();
        set({
          notifications: [notification, ...state.notifications].slice(0, 50),
          unreadCount: state.unreadCount + 1
        });
      },

      markNotificationRead: (id) => {
        const state = get();
        const notifications = state.notifications.map(n => 
          n.id === id ? { ...n, read: true } : n
        );
        const unreadCount = notifications.filter(n => !n.read).length;
        set({ notifications, unreadCount });
      },

      markAllNotificationsRead: () => {
        const state = get();
        set({
          notifications: state.notifications.map(n => ({ ...n, read: true })),
          unreadCount: 0
        });
      },

      setLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'fondo-revolvente-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        sidebarOpen: state.sidebarOpen,
      }),
    }
  )
);

// Hook para verificar permisos
export const usePermissions = () => {
  const user = useAppStore((state) => state.user);
  
  const hasPermission = (module: string): boolean => {
    if (!user) return false;
    
    const permissions: Record<string, string[]> = {
      dashboard: ['ADMIN', 'COMPRADOR_DSA', 'CONSULTA_DSA'],
      solicitudes: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'FINANZAS', 'ALMACEN', 'CONSULTA_DSA'],
      nuevaSolicitud: ['ADMIN', 'COMPRADOR_DSA'],
      proveedores: ['ADMIN', 'COMPRADOR_DSA'],
      cotizaciones: ['ADMIN', 'COMPRADOR_DSA'],
      hitos: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'FINANZAS', 'ALMACEN', 'CONSULTA_DSA'],
      validacionFiscal: ['ADMIN', 'FINANZAS'],
      reportes: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'FINANZAS', 'ALMACEN', 'CONSULTA_DSA'],
      administracion: ['ADMIN'],
    };
    
    return permissions[module]?.includes(user.role) ?? false;
  };
  
  const isAdmin = () => user?.role === 'ADMIN';
  const isComprador = () => user?.role === 'COMPRADOR_DSA' || user?.role === 'ADMIN';
  const isCAA = () => user?.role === 'MIEMBRO_CAA' || user?.role === 'ADMIN';
  const isFinanzas = () => user?.role === 'FINANZAS' || user?.role === 'ADMIN';
  const isAlmacen = () => user?.role === 'ALMACEN' || user?.role === 'ADMIN';
  
  return { hasPermission, isAdmin, isComprador, isCAA, isFinanzas, isAlmacen, user };
};
