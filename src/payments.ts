/**
 * Payments — RevenueCat (react-native-purchases v11), Android and iOS.
 *
 * Configure once with the platform's public SDK key, listen for
 * CustomerInfo updates, and derive entitlement state from RevenueCat —
 * ownership is never stored locally (except the Android-only review code,
 * see isReviewCode).
 *
 * Keys come from Codemagic env group "amp-test-prep":
 *   EXPO_PUBLIC_REVENUECAT_ANDROID_KEY (Google Play)
 *   EXPO_PUBLIC_REVENUECAT_IOS_KEY     (App Store)
 * With no key for the platform every function here reports "unconfigured"
 * as a value; nothing throws to the UI and the app runs in its free tier
 * (first 50 questions per test).
 */
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import { useAppStore } from './store';

/** Store product ID (Google Play and App Store) for the one-time full-access unlock. */
export const PRODUCT_ID = 'amp_full_access';
/** RevenueCat entitlement ID for full access. */
export const ENTITLEMENT_ID = 'full_access';
/** Fallback price label, used only until the store's localized price has loaded. */
export const FULL_ACCESS_PRICE = '$4.99';

/** Name of the store account purchases belong to, for restore messages. */
export const STORE_ACCOUNT = Platform.OS === 'ios' ? 'Apple Account' : 'Google account';

export type PaymentsStatus = 'initializing' | 'ready' | 'unconfigured' | 'error';

export type PurchaseResult =
  | { ok: true }
  | { ok: false; reason: 'cancelled' | 'unconfigured' | 'error'; message?: string };

export type RestoreResult =
  | { ok: true; isPro: boolean }
  | { ok: false; reason: 'unconfigured' | 'error'; message?: string };

/** FNV-1a of the normalized review code (letters and digits, upper case). Kept as a hash: the repo is public. */
const REVIEW_CODE_HASH = 0xea63296f;

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Google Play reviewers can't make purchases, so Android accepts a review
 * code. The App Store does not allow unlocking paid content outside In-App
 * Purchase, so on iOS there is no code entry and this is always false
 * (Apple's reviewers test the purchase in the sandbox).
 */
export const REVIEW_CODE_ENABLED = Platform.OS === 'android';

/** True when `input` is the Play review code (Android only). Spaces, dashes and case are ignored. */
export function isReviewCode(input: string): boolean {
  if (!REVIEW_CODE_ENABLED) return false;
  const normalized = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return normalized.length > 0 && fnv1a(normalized) === REVIEW_CODE_HASH;
}

export const UNCONFIGURED_MESSAGE =
  "Purchases aren't available right now. Please try again later.";

let sdkConfigured = false;
let configurePromise: Promise<{ ok: boolean; message?: string }> | null = null;

function currentPublicKey(): string | null {
  if (Platform.OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY?.trim() || null;
  }
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY?.trim() || null;
  }
  // Web has no store billing.
  return null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
  ) {
    return error.message;
  }
  return 'Something went wrong. Please try again or use Restore Purchases.';
}

function isUserCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'userCancelled' in error &&
    error.userCancelled === true
  );
}

function applyCustomerInfo(info: CustomerInfo): void {
  const isPro = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
  useAppStore.getState().setPro(isPro);
}

/** True once Purchases.configure has succeeded with a real key. */
export function isConfigured(): boolean {
  return sdkConfigured;
}

/**
 * Configure the RevenueCat SDK. Safe to call repeatedly — only the first
 * call with a key configures the SDK; later calls are no-ops. Returns
 * { ok: false } (never throws) when no key is set.
 */
export async function configurePayments(): Promise<{ ok: boolean; message?: string }> {
  if (sdkConfigured) return { ok: true };
  if (configurePromise) return configurePromise;
  configurePromise = (async () => {
    const key = currentPublicKey();
    if (!key) {
      return { ok: false, message: UNCONFIGURED_MESSAGE };
    }
    try {
      Purchases.configure({ apiKey: key });
      Purchases.addCustomerInfoUpdateListener(applyCustomerInfo);
      sdkConfigured = true;
      try {
        const info = await Purchases.getCustomerInfo();
        applyCustomerInfo(info);
      } catch (error) {
        // A missing CustomerInfo must not break the app; entitlement
        // just stays false until the next refresh.
        console.warn('[payments] getCustomerInfo failed:', errorMessage(error));
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, message: errorMessage(error) };
    }
  })();
  try {
    return await configurePromise;
  } finally {
    configurePromise = null;
  }
}

/**
 * Buy the one-time full-access unlock. Returns a value for every
 * outcome — cancelled, unconfigured, error — and never throws.
 * If the store has no such product, this reports it as unavailable.
 */
export async function purchaseFullAccess(): Promise<PurchaseResult> {
  if (!sdkConfigured) {
    const result = await configurePayments();
    if (!result.ok) {
      return { ok: false, reason: 'unconfigured', message: result.message };
    }
  }
  try {
    const products = await Purchases.getProducts(
      [PRODUCT_ID],
      Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    );
    const product = products[0];
    if (!product) {
      return {
        ok: false,
        reason: 'error',
        message: `“Full Access” is not available in the store yet.`,
      };
    }
    const result = await Purchases.purchaseStoreProduct(product);
    applyCustomerInfo(result.customerInfo);
    if (result.customerInfo.entitlements.active[ENTITLEMENT_ID] === undefined) {
      return {
        ok: false,
        reason: 'error',
        message: 'The purchase is still pending verification. Check back shortly or use Restore Purchases.',
      };
    }
    return { ok: true };
  } catch (error) {
    if (isUserCancelled(error)) return { ok: false, reason: 'cancelled' };
    return { ok: false, reason: 'error', message: errorMessage(error) };
  }
}

/** Restore a previous full-access purchase. Only call after an explicit tap. Never throws. */
export async function restorePurchases(): Promise<RestoreResult> {
  if (!sdkConfigured) {
    const result = await configurePayments();
    if (!result.ok) {
      return { ok: false, reason: 'unconfigured', message: result.message };
    }
  }
  try {
    const info = await Purchases.restorePurchases();
    applyCustomerInfo(info);
    return { ok: true, isPro: info.entitlements.active[ENTITLEMENT_ID] !== undefined };
  } catch (error) {
    return { ok: false, reason: 'error', message: errorMessage(error) };
  }
}

/** Re-fetch CustomerInfo and push entitlement state into the store. Never throws. */
export async function refreshEntitlement(): Promise<void> {
  if (!sdkConfigured) {
    const result = await configurePayments();
    if (!result.ok) return;
  }
  try {
    const info = await Purchases.getCustomerInfo();
    applyCustomerInfo(info);
  } catch (error) {
    console.warn('[payments] refresh failed:', errorMessage(error));
  }
}

let cachedPrice: string | null = null;

/**
 * The store's localized price for Full Access (e.g. "$4.99", "4,99 €"),
 * or null when it can't be loaded. Never throws.
 */
export async function fullAccessPrice(): Promise<string | null> {
  if (cachedPrice) return cachedPrice;
  if (!sdkConfigured) {
    const result = await configurePayments();
    if (!result.ok) return null;
  }
  try {
    const products = await Purchases.getProducts(
      [PRODUCT_ID],
      Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    );
    cachedPrice = products[0]?.priceString ?? null;
    return cachedPrice;
  } catch (error) {
    console.warn('[payments] price lookup failed:', errorMessage(error));
    return null;
  }
}
