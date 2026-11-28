import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AdminCatalogModules } from '../../components/admin/AdminCatalogModules';
import { AdminContentAndMarketing } from '../../components/admin/AdminContentAndMarketing';
import { AdminFinanceModules } from '../../components/admin/AdminFinanceModules';
import { AdminHomepageBuilder } from '../../components/admin/AdminHomepageBuilder';
import { AdminLayout, AdminSectionId } from '../../components/admin/AdminLayout';
import { AdminOperationsModules } from '../../components/admin/AdminOperationsModules';
import { AdminOrdersAndCustomers } from '../../components/admin/AdminOrdersAndCustomers';
import { AdminOverviewAndAnalytics } from '../../components/admin/AdminOverviewAndAnalytics';
import { AdminSystemModules } from '../../components/admin/AdminSystemModules';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { db } from '../../services/firebase';
import {
  DEMO_ACCOUNTS,
  DEMO_BANK_ACCOUNTS,
  DEMO_EMPLOYEES,
  DEMO_INTEGRATIONS,
  DEMO_JOURNAL_ENTRIES,
  DEMO_ROLES,
  DEMO_SUPPLIERS,
  DEMO_WALLETS,
  DEMO_WAREHOUSES,
} from '../../services/seedData';
import {
  Account,
  AuditLogRecord,
  B2BQuote,
  BankAccount,
  CustomerPublicProfile,
  EmployeeRecord,
  Expense,
  IntegrationRecord,
  InventoryMovement,
  JournalEntry,
  LoyaltyTransaction,
  NotificationRecord,
  Order,
  PurchaseOrder,
  RoleDefinition,
  StockAlert,
  Supplier,
  SupportTicket,
  Wallet,
  Warehouse,
} from '../../types';

