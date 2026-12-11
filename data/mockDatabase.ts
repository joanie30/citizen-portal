// data/mockDatabase.ts  (fictional test profiles, hidden from the admin list)
import { CitizenProfile } from '@/types';

export const mockDatabase: Record<string, CitizenProfile> = {
  'US-99283-A': {
    profileId: 'US-99283-A',
    demo: true,
    personal: { fullName: 'Johnathan R. Doe', dateOfBirth: '1985-04-12', currentAddress: '1234 Maple Street, Austin, TX 78701', idStatus: 'Expired', idExpirationDate: '2025-04-12', maritalStatus: 'Married', spouseName: 'Claire Doe' },
    origin: { bornInUSA: true, placeOfBirth: 'Dallas, TX' },
    family: { children: [{ name: 'Mia Doe', dateOfBirth: '2014-09-02' }, { name: 'Leo Doe', dateOfBirth: '2018-03-21' }] },
    financial: { totalLiquidBalance: 45230.5, creditScore: 742, activeLiabilities: 12500 },
    property: { realEstateCount: 1, estimatedTotalPropertyValue: 450000, primaryResidence: '1234 Maple Street, Austin, TX 78701' },
    assets: {
      vehicles: [
        { make: 'Tesla', model: 'Model 3', year: 2023, plateNumber: 'TX-992-EV', registrationStatus: 'Valid' },
        { make: 'Ford', model: 'F-150', year: 2018, plateNumber: 'TX-112-FD', registrationStatus: 'Expired' },
      ],
      firearms: [{ type: 'Handgun', make: 'Glock', caliber: '9mm', registrationId: 'FP-TX-8832' }],
    },
    tax: { totalAssessed: 18400, totalPaid: 11200, dueDate: '2026-12-31' },
    legal: { visaStatus: 'Citizen', convictions: [{ offense: 'Speeding', date: '2021-08-14', severity: 'Infraction', status: 'Served' }] },
  },
  'US-44102-B': {
    profileId: 'US-44102-B',
    demo: true,
    personal: { fullName: 'Elena M. Rodriguez', dateOfBirth: '1992-11-30', currentAddress: '5678 Oak Avenue, Miami, FL 33101', idStatus: 'Active', idExpirationDate: '2028-11-30', maritalStatus: 'Single' },
    origin: { bornInUSA: false, placeOfBirth: 'Bogotá, Colombia', arrivalDate: '2012-08-15', arrivalReason: 'Study' },
    family: { children: [] },
    financial: { totalLiquidBalance: 120500, creditScore: 810, activeLiabilities: 210000 },
    property: { realEstateCount: 2, estimatedTotalPropertyValue: 850000, primaryResidence: '5678 Oak Avenue, Miami, FL 33101' },
    assets: { vehicles: [{ make: 'Porsche', model: 'Cayenne', year: 2022, plateNumber: 'FL-441-PR', registrationStatus: 'Valid' }], firearms: [] },
    tax: { totalAssessed: 31250, totalPaid: 31250, dueDate: '2027-04-15' },
    legal: { visaStatus: 'Permanent Resident', convictions: [] },
  },
  'US-70451-C': {
    profileId: 'US-70451-C',
    demo: true,
    personal: { fullName: 'Marcus T. Bello', dateOfBirth: '1989-02-03', currentAddress: '910 Lakeview Drive, Denver, CO 80202', idStatus: 'Pending Renewal', idExpirationDate: '2026-12-01', maritalStatus: 'Divorced' },
    origin: { bornInUSA: false, placeOfBirth: 'Lagos, Nigeria', arrivalDate: '2019-05-10', arrivalReason: 'Work' },
    family: { children: [{ name: 'Ada Bello', dateOfBirth: '2016-12-11' }] },
    financial: { totalLiquidBalance: 8400.75, creditScore: 655, activeLiabilities: 15200 },
    property: { realEstateCount: 0, estimatedTotalPropertyValue: 0, primaryResidence: 'Rented' },
    assets: { vehicles: [{ make: 'Honda', model: 'Civic', year: 2016, plateNumber: 'CO-318-HC', registrationStatus: 'Suspended' }], firearms: [] },
    tax: { totalAssessed: 6900, totalPaid: 2100, dueDate: '2026-10-15' },
    legal: { visaStatus: 'Visa Holder', convictions: [{ offense: 'Petty Theft', date: '2015-06-20', severity: 'Felony', status: 'Expunged' }] },
  },
};
