type PaymentProvider = 'mock' | 'stripe-sim';

interface ProcessPaymentInput {
  amount: number;
  currency?: string;
  metadata?: Record<string, string>;
}

interface ProcessPaymentResult {
  success: boolean;
  transactionRef?: string;
  provider: PaymentProvider;
  error?: string;
}

const getProvider = (): PaymentProvider => {
  const provider = String(import.meta.env.VITE_PAYMENT_PROVIDER || 'mock').toLowerCase();
  return provider === 'stripe-sim' ? 'stripe-sim' : 'mock';
};

const randomRef = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

const processMockPayment = async (): Promise<ProcessPaymentResult> => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return {
    success: true,
    provider: 'mock',
    transactionRef: randomRef('MOCK'),
  };
};

const processStripeSimPayment = async (): Promise<ProcessPaymentResult> => {
  const stripePk = String(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');
  if (!stripePk) {
    return {
      success: false,
      provider: 'stripe-sim',
      error: 'VITE_STRIPE_PUBLISHABLE_KEY is missing for stripe-sim mode.',
    };
  }

  await new Promise((resolve) => setTimeout(resolve, 1500));
  return {
    success: true,
    provider: 'stripe-sim',
    transactionRef: randomRef('STRP'),
  };
};

export const processOnlinePaymentGateway = async (
  input: ProcessPaymentInput
): Promise<ProcessPaymentResult> => {
  void input;
  const provider = getProvider();
  if (provider === 'stripe-sim') {
    return processStripeSimPayment();
  }
  return processMockPayment();
};
