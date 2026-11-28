import React, { useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { saveDocument } from '../../services/firestoreService';
import { clearDemoProductsAndReviews, seedZawakiDatabase } from '../../services/seedData';
import {
  AuditLogRecord,
  CurrencyCode,
  EmployeeRecord,
  IntegrationRecord,
  NotificationRecord,
  PublicSettings,
  RoleDefinition,
} from '../../types';
import { PRIMARY_CURRENCIES } from '../../utils/formatting';

interface Props {
  section: 'employees' | 'roles' | 'notifications' | 'integrations' | 'settings';
  employees: EmployeeRecord[];
  roles: RoleDefinition[];
  notifications: NotificationRecord[];
  integrations: IntegrationRecord[];
  auditLogs: AuditLogRecord[];
}

export const AdminSystemModules: React.FC<Props> = ({
  section,
  employees,
  roles,
  notifications,
  integrations,
  auditLogs,
}) => {
  const { lang, showToast } = useApp();
  const { settings } = useStoreData();

  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empRole, setEmpRole] = useState(roles[0]?.id || 'store_manager');
  const [localSettings, setLocalSettings] = useState<PublicSettings>(settings);
  const [seedingBusy, setSeedingBusy] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  if (section === 'employees') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Employee Management</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `emp_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('employees', id, {
              id,
              name: empName,
              email: empEmail,
              roleId: empRole,
              department: 'Operations',
              status: 'active',
              createdAt: now,
              updatedAt: now,
            }, `Added employee ${empEmail}`);
            setEmpName('');
            setEmpEmail('');
            showToast('Employee added', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input type="text" required value={empName} onChange={(e) => setEmpName(e.target.value)} placeholder="Employee Name" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="email" required value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} placeholder="Email" className="p-2 border border-[#603512]/20 bg-transparent" />
          <select value={empRole} onChange={(e) => setEmpRole(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent">
            {roles.map((r) => <option key={r.id} value={r.id} className="bg-white dark:bg-[#29221D]">{r.name[lang] || r.name.en}</option>)}
          </select>
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Add Employee</button>
        </form>

        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {employees.map((em) => (
            <div key={em.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-semibold text-sm">{em.name}</p>
                <p className="opacity-70">{em.email} · {em.roleId}</p>
              </div>
              <span className="font-mono uppercase">{em.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'roles') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">RBAC Roles & Granular Permissions</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => (
            <div key={r.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-2 text-xs">
              <div className="flex justify-between">
                <h3 className="font-semibold text-sm">{r.name[lang] || r.name.en}</h3>
                <span className="font-mono opacity-60">{r.id}</span>
              </div>
              <p className="opacity-75">Permissions: {r.permissions.join(', ')}</p>
              <p className="opacity-65">Modules: {r.modules.join(', ')}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'notifications') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Notifications & Automation Templates</h1>
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {notifications.length === 0 ? (
            <p className="p-6 opacity-65">
              Automated event hooks configured for: New Order, Payment Verification, Low Stock, Support Ticket, and Shipment Dispatch.
            </p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="p-4 flex justify-between">
                <span>{n.eventType} — {n.translations[lang] || n.translations.en}</span>
                <span>{n.channel}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (section === 'integrations') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-semibold">Integrations Center</h1>
          <p className="text-xs opacity-65">
            External providers remain marked as not configured until valid production API credentials are provisioned.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((intg) => (
            <div key={intg.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-sm">{intg.provider}</h3>
                <span className="font-mono uppercase px-2 py-0.5 border border-[#603512]/25">
                  {intg.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="opacity-70">Category: {intg.category}</p>
              <p className="opacity-65">
                {intg.status === 'not_configured'
                  ? 'Activation requires external provider credentials in server environment secrets.'
                  : 'Configuration saved.'}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // General Settings + Demo Data Control + Audit Logs
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-display font-semibold">
        {lang === 'ar' ? 'الإعدادات العامة والعملات وأرقام الواتساب' : 'General Settings, Yemen/GCC Currencies & WhatsApp'}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await saveDocument('settings', 'public', localSettings as unknown as Record<string, unknown>, 'Updated global platform settings');
          showToast(lang === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'General settings saved', 'success');
        }}
        className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-6 text-xs"
      >
        {/* Dedicated WhatsApp & Contact Configuration */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#603512] dark:text-[#EBD6A4]">
            {lang === 'ar' ? 'أرقام التواصل وواتساب السلة الشرائية' : 'WhatsApp & Concierge Desks'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block mb-1 font-medium">
                {lang === 'ar' ? 'رقم واتساب استلام السلة والطلبات *' : 'Cart & Orders WhatsApp Number *'}
              </label>
              <input
                type="text"
                required
                value={localSettings.cartWhatsappNumber || ''}
                onChange={(e) => setLocalSettings({ ...localSettings, cartWhatsappNumber: e.target.value })}
                placeholder="+967770000108"
                className="w-full p-2 border border-[#603512]/25 bg-transparent font-mono"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">
                {lang === 'ar' ? 'رقم واتساب الاستفسارات العامة' : 'General Inquiries WhatsApp Number'}
              </label>
              <input
                type="text"
                value={localSettings.whatsappNumber}
                onChange={(e) => setLocalSettings({ ...localSettings, whatsappNumber: e.target.value })}
                className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">
                {lang === 'ar' ? 'البريد الإلكتروني الرسمي' : 'Contact Email'}
              </label>
              <input
                type="email"
                value={localSettings.contactEmail}
                onChange={(e) => setLocalSettings({ ...localSettings, contactEmail: e.target.value })}
                className="w-full p-2 border border-[#603512]/20 bg-transparent"
              />
            </div>
          </div>
        </div>

        {/* 8 Yemen & GCC Exchange Rates relative to 1 USD */}
        <div className="space-y-3 pt-4 border-t border-[#603512]/10">
          <h2 className="text-sm font-semibold text-[#603512] dark:text-[#EBD6A4]">
            {lang === 'ar' ? 'أسعار الصرف لليمن والخليج (لكل 1 دولار أمريكي)' : 'Yemen & GCC Exchange Rates (per 1 USD)'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {PRIMARY_CURRENCIES.map((cm) => (
              <div key={cm.code}>
                <label className="block mb-1">
                  {cm.code} — {lang === 'ar' ? cm.nameAr : cm.nameEn}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={localSettings.exchangeRates[cm.code] ?? 1}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      exchangeRates: {
                        ...localSettings.exchangeRates,
                        [cm.code]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Storefront Defaults */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#603512]/10">
          <div>
            <label className="block mb-1">{lang === 'ar' ? 'العملة الافتراضية' : 'Default Currency'}</label>
            <select
              value={localSettings.defaultCurrency}
              onChange={(e) => setLocalSettings({ ...localSettings, defaultCurrency: e.target.value as CurrencyCode })}
              className="w-full p-2 border border-[#603512]/20 bg-transparent"
            >
              {PRIMARY_CURRENCIES.map((cm) => (
                <option key={cm.code} value={cm.code} className="bg-white dark:bg-[#29221D]">
                  {cm.code} — {lang === 'ar' ? cm.nameAr : cm.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-1">Tax Rate (e.g. 0.05 = 5%)</label>
            <input
              type="number"
              step="0.01"
              value={localSettings.taxRate}
              onChange={(e) => setLocalSettings({ ...localSettings, taxRate: Number(e.target.value) })}
              className="w-full p-2 border border-[#603512]/20 bg-transparent font-mono"
            />
          </div>
          <div>
            <label className="block mb-1">Header Mode</label>
            <select
              value={localSettings.headerMode}
              onChange={(e) =>
                setLocalSettings({ ...localSettings, headerMode: e.target.value as PublicSettings['headerMode'] })
              }
              className="w-full p-2 border border-[#603512]/20 bg-transparent"
            >
              <option value="sticky">Sticky</option>
              <option value="transparent">Transparent</option>
              <option value="solid">Solid</option>
            </select>
          </div>
        </div>

        <button type="submit" className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] font-medium">
          {lang === 'ar' ? 'حفظ الإعدادات' : 'Save Settings'}
        </button>
      </form>

      {/* Demo Data Lifecycle Controls */}
      <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div>
          <h2 className="text-base font-semibold">Demonstration Data Control</h2>
          <p className="opacity-70">Seed initial ZAWAKI demonstration catalog & ERP data or clear demo records before going live.</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={seedingBusy}
            onClick={async () => {
              setSeedingBusy(true);
              try {
                await seedZawakiDatabase();
                showToast('ZAWAKI database seeded cleanly', 'success');
              } finally {
                setSeedingBusy(false);
              }
            }}
            className="px-4 py-2 bg-[#351A0C] text-[#EBD6A4]"
          >
            Seed / Restore Demo Data
          </button>
          <button
            type="button"
            disabled={seedingBusy}
            onClick={async () => {
              setSeedingBusy(true);
              try {
                await clearDemoProductsAndReviews();
                showToast('Demo products and reviews cleared', 'success');
              } finally {
                setSeedingBusy(false);
              }
            }}
            className="px-4 py-2 border border-red-400 text-red-700"
          >
            Remove Demo Catalog
          </button>
        </div>
      </div>

      {/* Audit Log Viewer */}
      <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-3 text-xs">
        <h2 className="text-base font-semibold">Immutable Security & Operational Audit Logs</h2>
        <div className="divide-y divide-[#603512]/10 max-h-72 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 flex justify-between gap-4">
              <span>{log.summary} ({log.actorEmail})</span>
              <span className="font-mono opacity-60">{log.createdAt.slice(0, 19)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
