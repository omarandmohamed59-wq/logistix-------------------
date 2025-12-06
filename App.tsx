import React, { useState, useEffect, useCallback } from 'react';
import { User, UserRole, Shipment, ShipmentStatus } from './types';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { StatusBadge } from './components/StatusBadge';
import { StatCard } from './components/StatCard';
import { getBusinessInsights } from './services/geminiService';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  Plus, 
  LogOut, 
  Truck, 
  Search, 
  Wallet,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles
} from 'lucide-react';

// --- MOCK DATA ---
const MOCK_ADMIN: User = { id: 'admin1', name: 'المدير العام', email: 'admin@logistix.com', role: UserRole.ADMIN };
const INITIAL_CLIENTS: User[] = [
  { id: 'c1', name: 'شركة النور', email: 'noor@company.com', role: UserRole.CLIENT, balance: 1500, phone: '01000000001' },
  { id: 'c2', name: 'متجر السعادة', email: 'happy@store.com', role: UserRole.CLIENT, balance: 320, phone: '01200000002' },
];
const INITIAL_SHIPMENTS: Shipment[] = [
  { id: 's1', trackingNumber: 'TRK-1001', senderId: 'c1', senderName: 'شركة النور', receiverName: 'أحمد محمد', receiverPhone: '0111222333', receiverAddress: 'القاهرة، المعادي', content: 'إلكترونيات', status: ShipmentStatus.DELIVERED, cost: 50, dateCreated: '2023-10-25' },
  { id: 's2', trackingNumber: 'TRK-1002', senderId: 'c1', senderName: 'شركة النور', receiverName: 'منى علي', receiverPhone: '0155555555', receiverAddress: 'الجيزة، الدقي', content: 'ملابس', status: ShipmentStatus.PENDING, cost: 35, dateCreated: '2023-10-26' },
  { id: 's3', trackingNumber: 'TRK-1003', senderId: 'c2', senderName: 'متجر السعادة', receiverName: 'كريم حسن', receiverPhone: '0109998887', receiverAddress: 'الإسكندرية، سموحة', content: 'كتب', status: ShipmentStatus.IN_TRANSIT, cost: 45, dateCreated: '2023-10-27' },
];

