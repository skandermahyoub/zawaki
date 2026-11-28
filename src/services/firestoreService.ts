import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  QueryConstraint,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AuditLogRecord,
  CurrencyCode,
  CustomerAddress,
  JournalEntry,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from '../types';

export function subscribeCollection<T extends { id: string }>(
  collectionName: string,
  constraints: QueryConstraint[],
  onData: (items: T[]) => void,
  onErrorFallback?: () => void
) {
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
      onData(list);
    },
    (err) => {
      if (onErrorFallback) {
        onErrorFallback();
      }
      handleFirestoreError(err, OperationType.LIST, collectionName);
    }
  );
}

export async function saveDocument<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  data: T,
  auditSummary?: string
): Promise<void> {
  try {
    const cleanId = docId.replace(/[^a-zA-Z0-9_-]/g, '_');
    await setDoc(doc(db, collectionName, cleanId), data, { merge: true });
    if (auditSummary && auth.currentUser) {
      await logAuditAction('save', collectionName, cleanId, auditSummary);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${docId}`);
  }
}

export async function removeDocument(
  collectionName: string,
  docId: string,
  auditSummary?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
    if (auditSummary && auth.currentUser) {
      await logAuditAction('delete', collectionName, docId, auditSummary);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export async function logAuditAction(
  action: string,
  resource: string,
  resourceId: string,
  summary: string
): Promise<void> {
  if (!auth.currentUser) return;
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: AuditLogRecord = {
    id,
    actorUid: auth.currentUser.uid,
    actorEmail: auth.currentUser.email || 'unknown',
    action,
    resource,
    resourceId,
    summary: summary.slice(0, 500),
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'audit_logs', id), entry);
  } catch (err) {
    console.warn('Audit log write warning:', err);
  }
}

export async function fetchCollectionOnce<T extends { id: string }>(
  collectionName: string,
  constraints: QueryConstraint[] = []
): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

/**
 * Atomic Checkout Transaction:
 * 1. Reserves inventory (`reservedQty += item.quantity`) verifying `reservedQty <= stockQty`
 * 2. Writes order document with server-calculated totals & snapshot items
 */
export async function submitOrderAtomic(orderData: Order): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const productSnaps = new Map<string, Product>();
      for (const item of orderData.items) {
        if (!productSnaps.has(item.productId)) {
          const pRef = doc(db, 'products', item.productId);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists()) {
            throw new Error(`Product ${item.productId} does not exist.`);
          }
          productSnaps.set(item.productId, pSnap.data() as Product);
        }
      }

      const redeemPts = Math.floor(Number(orderData.loyaltyPointsRedeemed || 0));
      let currentUserPoints = 0;
      if (redeemPts > 0 && orderData.userId && orderData.userId !== 'guest') {
        const uRef = doc(db, 'users', orderData.userId);
        const uSnap = await tx.get(uRef);
        if (!uSnap.exists()) {
          throw new Error('Customer loyalty account not found.');
        }
        currentUserPoints = Number(uSnap.data().loyaltyPoints || 0);
        if (currentUserPoints < redeemPts) {
          throw new Error('Insufficient loyalty points balance for redemption.');
        }
      }

      // Accumulate qty per productId
      const qtyByProduct = new Map<string, number>();
      for (const item of orderData.items) {
        qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
      }

      const now = new Date().toISOString();
      for (const [productId, neededQty] of qtyByProduct.entries()) {
        const current = productSnaps.get(productId)!;
        const nextReserved = (current.reservedQty || 0) + neededQty;
        if (nextReserved > current.stockQty) {
          throw new Error(`Insufficient stock for ${current.sku}. Available: ${current.stockQty - current.reservedQty}`);
        }
        tx.update(doc(db, 'products', productId), {
          reservedQty: nextReserved,
          updatedAt: now,
        });
      }

      const { id: _orderDocId, ...rawOrderFields } = orderData;
      const cleanOrderPayload = Object.fromEntries(
        Object.entries(rawOrderFields).filter(([, v]) => v !== undefined)
      );
      tx.set(doc(db, 'orders', orderData.id), cleanOrderPayload);

      if (redeemPts > 0 && orderData.userId && orderData.userId !== 'guest') {
        tx.update(doc(db, 'users', orderData.userId), {
          loyaltyPoints: currentUserPoints - redeemPts,
          updatedAt: now,
        });
        const ltxId = `ltx_red_${orderData.id}`;
        tx.set(doc(db, 'loyalty_transactions', ltxId), {
          id: ltxId,
          userId: orderData.userId,
          points: -redeemPts,
          type: 'redeem',
          reason: `Redeemed on order ${orderData.orderNumber}`,
          orderId: orderData.id,
          createdAt: now,
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderData.id}`);
  }
}

/**
 * Admin Order Status & Payment Approval Transition with Inventory + Double-Entry Accounting
 */
