
export enum ApplicationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  COLLECTED = 'COLLECTED'
}

export enum VehicleType {
  CAR = 'CAR',
  MOTORCYCLE = 'MOTORCYCLE'
}

export type UserRole = 'student' | 'staff';

export interface User {
  id: string;
  name: string;
  studentId: string;
  faculty: string;
  phone: string;
  email: string;
  role?: UserRole;
}

export interface NRApplication {
  id: string;
  userId: string;
  studentName: string;
  studentId: string;
  faculty: string;
  phone: string;
  vehicleType: VehicleType;
  vehicleMakeModel: string;
  plateNumber: string;
  roadTaxExpiry: string;
  status: ApplicationStatus;
  submissionDate: string;
  documents: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export type AppView = 
  | 'homepage' 
  | 'login' 
  | 'signup' 
  | 'procedure' 
  | 'eligibility' 
  | 'apply-step1' 
  | 'apply-step2' 
  | 'apply-step3' 
  | 'apply-step4' 
  | 'important-dates' 
  | 'dashboard' 
  | 'staff-portal'
  | 'profile' 
  | 'esticker' 
  | 'status'
  | 'feedback';
