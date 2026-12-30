import { PharmaTab, UserRole } from '../types';

export interface RolePermissions {
  canSeePurchaseAndProfit: boolean; // UNIQUEMENT Propriétaire
  canSeeTotalPharmacyRevenue: boolean; // UNIQUEMENT Propriétaire
  canSeeAllSales: boolean; // UNIQUEMENT Propriétaire
  canSeeSalesHistory: boolean; // false pour Gestionnaire de stock
  canSell: boolean; // Propriétaire, Pharmacien, Vendeur
  canAddEditMedicine: boolean; // Propriétaire, Pharmacien, Gestionnaire de stock
  canDeleteMedicine: boolean; // UNIQUEMENT Propriétaire
  canSeeExpiryAlerts: boolean; // Propriétaire, Pharmacien, Gestionnaire de stock
  canDoInventory: boolean; // Propriétaire, Gestionnaire de stock
  canManageTeam: boolean; // UNIQUEMENT Propriétaire
  canSeeActivityLog: boolean; // UNIQUEMENT Propriétaire
  canManageSubscription: boolean; // UNIQUEMENT Propriétaire
  canSeeTotalStockCount: boolean; // false pour Vendeur !
  allowedTabs: PharmaTab[];
  defaultTab: PharmaTab;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case 'proprietaire':
      return {
        canSeePurchaseAndProfit: true,
        canSeeTotalPharmacyRevenue: true,
        canSeeAllSales: true,
        canSeeSalesHistory: true,
        canSell: true,
        canAddEditMedicine: true,
        canDeleteMedicine: true,
        canSeeExpiryAlerts: true,
        canDoInventory: true,
        canManageTeam: true,
        canSeeActivityLog: true,
        canManageSubscription: true,
        canSeeTotalStockCount: true,
        allowedTabs: [
          'dashboard',
          'stocks',
          'stock_commandes',
          'inventaire',
          'peremptions',
          'ventes',
          'livraisons',
          'clients',
          'abonnements_chroniques',
          'fidelite',
          'rendez_vous',
          'espace_bebe',
          'tontine',
          'equipe',
          'journal',
          'abonnement',
          'parametres',
        ],
        defaultTab: 'dashboard',
      };
    case 'pharmacien':
      return {
        canSeePurchaseAndProfit: false,
        canSeeTotalPharmacyRevenue: false,
        canSeeAllSales: false,
        canSeeSalesHistory: true,
        canSell: true,
        canAddEditMedicine: true,
        canDeleteMedicine: false,
        canSeeExpiryAlerts: true,
        canDoInventory: false,
        canManageTeam: false,
        canSeeActivityLog: false,
        canManageSubscription: false,
        canSeeTotalStockCount: true,
        allowedTabs: [
          'dashboard',
          'stocks',
          'stock_commandes',
          'peremptions',
          'ventes',
          'livraisons',
          'clients',
          'abonnements_chroniques',
          'fidelite',
          'rendez_vous',
          'espace_bebe',
          'parametres',
        ],
        defaultTab: 'dashboard',
      };
    case 'vendeur':
      return {
        canSeePurchaseAndProfit: false,
        canSeeTotalPharmacyRevenue: false,
        canSeeAllSales: false,
        canSeeSalesHistory: true,
        canSell: true,
        canAddEditMedicine: false,
        canDeleteMedicine: false,
        canSeeExpiryAlerts: false,
        canDoInventory: false,
        canManageTeam: false,
        canSeeActivityLog: false,
        canManageSubscription: false,
        canSeeTotalStockCount: false,
        allowedTabs: ['ventes', 'livraisons', 'parametres'],
        defaultTab: 'ventes',
      };
    case 'gestionnaire_stock':
      return {
        canSeePurchaseAndProfit: false,
        canSeeTotalPharmacyRevenue: false,
        canSeeAllSales: false,
        canSeeSalesHistory: false,
        canSell: false,
        canAddEditMedicine: true,
        canDeleteMedicine: false,
        canSeeExpiryAlerts: true,
        canDoInventory: true,
        canManageTeam: false,
        canSeeActivityLog: false,
        canManageSubscription: false,
        canSeeTotalStockCount: true,
        allowedTabs: [
          'dashboard',
          'stocks',
          'stock_commandes',
          'inventaire',
          'peremptions',
          'parametres',
        ],
        defaultTab: 'dashboard',
      };
  }
}
