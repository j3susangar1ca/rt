'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppStore, usePermissions } from '@/store';
import { ROLE_LABELS, STATUS_LABELS, STATUS_COLORS, PHASE_INFO, MAX_AMOUNT, MIN_QUOTES, UNITS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  LayoutDashboard, FileText, Users, DollarSign, CheckCircle, Bell, Settings, LogOut, 
  Plus, Search, Filter, Download, Eye, Edit, Trash2, ChevronRight, AlertTriangle,
  Building2, Clock, TrendingUp, TrendingDown, Package, Truck, FileCheck, Wallet,
  Archive, X, Menu, Home, Briefcase, Calculator, BarChart3, UserCheck, Store
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ==================== TIPOS ====================
interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  department: string | null;
}

interface RequestItem {
  id?: string;
  productCode?: string;
  description: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  subtotal: number;
}

interface Quote {
  id: string;
  providerId: string;
  provider?: { id: string; businessName: string; rfc: string };
  quoteNumber?: string;
  description: string;
  totalAmount: number;
  deliveryDays: number;
  paymentTerms?: string;
  documentUrl?: string;
  isSelected: boolean;
  createdAt: string;
}

interface Milestone {
  id: string;
  type: string;
  phase: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  user?: { id: string; name: string };
}

interface Request {
  id: string;
  folio: string;
  requestingService: string;
  officeNumber?: string;
  receptionDate: string;
  fiscalYear: number;
  description: string;
  assetType: string;
  totalAmount: number;
  exceedsLimit: boolean;
  fragmentationAlert: boolean;
  status: string;
  phase: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: { id: string; name: string; username: string; department?: string };
  assignedTo?: { id: string; name: string; username: string };
  items: RequestItem[];
  quotes?: Quote[];
  milestones?: Milestone[];
  _count?: { quotes: number; documents: number };
}

interface Stats {
  activeRequests: number;
  totalAmount: number;
  percentageUsed: number;
  avgCycleTime: number;
  alertRequests: number;
  totalRequests: number;
  pendingQuotesCount: number;
  requestsByStatus: { status: string; count: number }[];
  requestsByPhase: { phase: string; count: number }[];
  recentRequests: Request[];
}

