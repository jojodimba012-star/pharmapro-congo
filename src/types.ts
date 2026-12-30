import {
  BabyProfile,
  DeliveryOrder,
  HealthTontine,
  PhClient,
  PharmacistAppointment,
  SupplierOrder,
  WhatsAppReminderLog,
} from './typesPharma';

export type PharmacySize = 'petite' | 'grande';

export type SubscriptionPlan = 'mensuel' | 'trimestriel' | 'annuel';

export type PaymentMethod = 'especes' | 'mtn_momo' | 'airtel_money';

export type SubscriptionStatus =
  | 'en_attente_installation'
  | 'en_cours_installation'
  | 'essai'
  | 'actif'
  | 'expire'
  | 'bloque';

export type UserRole =
  | 'proprietaire'
  | 'pharmacien'
  | 'vendeur'
  | 'gestionnaire_stock';

export type TopView = 'accueil' | 'pharmapro' | 'superadmin';

export type PharmaTab =
  | 'dashboard'
  | 'stocks'
  | 'stock_commandes'
  | 'inventaire'
  | 'peremptions'
  | 'ventes'
  | 'livraisons'
  | 'clients'
  | 'abonnements_chroniques'
  | 'fidelite'
  | 'rendez_vous'
  | 'espace_bebe'
  | 'tontine'
  | 'equipe'
  | 'journal'
  | 'abonnement'
  | 'parametres';

export interface PharmacyAccount {
  id: string;
  name: string;
  ownerName: string;
  district: string; // Quartier
  city: string;
  phone: string;
  email?: string;
  size: PharmacySize;
  installationFee: number; // 50000 ou 75000 FCFA
  installationPaid: boolean;
  installationPaidAt?: string;
  installationPaymentMethod?: PaymentMethod;
  trialStartDate?: string;
  trialEndDate?: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  installationDone?: boolean;
  commissioningDone?: boolean;
  trainingDone?: boolean;
  trainingDate?: string;
  trainedPeople?: string;
  isBlocked?: boolean;
  autoOrderEnabled?: boolean;
  isOnDutyToday?: boolean;
  whatsappRemindersEnabled?: boolean;
  whatsappTemplate?: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  accountId: string;
  name: string;
  phone: string;
  password: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  accountId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  kind: 'vente' | 'stock' | 'equipe' | 'inventaire' | 'abonnement';
  createdAt: string;
}

export type MedicineCategory =
  | 'Antibiotique'
  | 'Antalgique'
  | 'Vitamine'
  | 'Antipaludique'
  | 'Anti-inflammatoire'
  | 'Sirop'
  | 'Dermatologie'
  | 'Cardiologie'
  | 'Diabète'
  | 'Gastro-entérologie'
  | 'Autre';

export interface Medicine {
  id: string;
  accountId: string;
  name: string;
  category: MedicineCategory;
  quantity: number;
  purchasePrice: number; // Prix d'achat en FCFA (visible Propriétaire uniquement)
  sellingPrice: number; // Prix de vente en FCFA
  supplier: string;
  expirationDate: string; // YYYY-MM-DD
  updatedAt: string;
}

export interface Sale {
  id: string;
  accountId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  unitPrice: number; // FCFA
  unitCost: number; // FCFA (masqué aux employés)
  totalPrice: number; // FCFA
  profit: number; // FCFA (visible Propriétaire uniquement)
  paymentMethod: PaymentMethod;
  sellerId: string;
  sellerName: string;
  createdAt: string; // ISO string
}

export interface PaymentRecord {
  id: string;
  accountId: string;
  accountName: string;
  kind: 'installation' | 'abonnement';
  label: string;
  amount: number; // FCFA
  method: PaymentMethod;
  plan?: SubscriptionPlan;
  createdAt: string; // ISO string
}

export type RequestStatus = 'en_attente' | 'validee' | 'refusee';

export type RequestKind = 'nouvelle_pharmacie' | 'reabonnement';

