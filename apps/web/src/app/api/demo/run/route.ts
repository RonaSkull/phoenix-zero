// app/api/demo/run/route.ts
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

// Demo configurations for each vertical - operation matches taskType for sovereign flow
const DEMO_CONFIGS = {
  exchange: {
    title: 'Regulatory Proof in 60 Seconds',
    taskType: 'reconcile_psp',
    operation: 'reconcile_psp', // Must match taskType for sovereign
    amount: 500,
    agentPrefix: 'demo_exchange',
    enterprisePrice: 'Starting at $15,000-$25,000/month',
    roiMetric: 'Single cryptographic compliance proof per settlement',
  },
  'ai-marketplace': {
    title: 'Autonomous Agent Economies',
    taskType: 'agent_compute',
    operation: 'agent_compute', // Must match taskType for sovereign
    amount: 10,
    agentPrefix: 'demo_ai_marketplace',
    enterprisePrice: 'Starting at $10,000-$15,000/month',
    roiMetric: 'Crypto-native autonomous agent settlement with verifiable proof',
  },
  gaming: {
    title: 'Fraud-Proof Tournament Payouts',
    taskType: 'payout_mass',
    operation: 'payout_mass', // Must match taskType for sovereign
    amount: 100,
    agentPrefix: 'demo_gaming',
    enterprisePrice: 'Starting at $15,000-$20,000/month',
    roiMetric: 'Publicly verifiable crypto payout proofs',
  },
  banking: {
    title: 'Global Regulatory Reconciliation',
    taskType: 'reconcile_psp',
    operation: 'reconcile_psp', // Must match taskType for sovereign
    amount: 50,
    agentPrefix: 'demo_banking',
    enterprisePrice: 'Starting at $20,000-$25,000/month',
    roiMetric: 'Crypto settlement reconciliation with cryptographic audit trail',
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { demoType } = body;

    // Validate demo type
    if (!demoType || !DEMO_CONFIGS[demoType as keyof typeof DEMO_CONFIGS]) {
      return Response.json(
        { success: false, error: `Invalid demo type: ${demoType}` },
        { status: 400 }
      );
    }

    const config = DEMO_CONFIGS[demoType as keyof typeof DEMO_CONFIGS];
    const baseUrl = String(process.env.PHOENIX_ZERO_PUBLIC_BASE_URL || '').trim();
    const adminToken = process.env.PHOENIX_ZERO_ADMIN_TOKEN;

    if (!baseUrl) {
      return Response.json(
        { success: false, error: 'Public base URL not configured (set PHOENIX_ZERO_PUBLIC_BASE_URL)' },
        { status: 500 }
      );
    }

    if (!adminToken) {
      return Response.json(
        { success: false, error: 'Admin token not configured' },
        { status: 500 }
      );
    }

    // Same gate as run-with-data: this route creates tenants, checkouts and
    // fallback-paid proofs with the server admin token, so it must not be
    // callable anonymously.
    const demoRunToken = String(process.env.PHOENIX_ZERO_DEMO_RUN_TOKEN || '').trim();
    if (!demoRunToken) {
      return Response.json(
        { success: false, error: 'Demo run token not configured (set PHOENIX_ZERO_DEMO_RUN_TOKEN)' },
        { status: 500 }
      );
    }
    const gotDemoToken = String(request.headers.get('x-demo-run-token') || '').trim();
    if (!gotDemoToken || gotDemoToken !== demoRunToken) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Generate unique identifiers
    const timestamp = Date.now();
    const agentId = `${config.agentPrefix}_${Math.floor(Math.random() * 10000)}`;
    const taskId = `demo_task_${new Date().toISOString().replace(/[:.]/g, '').slice(0, 15)}`;
    const pricingProfileId = `sovereign_demo_${demoType}_${timestamp}`;

    const nowIso = new Date().toISOString();

    // Step 1: Create sovereign pricing profile
    // /api/admin/pricing-profiles expects a PricingProfile shape.
    const pricingBody = {
      id: pricingProfileId,
      createdAt: nowIso,
      updatedAt: nowIso,
      currency: 'USD',
      basePriceCentsByOp: {
        [config.operation]: 5
      },
      multiplierByClientType: {
        sovereign: 1
      },
      multiplierBySector: {
        financial_services: 1,
        technology: 1,
        gaming_esports: 1
      },
      multiplierByCountry: {
        br: 1,
        us: 1
      }
    };

    const pricingResponse = await fetch(`${baseUrl}/api/admin/pricing-profiles`, {
      method: 'POST',
      headers: {
        'x-admin-token': adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pricingBody),
    });

    if (!pricingResponse.ok) {
      throw new Error(`Pricing profile creation failed: ${pricingResponse.status}`);
    }

    const pricing = await pricingResponse.json();

    // Step 2: Provision sovereign tenant
    const tenantBody = {
      name: `Sovereign Demo ${demoType}`,
      clientType: 'sovereign',
      sector: demoType === 'exchange' ? 'financial_services' : 
              demoType === 'ai-marketplace' ? 'technology' :
              demoType === 'gaming' ? 'gaming_esports' : 'financial_services',
      country: 'BR',
      currency: 'USD',
      pricingProfile: pricingProfileId,
    };

    const tenantResponse = await fetch(`${baseUrl}/api/admin/tenants`, {
      method: 'POST',
      headers: {
        'x-admin-token': adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tenantBody),
    });

    if (!tenantResponse.ok) {
      throw new Error(`Tenant provisioning failed: ${tenantResponse.status}`);
    }

    const tenant = await tenantResponse.json();
    const apiKey = tenant.apiKey;
    const tenantId = tenant.tenant.tenantId;

    // Step 3: Create sovereign contract
    const contractId = `sc_${tenantId}_${agentId}_${Math.floor(Date.now() / 1000)}`;
    const contractBody = {
      contract: {
        contractId,
        tenantId,
        agentId,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
        effectiveAt: nowIso,
        defaultExecutionClassId: 'standard',
        executionClasses: [
          {
            classId: 'standard',
            currency: 'USD',
            pricePerExecutionCents: 100,
            allowedTaskTypes: [config.taskType],
            maxDailyExecutions: 100000,
            maxMonthlyExecutions: 1000000,
          },
        ],
        meta: {
          demoType,
          demoTaskType: config.taskType,
        },
      },
    };

    const contractResponse = await fetch(`${baseUrl}/api/admin/sovereign-contracts`, {
      method: 'POST',
      headers: {
        'x-admin-token': adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractBody),
    });

    if (!contractResponse.ok) {
      throw new Error(`Sovereign contract creation failed: ${contractResponse.status}`);
    }

    // Step 4: Create checkout
    const checkoutBody = {
      currency: 'USD',
      providerHint: 'crypto',
      lineItems: [{ operation: config.operation, units: config.amount }],
      proofMeta: {
        agentId,
        taskId,
        taskType: config.taskType,
        taskInputHash: `sha256:demo_input_${taskId}`,
        taskOutputHash: `sha256:demo_output_${taskId}`,
        demoType,
      },
    };

    const checkoutResponse = await fetch(`${baseUrl}/api/checkout/create`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(checkoutBody),
    });

    if (!checkoutResponse.ok) {
      throw new Error(`Checkout creation failed: ${checkoutResponse.status}`);
    }

    const checkout = await checkoutResponse.json();
    const paymentId = checkout.paymentId;

    // Step 5: Simulate payment via fallback-paid
    const fallbackResponse = await fetch(`${baseUrl}/api/admin/fallback-paid`, {
      method: 'POST',
      headers: {
        'x-admin-token': adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentId,
        tenantId,
        agentId,
        taskType: config.taskType,
        taskId,
      }),
    });

    if (!fallbackResponse.ok) {
      throw new Error(`Payment simulation failed: ${fallbackResponse.status}`);
    }

    // Step 6: Execute task
    const executeBody = {
      taskId,
      taskType: config.taskType,
      taskInputHash: `sha256:demo_input_${taskId}`,
      taskOutputHash: `sha256:demo_output_${taskId}`,
    };

    const executeResponse = await fetch(`${baseUrl}/api/agents/${agentId}/execute`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(executeBody),
    });

    if (!executeResponse.ok) {
      throw new Error(`Task execution failed: ${executeResponse.status}`);
    }

    const execution = await executeResponse.json();
    const proofId = execution.proofId;

    // Return success response with enterprise information
    return Response.json({
      success: true,
      demoType,
      title: config.title,
      paymentId,
      proofId,
      agentId,
      taskId,
      verifyUrl: `${baseUrl}/verify/${proofId}`,
      publicProofUrl: `${baseUrl}/api/guarantee-proofs/${proofId}`,
      timestamp: new Date().toISOString(),
      // Enterprise pricing and ROI information
      enterprise: {
        pricing: config.enterprisePrice,
        roi: config.roiMetric,
        demoMode: 'Simulated crypto payment for evaluation',
        productionFeatures: [
          'Real crypto payment processing (BTC, ETH, USDC, USDT)',
          'Enterprise SLA: 99.95% uptime guarantee',
          '24/7 technical support with <15 min response',
          'Same APIs as demo - no code changes required',
          'Live in production within 48 hours',
        ],
        volumePricing: {
          highVolume: '1M+ transactions/month: Custom enterprise rates',
          dedicated: 'Dedicated infrastructure: Available for enterprise agreements',
        },
      },
      nextSteps: {
        technicalCall: '30-minute architecture review with engineering team',
        contact: {
          email: 'partnerships@phoenix-zero.com',
          phone: '+1 (555) PHOENIX-ZERO',
          calendly: 'https://calendly.com/phoenix-zero-enterprise',
        },
        prepareForCall: [
          'Expected monthly transaction volume',
          'Preferred settlement currencies',
          'Compliance requirements (SEC, GDPR, etc.)',
        ],
      },
    });

  } catch (error) {
    console.error('Demo run error:', error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