// ==================== COMPONENTE PRINCIPAL ====================
export default function FondoRevolventeApp() {
  const { user, isAuthenticated, setUser, logout, currentModule, setCurrentModule, sidebarOpen, setSidebarOpen } = useAppStore();
  const { hasPermission } = usePermissions();
  const [loading, setLoading] = useState(false);

  // Efecto para verificar sesión existente
  useEffect(() => {
    const savedUser = localStorage.getItem('fondo-revolvente-user');
    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
      } catch {
        localStorage.removeItem('fondo-revolvente-user');
      }
    }
  }, [setUser]);

  // Si no está autenticado, mostrar login
  if (!isAuthenticated) {
    return <LoginScreen onLogin={setUser} />;
  }

  // Renderizar módulo actual
  const renderModule = () => {
    switch (currentModule) {
      case 'dashboard':
        return <DashboardModule user={user} />;
      case 'solicitudes':
        return <SolicitudesModule user={user} setCurrentModule={setCurrentModule} />;
      case 'nuevaSolicitud':
        return <NuevaSolicitudModule user={user} setCurrentModule={setCurrentModule} />;
      case 'detalleSolicitud':
        return <DetalleSolicitudModule user={user} setCurrentModule={setCurrentModule} />;
      case 'proveedores':
        return <ProveedoresModule />;
      case 'cotizaciones':
        return <CotizacionesModule user={user} />;
      case 'validacionFiscal':
        return <ValidacionFiscalModule user={user} />;
      case 'administracion':
        return <AdministracionModule />;
      default:
        return <DashboardModule user={user} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex">
      {/* Sidebar */}
      <aside className={cn(
        "bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transition-all duration-300 flex flex-col",
        sidebarOpen ? "w-64" : "w-16"
      )}>
        {/* Logo */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="font-bold text-slate-900 dark:text-white">Fondo Revolvente</h1>
                <p className="text-xs text-slate-500">HCG</p>
              </div>
            )}
          </div>
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-2">
          <NavItem 
            icon={<LayoutDashboard className="w-5 h-5" />} 
            label="Dashboard" 
            active={currentModule === 'dashboard'} 
            onClick={() => setCurrentModule('dashboard')}
            collapsed={!sidebarOpen}
            visible={hasPermission('dashboard')}
          />
          <NavItem 
            icon={<FileText className="w-5 h-5" />} 
            label="Solicitudes" 
            active={currentModule === 'solicitudes'} 
            onClick={() => setCurrentModule('solicitudes')}
            collapsed={!sidebarOpen}
            visible={hasPermission('solicitudes')}
          />
          <NavItem 
            icon={<Plus className="w-5 h-5" />} 
            label="Nueva Solicitud" 
            active={currentModule === 'nuevaSolicitud'} 
            onClick={() => setCurrentModule('nuevaSolicitud')}
            collapsed={!sidebarOpen}
            visible={hasPermission('nuevaSolicitud')}
          />
          <NavItem 
            icon={<Store className="w-5 h-5" />} 
            label="Proveedores" 
            active={currentModule === 'proveedores'} 
            onClick={() => setCurrentModule('proveedores')}
            collapsed={!sidebarOpen}
            visible={hasPermission('proveedores')}
          />
          <NavItem 
            icon={<DollarSign className="w-5 h-5" />} 
            label="Cotizaciones" 
            active={currentModule === 'cotizaciones'} 
            onClick={() => setCurrentModule('cotizaciones')}
            collapsed={!sidebarOpen}
            visible={hasPermission('cotizaciones')}
          />
          <NavItem 
            icon={<Calculator className="w-5 h-5" />} 
            label="Validación Fiscal" 
            active={currentModule === 'validacionFiscal'} 
            onClick={() => setCurrentModule('validacionFiscal')}
            collapsed={!sidebarOpen}
            visible={hasPermission('validacionFiscal')}
          />
          <NavItem 
            icon={<Settings className="w-5 h-5" />} 
            label="Administración" 
            active={currentModule === 'administracion'} 
            onClick={() => setCurrentModule('administracion')}
            collapsed={!sidebarOpen}
            visible={hasPermission('administracion')}
          />
        </nav>

        {/* Usuario */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-emerald-600 text-white text-xs">
                {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2) || 'U'}
              </AvatarFallback>
            </Avatar>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{ROLE_LABELS[user?.role || '']}</p>
              </div>
            )}
            <Button variant="ghost" size="icon" onClick={logout} className="text-slate-500 hover:text-red-500">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
                <Menu className="w-5 h-5" />
              </Button>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {currentModule === 'dashboard' && 'Dashboard'}
                {currentModule === 'solicitudes' && 'Gestión de Solicitudes'}
                {currentModule === 'nuevaSolicitud' && 'Nueva Solicitud'}
                {currentModule === 'detalleSolicitud' && 'Detalle de Solicitud'}
                {currentModule === 'proveedores' && 'Proveedores'}
                {currentModule === 'cotizaciones' && 'Cotizaciones'}
                {currentModule === 'validacionFiscal' && 'Validación Fiscal CFDI'}
                {currentModule === 'administracion' && 'Administración'}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">3</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {renderModule()}
        </div>
      </main>
    </div>
  );
}

// ==================== COMPONENTES DE NAVEGACIÓN ====================
function NavItem({ icon, label, active, onClick, collapsed, visible }: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  collapsed: boolean;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors",
        active 
          ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400" 
          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700",
        collapsed && "justify-center"
      )}
    >
      {icon}
      {!collapsed && <span className="text-sm font-medium">{label}</span>}
    </button>
  );
}