export const AdminPage: React.FC = () => {
  const { authReady, isAdmin } = useApp();
  const {
    isDemoFallback,
    products,
    categories,
    collections,
    modules,
    slides,
    announcements,
    articles,
    reviews,
    paymentMethods,
    yemeniWallets,
    shippingMethods,
    campaigns,
    pages,
    translations,
  } = useStoreData();

  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');

  const [orders, setOrders] = useState<Order[]>([]);
  const [b2bQuotes, setB2bQuotes] = useState<B2BQuote[]>([]);
  const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
  const [customers, setCustomers] = useState<CustomerPublicProfile[]>([]);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;

    const unsubs: (() => void)[] = [];

    const sub = <T,>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      sortField?: string
    ) => {
      const q = sortField
        ? query(collection(db, colName), orderBy(sortField, 'desc'))
        : query(collection(db, colName));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            setter(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id })));
          },
          (err) => console.warn(`Admin subscription warning (${colName}):`, err.message)
        )
      );
    };

    sub<Order>('orders', setOrders, 'createdAt');
    sub<B2BQuote>('b2b_quotes', setB2bQuotes, 'createdAt');
    sub<StockAlert>('stock_alerts', setStockAlerts, 'createdAt');
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users')),
        (snap) => {
          setCustomers(
            snap.docs.map((d) => ({ ...(d.data() as CustomerPublicProfile), uid: d.id }))
          );
        },
        (err) => console.warn('Admin subscription warning (users):', err.message)
      )
    );
    sub<LoyaltyTransaction>('loyalty_transactions', setLoyaltyTransactions, 'createdAt');
    sub<Warehouse>('warehouses', setWarehouses);
    sub<InventoryMovement>('inventory_movements', setMovements, 'createdAt');
    sub<Supplier>('suppliers', setSuppliers);
    sub<PurchaseOrder>('purchase_orders', setPurchaseOrders, 'createdAt');
    sub<Account>('accounts', setAccounts);
    sub<JournalEntry>('journal_entries', setJournalEntries, 'createdAt');
    sub<Expense>('expenses', setExpenses, 'createdAt');
    sub<Wallet>('wallets', setWallets);
    sub<BankAccount>('bank_accounts', setBankAccounts);
    sub<SupportTicket>('support_tickets', setTickets, 'createdAt');
    sub<EmployeeRecord>('employees', setEmployees);
    sub<RoleDefinition>('roles', setRoles);
    sub<NotificationRecord>('notifications', setNotifications, 'createdAt');
    sub<IntegrationRecord>('integrations', setIntegrations);
    sub<AuditLogRecord>('audit_logs', setAuditLogs, 'createdAt');

    return () => unsubs.forEach((u) => u());
  }, [authReady, isAdmin]);

  const effectiveWarehouses = isDemoFallback && warehouses.length === 0 ? DEMO_WAREHOUSES : warehouses;
  const effectiveSuppliers = isDemoFallback && suppliers.length === 0 ? DEMO_SUPPLIERS : suppliers;
  const effectiveAccounts = isDemoFallback && accounts.length === 0 ? DEMO_ACCOUNTS : accounts;
  const effectiveJournalEntries =
    isDemoFallback && journalEntries.length === 0 ? DEMO_JOURNAL_ENTRIES : journalEntries;
  const effectiveWallets = isDemoFallback && wallets.length === 0 ? DEMO_WALLETS : wallets;
  const effectiveBankAccounts =
    isDemoFallback && bankAccounts.length === 0 ? DEMO_BANK_ACCOUNTS : bankAccounts;
  const effectiveRoles = isDemoFallback && roles.length === 0 ? DEMO_ROLES : roles;
  const effectiveEmployees = isDemoFallback && employees.length === 0 ? DEMO_EMPLOYEES : employees;
  const effectiveIntegrations =
    isDemoFallback && integrations.length === 0 ? DEMO_INTEGRATIONS : integrations;

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
      case 'analytics':
        return (
          <AdminOverviewAndAnalytics
            mode={activeSection}
            orders={orders}
            customers={customers}
            suppliers={effectiveSuppliers}
            journalEntries={effectiveJournalEntries}
            expenses={expenses}
            auditLogs={auditLogs}
          />
        );
      case 'homepage_builder':
        return (
          <AdminHomepageBuilder
            allModules={modules}
            allSlides={slides}
            allAnnouncements={announcements}
          />
        );
      case 'products':
      case 'categories':
      case 'collections':
        return (
          <AdminCatalogModules
            section={activeSection}
            allProducts={products}
            allCategories={categories}
            allCollections={collections}
          />
        );
      case 'orders':
      case 'b2b_quotes':
      case 'customers':
      case 'crm':
      case 'loyalty':
        return (
          <AdminOrdersAndCustomers
            section={activeSection}
            orders={orders}
            b2bQuotes={b2bQuotes}
            yemeniWallets={yemeniWallets}
            customers={customers}
            loyaltyTransactions={loyaltyTransactions}
          />
        );
      case 'inventory':
      case 'warehouses':
      case 'suppliers':
      case 'procurement':
      case 'shipping':
        return (
          <AdminOperationsModules
            section={activeSection}
            warehouses={effectiveWarehouses}
            movements={movements}
            suppliers={effectiveSuppliers}
            purchaseOrders={purchaseOrders}
            shippingMethods={shippingMethods}
            stockAlerts={stockAlerts}
          />
        );
      case 'accounting':
      case 'yemeni_wallets':
      case 'wallets':
      case 'bank_accounts':
      case 'payments':
        return (
          <AdminFinanceModules
            section={activeSection}
            accounts={effectiveAccounts}
            journalEntries={effectiveJournalEntries}
            expenses={expenses}
            wallets={effectiveWallets}
            yemeniWallets={yemeniWallets}
            bankAccounts={effectiveBankAccounts}
            paymentMethods={paymentMethods}
          />
        );
      case 'translations':
      case 'journal':
      case 'content_pages':
      case 'campaigns':
      case 'testimonials':
      case 'support':
        return (
          <AdminContentAndMarketing
            section={activeSection}
            translations={translations}
            articles={articles}
            pages={pages}
            campaigns={campaigns}
            reviews={reviews}
            tickets={tickets}
          />
        );
      case 'employees':
      case 'roles':
      case 'notifications':
      case 'integrations':
      case 'settings':
        return (
          <AdminSystemModules
            section={activeSection}
            employees={effectiveEmployees}
            roles={effectiveRoles}
            notifications={notifications}
            integrations={effectiveIntegrations}
            auditLogs={auditLogs}
          />
        );
      default:
        return null;
    }
  };

  return (
    <AdminLayout activeSection={activeSection} onSelectSection={setActiveSection}>
      {renderSection()}
    </AdminLayout>
  );
};
