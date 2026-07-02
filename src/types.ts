export type RepairStatus = 'PENDING' | 'REPAIRING' | 'COMPLETED' | 'DELIVERED';

export interface RepairJob {
  id: string;
  customerName: string;
  customerPhone: string;
  deviceType: string;
  deviceName: string;
  deviceModel: string;
  serialNumber: string;
  issueDescription: string;
  accessories?: string;
  condition?: string;
  technicianNotes?: string;
  estimatedPrice: number;
  finalPrice?: number;
  status: RepairStatus;
  createdAt: string;
  updatedAt: string;
}