export interface SubscriptionRequest {
  id: string;
  kind: RequestKind;
  accountId?: string;
  pharmacyName: string;
  ownerName: string;
  district: string;
  city: string;
  phone: string;
  requestedPlan?: SubscriptionPlan;
  paymentMethod?: PaymentMethod;
  status: RequestStatus;
  createdAt: string;
  processedAt?: string;
}

export interface ChronicSubscription {
  id: string;
  accountId: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  disease: 'Tension' | 'Diabète' | 'Asthme' | 'Autre';
  packType: 'tension' | 'diabete' | 'asthme';
  packName: string;
  monthlyPrice: number;
  startDate: string;
  renewalDay: number;
  status: 'actif' | 'a_renouveler';
  preparedThisMonth: boolean;
  createdAt: string;
}

export interface AppState {
  accounts: PharmacyAccount[];
  members: TeamMember[];
  activityLogs: ActivityLog[];
  medicines: Medicine[];
  sales: Sale[];
  payments: PaymentRecord[];
  requests: SubscriptionRequest[];
  clients: PhClient[];
  chronicSubscriptions: ChronicSubscription[];
  supplierOrders: SupplierOrder[];
  deliveryOrders: DeliveryOrder[];
  whatsappReminders: WhatsAppReminderLog[];
  appointments: PharmacistAppointment[];
  babyProfiles: BabyProfile[];
  tontines: HealthTontine[];
  activePharmaAccountId: string;
  currentUserId: string | null;
}

export interface PlanOption {
  id: SubscriptionPlan;
  label: string;
  typeName: string;
  price: number;
  regularPrice?: number;
  durationDays: number;
  buttonLabel: string;
  activationMessage: string;
}

export const PHARMAPRO_PLANS: PlanOption[] = [
  {
    id: 'mensuel',
    label: '1 mois',
    typeName: 'Mensuel',
    price: 15000,
    durationDays: 30,
    buttonLabel: 'Activer 1 mois - 15.000 FCFA',
    activationMessage: 'Abonnement mensuel activé pour 1 mois',
  },
  {
    id: 'trimestriel',
    label: '3 mois',
    typeName: 'Trimestriel',
    price: 35000,
    regularPrice: 45000,
    durationDays: 90,
    buttonLabel: 'Activer 3 mois - 35.000 FCFA',
    activationMessage: 'Abonnement trimestriel activé pour 3 mois',
  },
  {
    id: 'annuel',
    label: '1 an',
    typeName: 'Annuel',
    price: 120000,
    regularPrice: 180000,
    durationDays: 365,
    buttonLabel: 'Activer 1 an - 120.000 FCFA',
    activationMessage: 'Abonnement annuel activé pour 1 an',
  },
];

export const INSTALLATION_FEES: Record<PharmacySize, number> = {
  petite: 50000,
  grande: 75000,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  proprietaire: 'Propriétaire / Gérant',
  pharmacien: 'Pharmacien / Pharmacienne',
  vendeur: 'Vendeur / Caissier',
  gestionnaire_stock: 'Gestionnaire de stock',
};

export const ROLE_SHORT_LABELS: Record<UserRole, string> = {
  proprietaire: 'Propriétaire',
  pharmacien: 'Pharmacien',
  vendeur: 'Vendeur',
  gestionnaire_stock: 'Gestionnaire de stock',
};

export const PHARMAPRO_CATEGORIES: MedicineCategory[] = [
  'Antibiotique',
  'Antalgique',
  'Vitamine',
  'Antipaludique',
  'Anti-inflammatoire',
  'Sirop',
  'Dermatologie',
  'Cardiologie',
  'Diabète',
  'Gastro-entérologie',
  'Autre',
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  especes: 'Espèces',
  mtn_momo: 'MTN MoMo',
  airtel_money: 'Airtel Money',
};

export const LOGO_URL = '/assets/aistudio/IMG-20261229-WA0105_1ad89738.jpg';