export async function updateOrderAdmin(
  order: Order,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNumber?: string; note?: string },
  actorEmail: string
): Promise<void> {
  const now = new Date().toISOString();
  const nextStatus = updates.status ?? order.status;
  const nextPaymentStatus = updates.paymentStatus ?? order.paymentStatus;
  const timelineEvent = {
    status: `${nextStatus} (${nextPaymentStatus})`,
    note: updates.note || `Updated by ${actorEmail}`,
    actor: actorEmail,
    timestamp: now,
  };

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: nextStatus,
      paymentStatus: nextPaymentStatus,
      trackingNumber: updates.trackingNumber ?? order.trackingNumber ?? '',
      timeline: [...(order.timeline || []), timelineEvent],
      updatedAt: now,
    });

    // If order transitions to 'shipped' or 'completed' from an unshipped state, commit reserved stock out of stockQty
    if (
      (nextStatus === 'shipped' || nextStatus === 'completed') &&
      !['shipped', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)
    ) {
      for (const item of order.items) {
        const pSnap = await getDoc(doc(db, 'products', item.productId));
        if (pSnap.exists()) {
          const p = pSnap.data() as Product;
          batch.update(doc(db, 'products', item.productId), {
            stockQty: Math.max(0, p.stockQty - item.quantity),
            reservedQty: Math.max(0, p.reservedQty - item.quantity),
            updatedAt: now,
          });
          const mvId = `mv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          batch.set(doc(db, 'inventory_movements', mvId), {
            id: mvId,
            productId: item.productId,
            sku: item.sku,
            warehouseId: 'wh_hadramaut',
            type: 'out',
            quantity: -item.quantity,
            reason: `Order ${order.orderNumber} dispatched`,
            referenceId: order.id,
            createdBy: actorEmail,
            createdAt: now,
          });
        }
      }
    }

    // If cancelled before shipment, release reserved stock
    if (
      nextStatus === 'cancelled' &&
      !['shipped', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)
    ) {
      for (const item of order.items) {
        const pSnap = await getDoc(doc(db, 'products', item.productId));
        if (pSnap.exists()) {
          const p = pSnap.data() as Product;
          batch.update(doc(db, 'products', item.productId), {
            reservedQty: Math.max(0, p.reservedQty - item.quantity),
            updatedAt: now,
          });
          const mvId = `mv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          batch.set(doc(db, 'inventory_movements', mvId), {
            id: mvId,
            productId: item.productId,
            sku: item.sku,
            warehouseId: 'wh_hadramaut',
            type: 'release',
            quantity: item.quantity,
            reason: `Order ${order.orderNumber} cancelled`,
            referenceId: order.id,
            createdBy: actorEmail,
            createdAt: now,
          });
        }
      }
    }

    // If payment becomes 'paid' for the first time, post balanced Double-Entry Journal Entry & award Loyalty Points
    if (nextPaymentStatus === 'paid' && order.paymentStatus !== 'paid') {
      const jeId = `je_ord_${order.id}`;
      const revenueUSD = Number((order.totalUSD - order.taxUSD).toFixed(2));
      const taxUSD = Number(order.taxUSD.toFixed(2));
      const lines = [
        { accountId: 'acc_1010', accountCode: '1010', accountName: 'Cash & Corporate Banks', debitUSD: order.totalUSD, creditUSD: 0, memo: order.orderNumber },
        { accountId: 'acc_4010', accountCode: '4010', accountName: 'E-Commerce Sales Revenue', debitUSD: 0, creditUSD: revenueUSD, memo: order.orderNumber },
      ];
      if (taxUSD > 0) {
        lines.push({ accountId: 'acc_2200', accountCode: '2200', accountName: 'Sales Tax Payable', debitUSD: 0, creditUSD: taxUSD, memo: order.orderNumber });
      }
      const je: JournalEntry = {
        id: jeId,
        entryNumber: `JE-${order.orderNumber}`,
        date: now.slice(0, 10),
        description: `Sales settlement for ${order.orderNumber} (${order.customerName})`,
        referenceType: 'order',
        referenceId: order.id,
        lines,
        totalDebitUSD: order.totalUSD,
        totalCreditUSD: order.totalUSD,
        status: 'posted',
        createdBy: actorEmail,
        createdAt: now,
      };
      batch.set(doc(db, 'journal_entries', jeId), je);

      // Award loyalty points (1 point per $1 USD)
      if (order.userId && order.userId !== 'guest') {
        const pts = Math.floor(order.totalUSD);
        if (pts > 0) {
          const userRef = doc(db, 'users', order.userId);
          const uSnap = await getDoc(userRef);
          if (uSnap.exists()) {
            const curPts = Number(uSnap.data().loyaltyPoints || 0);
            const nextPts = curPts + pts;
            const nextTier = nextPts >= 2500 ? 'privilege' : nextPts >= 1000 ? 'gold' : nextPts >= 300 ? 'silver' : 'member';
            batch.update(userRef, { loyaltyPoints: nextPts, loyaltyTier: nextTier, updatedAt: now });
          }
          const ltxId = `ltx_${order.id}`;
          batch.set(doc(db, 'loyalty_transactions', ltxId), {
            id: ltxId,
            userId: order.userId,
            points: pts,
            type: 'earn',
            reason: `Order ${order.orderNumber} payment confirmed`,
            orderId: order.id,
            createdAt: now,
          });
        }
      }
    }

    await batch.commit();
    await logAuditAction('update_order', 'orders', order.id, `Order ${order.orderNumber} -> ${nextStatus} / ${nextPaymentStatus}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
  preferredLanguage: 'ar' | 'en' | 'id',
  preferredCurrency: CurrencyCode
): Promise<void> {
  const now = new Date().toISOString();
  try {
    const pubRef = doc(db, 'users', uid);
    const pubSnap = await getDoc(pubRef);
    if (!pubSnap.exists()) {
      await setDoc(pubRef, {
        uid,
        displayName: displayName.slice(0, 120) || 'ZAWAKI Patron',
        preferredLanguage,
        preferredCurrency,
        loyaltyTier: 'member',
        loyaltyPoints: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
    const privRef = doc(db, 'users', uid, 'private', 'info');
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid,
        email,
        phone: '',
        addresses: [] as CustomerAddress[],
        wishlistIds: [] as string[],
        marketingConsent: true,
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateCustomerPrivateFields(
  uid: string,
  updates: { phone?: string; addresses?: CustomerAddress[]; wishlistIds?: string[]; marketingConsent?: boolean }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  return fetchCollectionOnce<Order>('orders', [where('userId', '==', uid)]);
}
