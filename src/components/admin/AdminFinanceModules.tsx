import React, { useMemo, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import {
  Account,
  BankAccount,
  Expense,
  JournalEntry,
  PaymentMethod,
  Wallet,
  YemeniWallet,
  YemeniWalletProvider,
} from '../../types';
import { formatMoney } from '../../utils/formatting';

const YEMENI_WALLET_PROVIDERS: { id: YemeniWalletProvider; labelAr: string; labelEn: string }[] = [
  { id: 'kuraimi_mfloos', labelAr: 'كريمي أم فلوس (Kuraimi M-Floos)', labelEn: 'Kuraimi M-Floos' },
  { id: 'jawali', labelAr: 'جوالي (Jawali)', labelEn: 'Jawali' },
  { id: 'one_cash', labelAr: 'ون كاش (ONE Cash)', labelEn: 'ONE Cash' },
  { id: 'cash', labelAr: 'كاش (CASH)', labelEn: 'CASH' },
  { id: 'floosak', labelAr: 'فلوسك (Floosak)', labelEn: 'Floosak' },
  { id: 'sabacash', labelAr: 'سبأ كاش (SabaCash)', labelEn: 'SabaCash' },
  { id: 'mobile_money', labelAr: 'موبايل موني (Mobile Money)', labelEn: 'Mobile Money' },
  { id: 'mahfazati', labelAr: 'محفظتي (Mahfazati)', labelEn: 'Mahfazati' },
  { id: 'pesa', labelAr: 'بيسا (Pesa)', labelEn: 'Pesa' },
  { id: 'jeeb', labelAr: 'جيب (Jeeb)', labelEn: 'Jeeb' },
];

interface Props {
  section: 'accounting' | 'yemeni_wallets' | 'wallets' | 'bank_accounts' | 'payments';
  accounts: Account[];
  journalEntries: JournalEntry[];
  expenses: Expense[];
  wallets: Wallet[];
  yemeniWallets: YemeniWallet[];
  bankAccounts: BankAccount[];
  paymentMethods: PaymentMethod[];
}

export const AdminFinanceModules: React.FC<Props> = ({
  section,
  accounts,
  journalEntries,
  expenses,
  wallets,
  yemeniWallets,
  bankAccounts,
  paymentMethods,
}) => {
  const { lang, currency, user, showToast } = useApp();
  const { settings } = useStoreData();

  const [jeDesc, setJeDesc] = useState('');
  const [jeDebitAcc, setJeDebitAcc] = useState(accounts[0]?.id || 'acc_6010');
  const [jeCreditAcc, setJeCreditAcc] = useState(accounts[0]?.id || 'acc_1010');
  const [jeAmount, setJeAmount] = useState(100);

  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(50);
  const [expCat, setExpCat] = useState('Operations');

  const [walName, setWalName] = useState('');
  const [walProvider, setWalProvider] = useState('');
  const [walId, setWalId] = useState('');

  const [bankName, setBankName] = useState('');
  const [bankNum, setBankNum] = useState('');

  // Yemeni Wallets CRUD state
  const [ywEditingId, setYwEditingId] = useState<string | null>(null);
  const [ywProvider, setYwProvider] = useState<YemeniWalletProvider>('kuraimi_mfloos');
  const [ywNameAr, setYwNameAr] = useState('');
  const [ywNameEn, setYwNameEn] = useState('');
  const [ywAccountIdentifier, setYwAccountIdentifier] = useState('');
  const [ywMerchantCode, setYwMerchantCode] = useState('');
  const [ywAccountHolder, setYwAccountHolder] = useState('Al Marri Oud Trading — ZAWAKI');
  const [ywInstructionsAr, setYwInstructionsAr] = useState('');
  const [ywInstructionsEn, setYwInstructionsEn] = useState('');

  // Trial Balance & Income Statement calculated strictly from posted journal entries
  const ledgerSummary = useMemo(() => {
    const balances = new Map<string, number>();
    for (const a of accounts) balances.set(a.id, 0);
    for (const je of journalEntries) {
      if (je.status !== 'posted') continue;
      for (const ln of je.lines) {
        const cur = balances.get(ln.accountId) || 0;
        balances.set(ln.accountId, cur + ln.debitUSD - ln.creditUSD);
      }
    }
    let revenue = 0;
    let expense = 0;
    for (const a of accounts) {
      const net = balances.get(a.id) || 0;
      if (a.type === 'revenue') revenue += -net;
      if (a.type === 'expense') expense += net;
    }
    return { balances, revenue, expense, netIncome: revenue - expense };
  }, [accounts, journalEntries]);

  if (section === 'accounting') {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-display font-semibold">ERP Double-Entry Accounting & Ledger</h1>
          <p className="text-xs opacity-65">
            Posted entries are immutable and must balance (Debit = Credit). Use Reversal entries for corrections.
          </p>
        </div>

        {/* Income Statement Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15">
            <p className="text-xs opacity-65">Posted Accounting Revenue</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-[#603512] dark:text-[#EBD6A4]">
              {formatMoney(ledgerSummary.revenue, currency, settings.exchangeRates, lang)}
            </p>
          </div>
          <div className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15">
            <p className="text-xs opacity-65">Posted Accounting Expenses</p>
            <p className="text-xl font-mono font-semibold tabular-nums">
              {formatMoney(ledgerSummary.expense, currency, settings.exchangeRates, lang)}
            </p>
          </div>
          <div className="p-5 bg-[#351A0C] text-[#F6F1E7]">
            <p className="text-xs text-[#EBD6A4]">Net Accounting Income</p>
            <p className="text-xl font-mono font-semibold tabular-nums">
              {formatMoney(ledgerSummary.netIncome, currency, settings.exchangeRates, lang)}
            </p>
          </div>
        </div>

        {/* Post Balanced Journal Entry */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (jeAmount <= 0 || jeDebitAcc === jeCreditAcc) {
              showToast('Debit and Credit accounts must differ and amount must be positive.', 'error');
              return;
            }
            const dAcc = accounts.find((a) => a.id === jeDebitAcc);
            const cAcc = accounts.find((a) => a.id === jeCreditAcc);
            if (!dAcc || !cAcc) return;
            const id = `je_${Date.now()}`;
            const now = new Date().toISOString();
            const entry: JournalEntry = {
              id,
              entryNumber: `JE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
              date: now.slice(0, 10),
              description: jeDesc,
              lines: [
                { accountId: dAcc.id, accountCode: dAcc.code, accountName: dAcc.name.en, debitUSD: jeAmount, creditUSD: 0 },
                { accountId: cAcc.id, accountCode: cAcc.code, accountName: cAcc.name.en, debitUSD: 0, creditUSD: jeAmount },
              ],
              totalDebitUSD: jeAmount,
              totalCreditUSD: jeAmount,
              status: 'posted',
              createdBy: user?.email || 'admin',
              createdAt: now,
            };
            await saveDocument('journal_entries', id, entry as unknown as Record<string, unknown>, `Posted journal entry ${entry.entryNumber}`);
            setJeDesc('');
            showToast('Balanced journal entry posted', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
        >
          <input type="text" required value={jeDesc} onChange={(e) => setJeDesc(e.target.value)} placeholder="Journal Description" className="p-2 border border-[#603512]/20 bg-transparent" />
          <select value={jeDebitAcc} onChange={(e) => setJeDebitAcc(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent">
            {accounts.map((a) => <option key={a.id} value={a.id} className="bg-white dark:bg-[#29221D]">DR {a.code} {a.name.en}</option>)}
          </select>
          <select value={jeCreditAcc} onChange={(e) => setJeCreditAcc(e.target.value)} className="p-2 border border-[#603512]/20 bg-transparent">
            {accounts.map((a) => <option key={a.id} value={a.id} className="bg-white dark:bg-[#29221D]">CR {a.code} {a.name.en}</option>)}
          </select>
          <input type="number" step="0.01" min={0.01} value={jeAmount} onChange={(e) => setJeAmount(Number(e.target.value))} className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Post Balanced JE</button>
        </form>

        {/* Chart of Accounts & Trial Balance */}
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[#603512]/15 opacity-70">
              <tr>
                <th className="p-3 text-start">Code</th>
                <th className="p-3 text-start">Account</th>
                <th className="p-3 text-start">Type</th>
                <th className="p-3 text-end">Trial Balance (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#603512]/10">
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-mono">{a.code}</td>
                  <td className="p-3 font-medium">{pickLocalized(a.name, lang)}</td>
                  <td className="p-3 capitalize">{a.type}</td>
                  <td className="p-3 text-end font-mono tabular-nums">
                    ${(ledgerSummary.balances.get(a.id) || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Journal Entries Ledger with Immutable Reversal */}
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
          {journalEntries.map((je) => (
            <div key={je.id} className="p-4 flex flex-wrap justify-between items-center gap-4">
              <div>
                <p className="font-mono font-semibold">{je.entryNumber} · {je.date} · [{je.status}]</p>
                <p className="opacity-80">{je.description}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono tabular-nums font-semibold">${je.totalDebitUSD.toFixed(2)}</span>
                {je.status === 'posted' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const now = new Date().toISOString();
                      const revId = `je_rev_${Date.now()}`;
                      const revLines = je.lines.map((l) => ({ ...l, debitUSD: l.creditUSD, creditUSD: l.debitUSD }));
                      await saveDocument('journal_entries', je.id, { ...je, status: 'reversed' }, `Marked ${je.entryNumber} reversed`);
                      await saveDocument('journal_entries', revId, {
                        id: revId,
                        entryNumber: `REV-${je.entryNumber}`,
                        date: now.slice(0, 10),
                        description: `Reversal of ${je.entryNumber}`,
                        referenceType: 'reversal',
                        referenceId: je.id,
                        lines: revLines,
                        totalDebitUSD: je.totalDebitUSD,
                        totalCreditUSD: je.totalCreditUSD,
                        status: 'posted',
                        createdBy: user?.email || 'admin',
                        createdAt: now,
                      }, `Created reversal entry for ${je.entryNumber}`);
                      showToast('Reversal entry posted', 'success');
                    }}
                    className="px-3 py-1 border border-amber-700 text-amber-800 dark:text-amber-300"
                  >
                    Reverse Entry
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Operating Expenses */}
        <div className="space-y-3">
          <h2 className="text-lg font-display font-semibold">Operating Expenses</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const id = `exp_${Date.now()}`;
              const now = new Date().toISOString();
              await saveDocument('expenses', id, {
                id,
                category: expCat,
                description: expDesc,
                amountUSD: expAmount,
                currency: 'USD',
                paymentAccountId: 'acc_1010',
                approvalStatus: 'approved',
                date: now.slice(0, 10),
                responsibleUid: user?.uid || 'admin',
                createdAt: now,
                updatedAt: now,
              });
              setExpDesc('');
              showToast('Expense logged', 'success');
            }}
            className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
          >
            <input type="text" required value={expCat} onChange={(e) => setExpCat(e.target.value)} placeholder="Category" className="p-2 border border-[#603512]/20 bg-transparent" />
            <input type="text" required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="Expense Description" className="p-2 border border-[#603512]/20 bg-transparent" />
            <input type="number" step="0.01" min={1} value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value))} className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
            <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Log Expense</button>
          </form>
          {expenses.map((ex) => (
            <div key={ex.id} className="p-3 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 flex justify-between text-xs">
              <span>{ex.category} — {ex.description}</span>
              <span className="font-mono font-semibold">${ex.amountUSD.toFixed(2)} ({ex.approvalStatus})</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'yemeni_wallets') {
    const handleSaveWallet = async (e: React.FormEvent) => {
      e.preventDefault();
      const now = new Date().toISOString();
      const pMeta = YEMENI_WALLET_PROVIDERS.find((x) => x.id === ywProvider);
      const id = ywEditingId || `yw_${ywProvider}_${Date.now().toString(36)}`;
      const existing = yemeniWallets.find((w) => w.id === id);
      const record: YemeniWallet = {
        id,
        provider: ywProvider,
        name: {
          ar: ywNameAr.trim() || pMeta?.labelAr || ywProvider,
          en: ywNameEn.trim() || pMeta?.labelEn || ywProvider,
          id: ywNameEn.trim() || pMeta?.labelEn || ywProvider,
        },
        accountIdentifier: ywAccountIdentifier.trim(),
        ...(ywMerchantCode.trim() ? { merchantCode: ywMerchantCode.trim() } : {}),
        accountHolder: ywAccountHolder.trim() || 'Al Marri Oud Trading — ZAWAKI',
        supportedCurrencies: ['YER', 'SAR', 'USD'],
        instructions: {
          ar: ywInstructionsAr.trim() || 'يرجى التحويل إلى الحساب أعلاه وإرفاق رقم المرجع وصورة الإيصال.',
          en: ywInstructionsEn.trim() || 'Transfer to the wallet account above and attach reference + receipt.',
          id: ywInstructionsEn.trim() || 'Transfer ke dompet di atas dan unggah bukti pembayaran.',
        },
        isActive: existing ? existing.isActive : true,
        sortOrder: existing ? existing.sortOrder : yemeniWallets.length + 1,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await saveDocument('yemeni_wallets', id, record as unknown as Record<string, unknown>, `Saved Yemeni wallet ${record.name.en}`);
      setYwEditingId(null);
      setYwNameAr('');
      setYwNameEn('');
      setYwAccountIdentifier('');
      setYwMerchantCode('');
      setYwInstructionsAr('');
      setYwInstructionsEn('');
      showToast(lang === 'ar' ? 'تم حفظ المحفظة اليمنية بنجاح' : 'Yemeni digital wallet saved', 'success');
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-semibold">
            {lang === 'ar' ? 'إدارة المحافظ الرقمية اليمنية' : 'Yemeni Digital Wallets Module'}
          </h1>
          <p className="text-xs opacity-70">
            {lang === 'ar'
              ? 'إدارة جميع المحافظ اليمنية المعتمدة (الكريمي أم فلوس، جوالي، ون كاش، كاش، فلوسك، سبأ كاش، موبايل موني، محفظتي، بيسا، جيب) الظاهرة للعملاء عند إتمام الطلب.'
              : 'Configure all 10 Yemeni wallet providers, merchant codes, receiver numbers, and active status for checkout.'}
          </p>
        </div>

        <form
          onSubmit={handleSaveWallet}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <select
            value={ywProvider}
            onChange={(e) => setYwProvider(e.target.value as YemeniWalletProvider)}
            className="p-2 border border-[#603512]/20 bg-transparent"
          >
            {YEMENI_WALLET_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id} className="bg-white dark:bg-[#29221D]">
                {lang === 'ar' ? p.labelAr : p.labelEn}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={ywNameAr}
            onChange={(e) => setYwNameAr(e.target.value)}
            placeholder={lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Wallet Name'}
            className="p-2 border border-[#603512]/20 bg-transparent"
          />
          <input
            type="text"
            value={ywNameEn}
            onChange={(e) => setYwNameEn(e.target.value)}
            placeholder="English Wallet Name"
            className="p-2 border border-[#603512]/20 bg-transparent"
          />
          <input
            type="text"
            required
            value={ywAccountIdentifier}
            onChange={(e) => setYwAccountIdentifier(e.target.value)}
            placeholder={lang === 'ar' ? 'رقم الحساب / الهاتف *' : 'Account / Phone # *'}
            className="p-2 border border-[#603512]/20 bg-transparent font-mono"
          />
          <input
            type="text"
            value={ywMerchantCode}
            onChange={(e) => setYwMerchantCode(e.target.value)}
            placeholder={lang === 'ar' ? 'نقطة الدفع / رمز التاجر' : 'Merchant Code (optional)'}
            className="p-2 border border-[#603512]/20 bg-transparent font-mono"
          />
          <input
            type="text"
            value={ywAccountHolder}
            onChange={(e) => setYwAccountHolder(e.target.value)}
            placeholder="Account Holder"
            className="p-2 border border-[#603512]/20 bg-transparent"
          />
          <input
            type="text"
            value={ywInstructionsAr}
            onChange={(e) => setYwInstructionsAr(e.target.value)}
            placeholder={lang === 'ar' ? 'تعليمات التحويل بالعربية' : 'Arabic Instructions'}
            className="p-2 border border-[#603512]/20 bg-transparent"
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">
              {ywEditingId ? (lang === 'ar' ? 'تحديث المحفظة' : 'Update Wallet') : lang === 'ar' ? 'حفظ / إضافة محفظة' : 'Save Wallet'}
            </button>
            {ywEditingId && (
              <button
                type="button"
                onClick={() => {
                  setYwEditingId(null);
                  setYwNameAr('');
                  setYwNameEn('');
                  setYwAccountIdentifier('');
                  setYwMerchantCode('');
                }}
                className="px-3 py-2 border border-[#603512]/25"
              >
                ×
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {yemeniWallets.map((w) => (
            <div key={w.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] opacity-60">{w.provider}</span>
                  <h3 className="text-sm font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                    {pickLocalized(w.name, lang)}
                  </h3>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setYwEditingId(w.id);
                      setYwProvider(w.provider);
                      setYwNameAr(w.name.ar);
                      setYwNameEn(w.name.en);
                      setYwAccountIdentifier(w.accountIdentifier);
                      setYwMerchantCode(w.merchantCode || '');
                      setYwAccountHolder(w.accountHolder);
                      setYwInstructionsAr(w.instructions.ar);
                      setYwInstructionsEn(w.instructions.en);
                    }}
                    className="px-2.5 py-1 border border-[#603512]/25 hover:border-[#603512]"
                  >
                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveDocument('yemeni_wallets', w.id, { ...w, isActive: !w.isActive, updatedAt: new Date().toISOString() }, `Toggled Yemeni wallet ${w.id}`);
                      showToast(lang === 'ar' ? 'تم تحديث حالة المحفظة' : 'Wallet status updated', 'success');
                    }}
                    className={`px-2.5 py-1 border ${w.isActive ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]' : 'opacity-65'}`}
                  >
                    {w.isActive ? (lang === 'ar' ? 'مفعّلة' : 'Active') : lang === 'ar' ? 'معطّلة' : 'Inactive'}
                  </button>
                </div>
              </div>
              <p className="font-mono">
                {lang === 'ar' ? 'الحساب:' : 'Account:'} <strong>{w.accountIdentifier}</strong>
                {w.merchantCode ? ` · ${lang === 'ar' ? 'نقطة الدفع:' : 'Merchant:'} ${w.merchantCode}` : ''}
              </p>
              <p className="opacity-75">{w.accountHolder}</p>
              <p className="opacity-70">{pickLocalized(w.instructions, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'wallets') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Digital Wallets</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `wal_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('wallets', id, {
              id,
              name: walName,
              provider: walProvider,
              accountIdentifier: walId,
              accountHolder: 'Al Marri Oud Trading',
              currency: 'USD',
              openingBalance: 0,
              balance: 0,
              status: 'active',
              createdAt: now,
              updatedAt: now,
            });
            setWalName('');
            setWalProvider('');
            setWalId('');
            showToast('Digital wallet added', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input type="text" required value={walName} onChange={(e) => setWalName(e.target.value)} placeholder="Wallet Name" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={walProvider} onChange={(e) => setWalProvider(e.target.value)} placeholder="Provider" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={walId} onChange={(e) => setWalId(e.target.value)} placeholder="Account ID" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Add Wallet</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wallets.map((w) => (
            <div key={w.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-1">
              <p className="text-xs font-mono opacity-65">{w.provider} · {w.accountIdentifier}</p>
              <h3 className="font-semibold">{w.name}</h3>
              <p className="text-lg font-mono font-semibold text-[#603512] dark:text-[#EBD6A4] tabular-nums">
                {w.balance.toLocaleString()} {w.currency}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'bank_accounts') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-semibold">Corporate Bank Accounts</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `bank_${Date.now()}`;
            const now = new Date().toISOString();
            await saveDocument('bank_accounts', id, {
              id,
              bankName,
              accountHolder: 'Al Marri Oud Trading',
              accountNumber: bankNum,
              currency: 'USD',
              openingBalance: 0,
              balance: 0,
              status: 'active',
              createdAt: now,
              updatedAt: now,
            });
            setBankName('');
            setBankNum('');
            showToast('Bank account added', 'success');
          }}
          className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
        >
          <input type="text" required value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank Name" className="p-2 border border-[#603512]/20 bg-transparent" />
          <input type="text" required value={bankNum} onChange={(e) => setBankNum(e.target.value)} placeholder="Account Number / IBAN" className="p-2 border border-[#603512]/20 bg-transparent font-mono" />
          <button type="submit" className="px-4 py-2 bg-[#603512] text-[#F6F1E7] font-medium">Add Bank Account</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankAccounts.map((b) => (
            <div key={b.id} className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-1">
              <p className="text-xs font-mono opacity-65">{b.accountNumber}</p>
              <h3 className="font-semibold">{b.bankName}</h3>
              <p className="text-lg font-mono font-semibold text-[#603512] dark:text-[#EBD6A4] tabular-nums">
                {b.balance.toLocaleString()} {b.currency}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Payment Methods
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Payment Methods Configuration</h1>
      <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10 text-xs">
        {paymentMethods.map((pm) => (
          <div key={pm.id} className="p-4 flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{pickLocalized(pm.translations, lang).name}</p>
              <p className="opacity-70">{pm.code} · Currencies: {pm.supportedCurrencies.join(', ')}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await saveDocument('payment_methods', pm.id, { ...pm, isActive: !pm.isActive });
                showToast('Payment method updated', 'success');
              }}
              className={`px-3 py-1.5 border ${pm.isActive ? 'bg-[#603512] text-[#F6F1E7]' : ''}`}
            >
              {pm.isActive ? 'Active' : 'Inactive'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