// ==================== PANTALLA DE LOGIN ====================
function LoginScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error al iniciar sesión');
        return;
      }

      localStorage.setItem('fondo-revolvente-user', JSON.stringify(data.user));
      onLogin(data.user);
      toast.success(`Bienvenido, ${data.user.name}`);
    } catch {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl">Fondo Revolvente</CardTitle>
          <CardDescription>Hospital Civil de Guadalajara</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ingrese su usuario"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingrese su contraseña"
                required
              />
            </div>
            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
              {loading ? 'Verificando...' : 'Iniciar Sesión'}
            </Button>
          </form>
          <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <p className="text-xs text-slate-500 mb-2">Usuarios de demostración:</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><strong>admin</strong> / demo123 (Admin)</div>
              <div><strong>comprador</strong> / demo123 (DSA)</div>
              <div><strong>caa</strong> / demo123 (CAA)</div>
              <div><strong>finanzas</strong> / demo123 (Finanzas)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== MÓDULO: DASHBOARD ====================
function DashboardModule({ user }: { user: User | null }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Solicitudes Activas"
          value={stats?.activeRequests || 0}
          icon={<FileText className="w-6 h-6" />}
          color="emerald"
          trend={stats?.activeRequests && stats.activeRequests > 10 ? 'up' : 'stable'}
        />
        <KPICard
          title="Monto Ejercido"
          value={`$${(stats?.totalAmount || 0).toLocaleString('es-MX')}`}
          subtitle={`de $${MAX_AMOUNT.toLocaleString('es-MX')} máximo`}
          icon={<DollarSign className="w-6 h-6" />}
          color="blue"
          progress={stats?.percentageUsed || 0}
        />
        <KPICard
          title="Tiempo Promedio"
          value={`${stats?.avgCycleTime || 0} días`}
          subtitle="Ciclo de solicitud"
          icon={<Clock className="w-6 h-6" />}
          color="purple"
          trend={stats?.avgCycleTime && stats.avgCycleTime > 30 ? 'down' : 'up'}
        />
        <KPICard
          title="Solicitudes en Alerta"
          value={stats?.alertRequests || 0}
          subtitle="Detenidas >7 días"
          icon={<AlertTriangle className="w-6 h-6" />}
          color="orange"
          alert={stats?.alertRequests && stats.alertRequests > 0}
        />
      </div>

      {/* Solicitudes Recientes */}
      <Card>
        <CardHeader>
          <CardTitle>Solicitudes Recientes</CardTitle>
          <CardDescription>Últimas solicitudes registradas</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Servicio</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats?.recentRequests?.slice(0, 5).map((req) => (
                <TableRow key={req.id}>
                  <TableCell className="font-medium">{req.folio}</TableCell>
                  <TableCell>{req.requestingService}</TableCell>
                  <TableCell>${req.totalAmount.toLocaleString('es-MX')}</TableCell>
                  <TableCell>
                    <StatusBadge status={req.status} />
                  </TableCell>
                  <TableCell>{new Date(req.createdAt).toLocaleDateString('es-MX')}</TableCell>
                </TableRow>
              ))}
              {(!stats?.recentRequests || stats.recentRequests.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-500">
                    No hay solicitudes registradas
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Distribución por Fase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Distribución por Fase</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.requestsByPhase?.map((item) => (
                <div key={item.phase} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      PHASE_INFO[item.phase]?.bgColor || "bg-slate-300"
                    )} />
                    <span className="text-sm">{PHASE_INFO[item.phase]?.name || item.phase}</span>
                  </div>
                  <Badge variant="outline">{item.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alertas del Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.pendingQuotesCount && stats.pendingQuotesCount > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Cotizaciones Pendientes</AlertTitle>
                  <AlertDescription>
                    {stats.pendingQuotesCount} solicitudes requieren más cotizaciones
                  </AlertDescription>
                </Alert>
              )}
              {stats?.alertRequests && stats.alertRequests > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Solicitudes Detenidas</AlertTitle>
                  <AlertDescription>
                    {stats.alertRequests} solicitudes llevan más de 7 días sin movimiento
                  </AlertDescription>
                </Alert>
              )}
              {!stats?.pendingQuotesCount && !stats?.alertRequests && (
                <div className="text-center text-slate-500 py-8">
                  <CheckCircle className="w-12 h-12 mx-auto text-emerald-500 mb-2" />
                  <p>No hay alertas pendientes</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KPICard({ title, value, subtitle, icon, color, progress, trend, alert }: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  progress?: number;
  trend?: 'up' | 'down' | 'stable';
  alert?: boolean;
}) {
  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20',
    purple: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20',
    orange: 'bg-orange-50 text-orange-600 dark:bg-orange-900/20',
  };

  return (
    <Card className={cn(alert && "border-orange-300")}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500 mb-1">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <div className={cn("p-2 rounded-lg", colorClasses[color])}>
            {icon}
          </div>
        </div>
        {progress !== undefined && (
          <div className="mt-4">
            <Progress value={progress} className="h-2" />
          </div>
        )}
        {trend && (
          <div className="mt-2 flex items-center gap-1 text-xs">
            {trend === 'up' && <TrendingUp className="w-3 h-3 text-emerald-500" />}
            {trend === 'down' && <TrendingDown className="w-3 h-3 text-red-500" />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ==================== MÓDULO: SOLICITUDES ====================
function SolicitudesModule({ user, setCurrentModule }: { user: User | null; setCurrentModule: (m: string) => void }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (user?.role === 'COMPRADOR_DSA') {
        params.append('userId', user.id);
        params.append('userRole', user.role);
      }
      
      const res = await fetch(`/api/requests?${params}`);
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = requests.filter(req => 
    req.folio.toLowerCase().includes(search.toLowerCase()) ||
    req.requestingService.toLowerCase().includes(search.toLowerCase()) ||
    req.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por folio, servicio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar por estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="RECEPCIONADO">Recepcionado</SelectItem>
              <SelectItem value="EN_COTIZACION">En Cotización</SelectItem>
              <SelectItem value="AUTORIZADO_CAA">Autorizado CAA</SelectItem>
              <SelectItem value="CERRADO">Cerrado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setCurrentModule('nuevaSolicitud')} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" />
          Nueva Solicitud
        </Button>
      </div>

      {/* Lista de solicitudes */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Folio</TableHead>
                  <TableHead>Servicio Solicitante</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fase</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((req) => (
                  <TableRow key={req.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelectedRequest(req)}>
                    <TableCell className="font-medium text-emerald-600">{req.folio}</TableCell>
                    <TableCell>{req.requestingService}</TableCell>
                    <TableCell className="max-w-xs truncate">{req.description}</TableCell>
                    <TableCell>${req.totalAmount.toLocaleString('es-MX')}</TableCell>
                    <TableCell><StatusBadge status={req.status} /></TableCell>
                    <TableCell><PhaseBadge phase={req.phase} /></TableCell>
                    <TableCell>{new Date(req.createdAt).toLocaleDateString('es-MX')}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedRequest(req); }}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredRequests.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      No se encontraron solicitudes
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog de detalle */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedRequest && (
            <RequestDetailDialog request={selectedRequest} onClose={() => setSelectedRequest(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RequestDetailDialog({ request, onClose }: { request: Request; onClose: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {request.folio}
          <StatusBadge status={request.status} />
        </DialogTitle>
        <DialogDescription>{request.requestingService}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-slate-500">Monto Total</p>
            <p className="text-lg font-semibold">${request.totalAmount.toLocaleString('es-MX')}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Tipo</p>
            <p className="font-medium">{request.assetType}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Creado por</p>
            <p className="font-medium">{request.createdBy?.name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Fecha</p>
            <p className="font-medium">{new Date(request.createdAt).toLocaleDateString('es-MX')}</p>
          </div>
        </div>
        
        <div>
          <p className="text-sm text-slate-500 mb-2">Descripción</p>
          <p className="text-sm">{request.description}</p>
        </div>

        {request.items.length > 0 && (
          <div>
            <p className="text-sm text-slate-500 mb-2">Ítems</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Cantidad</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {request.items.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{item.description}</TableCell>
                    <TableCell>{item.quantity} {item.unit}</TableCell>
                    <TableCell>${item.estimatedPrice.toLocaleString('es-MX')}</TableCell>
                    <TableCell>${item.subtotal.toLocaleString('es-MX')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {request.exceedsLimit && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Excede Límite</AlertTitle>
            <AlertDescription>
              Esta solicitud excede el límite de ${MAX_AMOUNT.toLocaleString('es-MX')}
            </AlertDescription>
          </Alert>
        )}
      </div>
    </>
  );
}

// ==================== MÓDULO: NUEVA SOLICITUD ====================
function NuevaSolicitudModule({ user, setCurrentModule }: { user: User | null; setCurrentModule: (m: string) => void }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    requestingService: '',
    officeNumber: '',
    description: '',
    assetType: 'MATERIAL',
    fiscalYear: new Date().getFullYear(),
  });
  const [items, setItems] = useState<RequestItem[]>([
    { description: '', quantity: 1, unit: 'PZA', estimatedPrice: 0, subtotal: 0 }
  ]);

  const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
  const exceedsLimit = totalAmount > MAX_AMOUNT;

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, unit: 'PZA', estimatedPrice: 0, subtotal: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof RequestItem, value: string | number) => {
    const newItems = [...items];
    (newItems[index] as Record<string, unknown>)[field] = value;
    
    if (field === 'quantity' || field === 'estimatedPrice') {
      const qty = Number(newItems[index].quantity) || 0;
      const price = Number(newItems[index].estimatedPrice) || 0;
      newItems[index].subtotal = qty * price;
    }
    
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.requestingService || !formData.description) {
      toast.error('Complete los campos requeridos');
      return;
    }

    if (items.some(item => !item.description || item.quantity <= 0)) {
      toast.error('Complete todos los ítems correctamente');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items,
          userId: user?.id
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al crear solicitud');
      }

      toast.success(`Solicitud ${data.folio} creada exitosamente`);
      setCurrentModule('solicitudes');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al crear solicitud');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Datos del Solicitante */}
        <Card>
          <CardHeader>
            <CardTitle>Datos del Solicitante</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Servicio / Área Solicitante *</Label>
              <Input
                value={formData.requestingService}
                onChange={(e) => setFormData({ ...formData, requestingService: e.target.value })}
                placeholder="Ej: Urgencias, Cirugía, etc."
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Número de Oficio</Label>
              <Input
                value={formData.officeNumber}
                onChange={(e) => setFormData({ ...formData, officeNumber: e.target.value })}
                placeholder="Ej: OF-2026-001"
              />
            </div>
            <div className="space-y-2">
              <Label>Tipo de Bien/Servicio</Label>
              <Select 
                value={formData.assetType} 
                onValueChange={(v) => setFormData({ ...formData, assetType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MATERIAL">Material</SelectItem>
                  <SelectItem value="SERVICIO">Servicio</SelectItem>
                  <SelectItem value="EQUIPO">Equipo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Ejercicio Fiscal</Label>
              <Input
                type="number"
                value={formData.fiscalYear}
                onChange={(e) => setFormData({ ...formData, fiscalYear: parseInt(e.target.value) })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Concepto de Adquisición */}
        <Card>
          <CardHeader>
            <CardTitle>Concepto de Adquisición</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label>Descripción General de la Compra *</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describa detalladamente el concepto de la adquisición..."
                rows={3}
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Ítems */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Partidas / Ítems</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="w-4 h-4 mr-2" />
              Agregar Ítem
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-start p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div className="col-span-3">
                    <Label className="text-xs">Descripción *</Label>
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      placeholder="Descripción del ítem"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Código</Label>
                    <Input
                      value={item.productCode || ''}
                      onChange={(e) => updateItem(index, 'productCode', e.target.value)}
                      placeholder="Código"
                    />
                  </div>
                  <div className="col-span-1">
                    <Label className="text-xs">Cantidad</Label>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                      min="0"
                    />
                  </div>
                  <div className="col-span-1">
                    <Label className="text-xs">Unidad</Label>
                    <Select value={item.unit} onValueChange={(v) => updateItem(index, 'unit', v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {UNITS.map(u => (
                          <SelectItem key={u} value={u}>{u}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Precio Est.</Label>
                    <Input
                      type="number"
                      value={item.estimatedPrice}
                      onChange={(e) => updateItem(index, 'estimatedPrice', parseFloat(e.target.value) || 0)}
                      min="0"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Subtotal</Label>
                    <p className="font-semibold py-2">${item.subtotal.toLocaleString('es-MX')}</p>
                  </div>
                  <div className="col-span-1 pt-6">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Resumen de monto */}
            <div className="mt-6 p-4 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium">Total Estimado:</span>
                <span className={cn(
                  "text-xl font-bold",
                  exceedsLimit ? "text-red-600" : "text-emerald-600"
                )}>
                  ${totalAmount.toLocaleString('es-MX')}
                </span>
              </div>
              <Progress 
                value={Math.min(100, (totalAmount / MAX_AMOUNT) * 100)} 
                className={cn("h-2", exceedsLimit && "[&>div]:bg-red-500")}
              />
              <p className="text-sm text-slate-500 mt-2">
                {exceedsLimit 
                  ? `⚠️ Excede el límite de $${MAX_AMOUNT.toLocaleString('es-MX')}` 
                  : `$${(MAX_AMOUNT - totalAmount).toLocaleString('es-MX')} disponibles`
                }
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Botones */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => setCurrentModule('solicitudes')}>
            Cancelar
          </Button>
          <Button type="submit" disabled={loading || exceedsLimit} className="bg-emerald-600 hover:bg-emerald-700">
            {loading ? 'Registrando...' : 'Registrar Solicitud'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ==================== MÓDULO: DETALLE SOLICITUD ====================
function DetalleSolicitudModule({ user }: { user: User | null }) {
  // Este módulo se activaría cuando se selecciona una solicitud específica
  return (
    <div className="text-center py-12">
      <p className="text-slate-500">Seleccione una solicitud desde el módulo de Solicitudes</p>
    </div>
  );
}

// ==================== MÓDULO: PROVEEDORES ====================
function ProveedoresModule() {
  const [providers, setProviders] = useState<{ id: string; businessName: string; rfc: string; category?: string; active: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [newProvider, setNewProvider] = useState({
    businessName: '',
    rfc: '',
    category: '',
    phone: '',
    email: '',
    address: ''
  });

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      const res = await fetch('/api/providers');
      const data = await res.json();
      setProviders(data);
    } catch (error) {
      console.error('Error fetching providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const res = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProvider)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error);
      }

      toast.success('Proveedor creado exitosamente');
      setShowDialog(false);
      setNewProvider({ businessName: '', rfc: '', category: '', phone: '', email: '', address: '' });
      fetchProviders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al crear proveedor');
    }
  };

  const filteredProviders = providers.filter(p =>
    p.businessName.toLowerCase().includes(search.toLowerCase()) ||
    p.rfc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar proveedor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setShowDialog(true)} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Proveedor
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre Comercial</TableHead>
                <TableHead>RFC</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600 mx-auto"></div>
                  </TableCell>
                </TableRow>
              ) : filteredProviders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                    No hay proveedores registrados
                  </TableCell>
                </TableRow>
              ) : (
                filteredProviders.map((provider) => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">{provider.businessName}</TableCell>
                    <TableCell className="font-mono text-sm">{provider.rfc}</TableCell>
                    <TableCell>{provider.category || '-'}</TableCell>
                    <TableCell>
                      <Badge variant={provider.active ? "default" : "secondary"}>
                        {provider.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog nuevo proveedor */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Proveedor</DialogTitle>
            <DialogDescription>Registre un nuevo proveedor en el sistema</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProvider} className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre Comercial *</Label>
              <Input
                value={newProvider.businessName}
                onChange={(e) => setNewProvider({ ...newProvider, businessName: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>RFC *</Label>
              <Input
                value={newProvider.rfc}
                onChange={(e) => setNewProvider({ ...newProvider, rfc: e.target.value.toUpperCase() })}
                placeholder="AAAA######XXX"
                maxLength={13}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Categoría</Label>
              <Input
                value={newProvider.category}
                onChange={(e) => setNewProvider({ ...newProvider, category: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input
                value={newProvider.phone}
                onChange={(e) => setNewProvider({ ...newProvider, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={newProvider.email}
                onChange={(e) => setNewProvider({ ...newProvider, email: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>Cancelar</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Guardar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ==================== MÓDULO: COTIZACIONES ====================
function CotizacionesModule({ user }: { user: User | null }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await fetch('/api/requests?status=EN_COTIZACION,COTIZACIONES_COMPLETAS,EN_SELECCION_PROVEEDOR');
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Solicitudes en Cotización</CardTitle>
          <CardDescription>Solicitudes pendientes de cotizaciones</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Monto Est.</TableHead>
                <TableHead>Cotizaciones</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600 mx-auto"></div>
                  </TableCell>
                </TableRow>
              ) : requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    No hay solicitudes pendientes de cotización
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium text-emerald-600">{req.folio}</TableCell>
                    <TableCell className="max-w-xs truncate">{req.description}</TableCell>
                    <TableCell>${req.totalAmount.toLocaleString('es-MX')}</TableCell>
                    <TableCell>
                      <Badge variant={req._count?.quotes && req._count.quotes >= MIN_QUOTES ? "default" : "secondary"}>
                        {req._count?.quotes || 0} / {MIN_QUOTES}
                      </Badge>
                    </TableCell>
                    <TableCell><StatusBadge status={req.status} /></TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setSelectedRequest(req)}>
                        Ver Detalle
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== MÓDULO: VALIDACIÓN FISCAL ====================
function ValidacionFiscalModule({ user }: { user: User | null }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await fetch('/api/requests?status=EN_VALIDACION_CFDI,CFDI_VALIDADO,CFDI_RECHAZADO');
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Validación Fiscal CFDI</CardTitle>
          <CardDescription>Solicitudes pendientes de validación ante SAT</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado CFDI</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600 mx-auto"></div>
                  </TableCell>
                </TableRow>
              ) : requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                    No hay solicitudes pendientes de validación fiscal
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium text-emerald-600">{req.folio}</TableCell>
                    <TableCell>
                      {req.quotes?.find(q => q.isSelected)?.provider?.businessName || '-'}
                    </TableCell>
                    <TableCell>${req.totalAmount.toLocaleString('es-MX')}</TableCell>
                    <TableCell><StatusBadge status={req.status} /></TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Validar CFDI
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== MÓDULO: ADMINISTRACIÓN ====================
function AdministracionModule() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Usuarios
            </CardTitle>
            <CardDescription>Gestión de usuarios y roles</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Administrar Usuarios</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configuración
            </CardTitle>
            <CardDescription>Parámetros del sistema</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Configurar</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Reportes
            </CardTitle>
            <CardDescription>Generación de reportes</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Generar Reportes</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==================== COMPONENTES AUXILIARES ====================
function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status] || { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' };
  const label = STATUS_LABELS[status] || status;

  return (
    <Badge variant="outline" className={cn(colors.bg, colors.text, colors.border, "text-xs")}>
      {label}
    </Badge>
  );
}

function PhaseBadge({ phase }: { phase: string }) {
  const info = PHASE_INFO[phase];
  
  return (
    <Badge variant="outline" className={cn(info?.bgColor, info?.color, "text-xs")}>
      {info?.name || phase}
    </Badge>
  );
}