export default function App() {
  // State
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<User[]>(INITIAL_CLIENTS);
  const [shipments, setShipments] = useState<Shipment[]>(INITIAL_SHIPMENTS);
  const [view, setView] = useState<'dashboard' | 'shipments' | 'clients' | 'track'>('dashboard');
  
  // Modals & Forms State
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [showAddShipmentModal, setShowAddShipmentModal] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  
  // New Shipment Form State
  const [newShipment, setNewShipment] = useState({
    receiverName: '',
    receiverPhone: '',
    receiverAddress: '',
    content: '',
    cost: 0
  });

  // Tracking State
  const [trackingSearch, setTrackingSearch] = useState('');
  const [trackingResult, setTrackingResult] = useState<Shipment | null>(null);

  // AI State
  const [aiInsight, setAiInsight] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);

  // --- ACTIONS ---

  const handleLogin = (role: UserRole) => {
    if (role === UserRole.ADMIN) setUser(MOCK_ADMIN);
    else setUser(clients[0]); // Default to first client for demo
    setView('dashboard');
    setAiInsight('');
  };

  const handleLogout = () => {
    setUser(null);
    setAiInsight('');
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    const newClient: User = {
      id: `c${clients.length + 1}`,
      name: newClientName,
      email: newClientEmail,
      role: UserRole.CLIENT,
      balance: 0,
      phone: ''
    };
    setClients([...clients, newClient]);
    setShowAddClientModal(false);
    setNewClientName('');
    setNewClientEmail('');
  };

  const handleAddShipment = (e: React.FormEvent) => {
    e.preventDefault();
    const sender = user?.role === UserRole.CLIENT ? user : clients[0]; // Admin adds for first client by default in this simple demo, or we could add a selector
    
    const shipment: Shipment = {
      id: `s${shipments.length + 1}`,
      trackingNumber: `TRK-${1000 + shipments.length + 1}`,
      senderId: sender.id,
      senderName: sender.name,
      receiverName: newShipment.receiverName,
      receiverPhone: newShipment.receiverPhone,
      receiverAddress: newShipment.receiverAddress,
      content: newShipment.content,
      status: ShipmentStatus.PENDING,
      cost: Number(newShipment.cost),
      dateCreated: new Date().toISOString().split('T')[0]
    };

    setShipments([shipment, ...shipments]);
    setShowAddShipmentModal(false);
    setNewShipment({ receiverName: '', receiverPhone: '', receiverAddress: '', content: '', cost: 0 });
  };

  const handleUpdateStatus = (id: string, newStatus: ShipmentStatus) => {
    setShipments(shipments.map(s => s.id === id ? { ...s, status: newStatus } : s));
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const found = shipments.find(s => s.trackingNumber.toLowerCase() === trackingSearch.toLowerCase());
    setTrackingResult(found || null);
  };

  const generateAiInsight = async () => {
    if (!user) return;
    setLoadingAi(true);
    // Filter shipments based on role
    const relevantShipments = user.role === UserRole.ADMIN 
      ? shipments 
      : shipments.filter(s => s.senderId === user.id);
      
    const insight = await getBusinessInsights(relevantShipments, user.role);
    setAiInsight(insight);
    setLoadingAi(false);
  };

  // --- COMPUTED DATA ---

  const myShipments = user?.role === UserRole.ADMIN 
    ? shipments 
    : shipments.filter(s => s.senderId === user?.id);

  const stats = {
    total: myShipments.length,
    delivered: myShipments.filter(s => s.status === ShipmentStatus.DELIVERED).length,
    pending: myShipments.filter(s => s.status === ShipmentStatus.PENDING).length,
    returned: myShipments.filter(s => s.status === ShipmentStatus.RETURNED).length,
    balance: user?.balance || 0
  };

  // --- RENDER ---

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
          <div className="mb-6 flex justify-center">
             <div className="bg-blue-600 p-4 rounded-full">
               <Truck className="w-12 h-12 text-white" />
             </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">LogistiX</h1>
          <p className="text-gray-500 mb-8">نظام إدارة الشحن الذكي</p>
          
          <div className="space-y-4">
            <Button onClick={() => handleLogin(UserRole.ADMIN)} fullWidth className="h-12 text-lg">
              دخول كمدير (Admin)
            </Button>
            <Button onClick={() => handleLogin(UserRole.CLIENT)} variant="outline" fullWidth className="h-12 text-lg">
              دخول كعميل (Client)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-l border-gray-200 hidden md:flex flex-col fixed h-full z-10">
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Truck className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-800">LogistiX</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setView('dashboard')}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${view === 'dashboard' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            لوحة التحكم
          </button>
          
          <button 
            onClick={() => setView('shipments')}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${view === 'shipments' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Package className="w-5 h-5" />
            الشحنات
          </button>

          {user.role === UserRole.ADMIN && (
            <button 
              onClick={() => setView('clients')}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${view === 'clients' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Users className="w-5 h-5" />
              العملاء
            </button>
          )}

          <button 
            onClick={() => setView('track')}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${view === 'track' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Search className="w-5 h-5" />
            تتبع شحنة
          </button>
        </nav>

        <div className="p-4 border-t border-gray-100">
           <div className="mb-4 px-2">
              <p className="text-sm text-gray-500">مرحباً،</p>
              <p className="font-bold text-gray-800 truncate">{user.name}</p>
           </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            تسجيل خروج
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:mr-64 p-4 md:p-8 overflow-y-auto">
        
        {/* Mobile Header */}
        <div className="md:hidden flex justify-between items-center mb-6 bg-white p-4 rounded-xl shadow-sm">
           <div className="flex items-center gap-2">
             <Truck className="text-blue-600" />
             <span className="font-bold">LogistiX</span>
           </div>
           <button onClick={handleLogout} className="text-red-600"><LogOut size={20} /></button>
        </div>

        {view === 'dashboard' && (
          <div className="space-y-6">
            <header className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">لوحة التحكم</h1>
                <p className="text-gray-500">نظرة عامة على نشاطك</p>
              </div>
              <div className="flex gap-2">
                 {user.role === UserRole.CLIENT && (
                   <Button onClick={() => setShowAddShipmentModal(true)} className="flex items-center gap-2 shadow-lg shadow-blue-200">
                     <Plus size={18} /> إضافة شحنة
                   </Button>
                 )}
                 {user.role === UserRole.ADMIN && (
                   <Button onClick={() => setShowAddShipmentModal(true)} className="flex items-center gap-2 shadow-lg shadow-blue-200">
                     <Plus size={18} /> إضافة شحنة
                   </Button>
                 )}
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard 
                title="إجمالي الشحنات" 
                value={stats.total} 
                icon={<Package className="text-blue-600 w-6 h-6" />} 
                colorClass="bg-blue-600"
              />
              <StatCard 
                title="تم التسليم" 
                value={stats.delivered} 
                icon={<CheckCircle className="text-green-600 w-6 h-6" />} 
                colorClass="bg-green-600"
              />
              <StatCard 
                title="قيد الانتظار" 
                value={stats.pending} 
                icon={<Clock className="text-yellow-600 w-6 h-6" />} 
                colorClass="bg-yellow-600"
              />
              {user.role === UserRole.CLIENT ? (
                 <StatCard 
                  title="الرصيد الحالي" 
                  value={`${stats.balance} ج.م`} 
                  icon={<Wallet className="text-purple-600 w-6 h-6" />} 
                  colorClass="bg-purple-600"
                />
              ) : (
                <StatCard 
                  title="المرتجعات" 
                  value={stats.returned} 
                  icon={<XCircle className="text-red-600 w-6 h-6" />} 
                  colorClass="bg-red-600"
                />
              )}
            </div>

            {/* AI Insight Section */}
            <div className="bg-gradient-to-l from-indigo-50 to-white p-6 rounded-2xl border border-indigo-100 shadow-sm">
               <div className="flex justify-between items-start mb-4">
                 <div className="flex items-center gap-2">
                    <Sparkles className="text-indigo-600" />
                    <h3 className="text-lg font-bold text-indigo-900">المحلل الذكي</h3>
                 </div>
                 <Button onClick={generateAiInsight} variant="secondary" className="text-xs">
                    {loadingAi ? 'جاري التحليل...' : 'تحديث التحليل'}
                 </Button>
               </div>
               
               {aiInsight ? (
                 <div className="text-gray-700 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-indigo-50 text-sm">
                   {aiInsight}
                 </div>
               ) : (
                 <p className="text-gray-500 text-sm">اضغط على "تحديث التحليل" للحصول على ملخص ذكي لأداء العمل ونصائح التحسين.</p>
               )}
            </div>

            {/* Recent Shipments Table Preview */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
               <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                 <h3 className="font-bold text-gray-800">أحدث الشحنات</h3>
                 <button onClick={() => setView('shipments')} className="text-blue-600 text-sm hover:underline">عرض الكل</button>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-right text-sm">
                   <thead className="bg-gray-50 text-gray-500">
                     <tr>
                       <th className="p-3 font-medium">رقم التتبع</th>
                       <th className="p-3 font-medium">المستلم</th>
                       <th className="p-3 font-medium">الحالة</th>
                       <th className="p-3 font-medium">التاريخ</th>
                     </tr>
                   </thead>
                   <tbody>
                     {myShipments.slice(0, 5).map(shipment => (
                       <tr key={shipment.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                         <td className="p-3 font-mono text-gray-600">{shipment.trackingNumber}</td>
                         <td className="p-3 text-gray-800">{shipment.receiverName}</td>
                         <td className="p-3"><StatusBadge status={shipment.status} /></td>
                         <td className="p-3 text-gray-500">{shipment.dateCreated}</td>
                       </tr>
                     ))}
                     {myShipments.length === 0 && (
                       <tr>
                         <td colSpan={4} className="p-6 text-center text-gray-400">لا توجد شحنات حتى الآن</td>
                       </tr>
                     )}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        )}

        {view === 'shipments' && (
          <div className="space-y-6">
            <header className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-gray-800">سجل الشحنات</h1>
              <Button onClick={() => setShowAddShipmentModal(true)} className="flex items-center gap-2">
                <Plus size={18} /> إضافة شحنة
              </Button>
            </header>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                    <tr>
                      <th className="p-4 font-medium">رقم التتبع</th>
                      <th className="p-4 font-medium">المرسل</th>
                      <th className="p-4 font-medium">المستلم</th>
                      <th className="p-4 font-medium">المحتوى</th>
                      <th className="p-4 font-medium">العنوان</th>
                      <th className="p-4 font-medium">الحالة</th>
                      <th className="p-4 font-medium">التكلفة</th>
                      {user.role === UserRole.ADMIN && <th className="p-4 font-medium">إجراءات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {myShipments.map(shipment => (
                      <tr key={shipment.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 font-mono font-medium text-blue-600">{shipment.trackingNumber}</td>
                        <td className="p-4 text-gray-800">{shipment.senderName}</td>
                        <td className="p-4">
                          <div className="font-medium text-gray-800">{shipment.receiverName}</div>
                          <div className="text-xs text-gray-400">{shipment.receiverPhone}</div>
                        </td>
                        <td className="p-4 text-gray-600">{shipment.content}</td>
                        <td className="p-4 text-gray-600 truncate max-w-xs">{shipment.receiverAddress}</td>
                        <td className="p-4"><StatusBadge status={shipment.status} /></td>
                        <td className="p-4 font-medium text-gray-800">{shipment.cost} ج.م</td>
                        {user.role === UserRole.ADMIN && (
                          <td className="p-4">
                            <select 
                              className="bg-white border border-gray-300 text-gray-700 text-xs rounded p-1 focus:ring-blue-500 focus:border-blue-500"
                              value={shipment.status}
                              onChange={(e) => handleUpdateStatus(shipment.id, e.target.value as ShipmentStatus)}
                            >
                              {Object.values(ShipmentStatus).map(s => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {view === 'clients' && user.role === UserRole.ADMIN && (
          <div className="space-y-6">
            <header className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-gray-800">إدارة العملاء</h1>
              <Button onClick={() => setShowAddClientModal(true)} className="flex items-center gap-2">
                <Plus size={18} /> إضافة عميل
              </Button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {clients.map(client => (
                <div key={client.id} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 p-3 rounded-full text-purple-600">
                      <Users size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800 text-lg">{client.name}</h3>
                      <p className="text-sm text-gray-500">{client.email}</p>
                    </div>
                  </div>
                  <div className="mt-2 pt-4 border-t border-gray-50 flex justify-between items-center">
                    <span className="text-gray-500 text-sm">الرصيد الحالي</span>
                    <span className="font-bold text-green-600 text-lg">{client.balance} ج.م</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" className="flex-1 text-sm">التفاصيل</Button>
                    <Button variant="outline" className="flex-1 text-sm">تعديل</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'track' && (
           <div className="max-w-2xl mx-auto space-y-8 mt-10">
             <div className="text-center space-y-2">
               <h1 className="text-3xl font-bold text-gray-800">تتبع شحنتك</h1>
               <p className="text-gray-500">أدخل رقم الشحنة لمعرفة حالتها الحالية</p>
             </div>
             
             <form onSubmit={handleTrack} className="flex gap-2">
               <Input 
                 placeholder="مثال: TRK-1001" 
                 value={trackingSearch}
                 onChange={(e) => setTrackingSearch(e.target.value)}
                 className="flex-1 text-lg py-3"
               />
               <Button type="submit" className="px-8 h-[46px] mb-3">بحث</Button>
             </form>

             {trackingResult && (
               <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-md animate-fade-in">
                 <div className="flex justify-between items-start mb-6 border-b border-gray-100 pb-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">رقم الشحنة</p>
                      <h2 className="text-2xl font-mono font-bold text-blue-600">{trackingResult.trackingNumber}</h2>
                    </div>
                    <StatusBadge status={trackingResult.status} />
                 </div>
                 
                 <div className="space-y-4">
                   <div className="flex justify-between">
                     <span className="text-gray-500">المرسل:</span>
                     <span className="font-medium">{trackingResult.senderName}</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-gray-500">المستلم:</span>
                     <span className="font-medium">{trackingResult.receiverName}</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-gray-500">العنوان:</span>
                     <span className="font-medium">{trackingResult.receiverAddress}</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-gray-500">تاريخ الإنشاء:</span>
                     <span className="font-medium">{trackingResult.dateCreated}</span>
                   </div>
                 </div>
               </div>
             )}
             
             {trackingSearch && !trackingResult && (
                <div className="text-center text-gray-400 mt-4">
                  أدخل رقم تتبع صحيح للبحث
                </div>
             )}
           </div>
        )}

      </main>

      {/* --- MODALS --- */}

      {/* Add Client Modal */}
      {showAddClientModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-4">إضافة عميل جديد</h2>
            <form onSubmit={handleAddClient} className="space-y-4">
              <Input label="اسم الشركة / العميل" required value={newClientName} onChange={e => setNewClientName(e.target.value)} />
              <Input label="البريد الإلكتروني" type="email" required value={newClientEmail} onChange={e => setNewClientEmail(e.target.value)} />
              <div className="flex gap-2 mt-6">
                <Button type="button" variant="secondary" onClick={() => setShowAddClientModal(false)} className="flex-1">إلغاء</Button>
                <Button type="submit" className="flex-1">حفظ</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Shipment Modal */}
      {showAddShipmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">إضافة شحنة جديدة</h2>
            <form onSubmit={handleAddShipment} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input label="اسم المستلم" required value={newShipment.receiverName} onChange={e => setNewShipment({...newShipment, receiverName: e.target.value})} />
                <Input label="رقم الهاتف" required value={newShipment.receiverPhone} onChange={e => setNewShipment({...newShipment, receiverPhone: e.target.value})} />
              </div>
              <Input label="العنوان بالتفصيل" required value={newShipment.receiverAddress} onChange={e => setNewShipment({...newShipment, receiverAddress: e.target.value})} />
              <Input label="محتوى الشحنة" required value={newShipment.content} onChange={e => setNewShipment({...newShipment, content: e.target.value})} />
              <Input label="تكلفة الشحن (ج.م)" type="number" required value={newShipment.cost} onChange={e => setNewShipment({...newShipment, cost: Number(e.target.value)})} />
              
              <div className="flex gap-2 mt-6">
                <Button type="button" variant="secondary" onClick={() => setShowAddShipmentModal(false)} className="flex-1">إلغاء</Button>
                <Button type="submit" className="flex-1">إضافة الشحنة</Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}