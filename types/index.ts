// types/index.ts
export type IdStatus = 'Active' | 'Expired' | 'Pending Renewal';
export type VisaStatus = 'Citizen' | 'Permanent Resident' | 'Visa Holder' | 'None';
export type MaritalStatus = 'Single' | 'Married' | 'Divorced' | 'Widowed';

export interface Child { name: string; dateOfBirth: string }

export interface CitizenProfile {
  profileId: string;
  demo?: boolean; // hidden from the admin list
  secure?: { face?: number[]; passHash?: string; passSalt?: string; resetRequestedAt?: number }; // server-only
  security?: { hasPasscode: boolean; hasFace: boolean }; // sent to the browser instead of `secure`
  photo?: string; // data URL
  personal: {
    fullName: string; dateOfBirth: string; currentAddress: string;
    idStatus: IdStatus; idExpirationDate: string;
    maritalStatus: MaritalStatus; spouseName?: string;
  };
  origin: { bornInUSA: boolean; placeOfBirth: string; nationality?: string; arrivalDate?: string; arrivalReason?: string };
  family: { children: Child[] };
  financial: { totalLiquidBalance: number; creditScore: number; activeLiabilities: number };
  property: { realEstateCount: number; estimatedTotalPropertyValue: number; primaryResidence: string };
  assets: { vehicles: Vehicle[]; firearms: Firearm[] };
  legal: { visaStatus: VisaStatus; convictions: Conviction[] };
  tax: { totalAssessed: number; totalPaid: number; dueDate: string };
  employment?: { position: string; companyName: string; isExecutive: boolean; workers?: number; companyWorth?: number; sharePercent?: number };
  visa?: Visa;
  contact?: { phone: string; email: string; emergencyName: string; emergencyPhone: string };
  bank?: BankAccount[];
  changeRequests?: ChangeRequest[];
}

export type VisaStatus2 = 'Processing' | 'Approved' | 'Denied' | 'Expired' | 'Revoked';
export interface Visa { type: string; status: VisaStatus2; appliedDate: string; expiryDate: string; note: string; advice: string }

export interface BankAccount { bankName: string; accountName: string; accountNumber: string }
export interface ChangeRequest {
  id: string; field: string; oldValue: string; newValue: string;
  status: 'pending' | 'approved' | 'rejected'; createdAt: number; decidedAt?: number;
}
export interface Vehicle { make: string; model: string; year: number; plateNumber: string; registrationStatus: 'Valid' | 'Expired' | 'Suspended' }
export interface Firearm { type: string; make: string; caliber: string; registrationId: string }
export interface Conviction { offense: string; date: string; severity: 'Misdemeanor' | 'Felony' | 'Infraction'; status: 'Active' | 'Served' | 'Expunged' }
