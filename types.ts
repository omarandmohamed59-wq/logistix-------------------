export enum UserRole {
  ADMIN = 'ADMIN',
  CLIENT = 'CLIENT'
}

export enum ShipmentStatus {
  PENDING = 'قيد الانتظار',
  PICKED_UP = 'تم الاستلام',
  IN_TRANSIT = 'جاري التوصيل',
  DELIVERED = 'تم التسليم',
  RETURNED = 'مرتجع',
  CANCELLED = 'ملغي'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  balance?: number; // Only for clients
  phone?: string;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  senderId: string; // The client ID who sent it
  senderName: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  content: string;
  status: ShipmentStatus;
  cost: number;
  dateCreated: string;
  notes?: string;
}

export interface DashboardStats {
  totalShipments: number;
  delivered: number;
  pending: number;
  returned: number;
  totalRevenue?: number; // Admin only
}