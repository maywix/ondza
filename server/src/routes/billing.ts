import { Router, type Request, type Response } from 'express';
import Stripe from 'stripe';
import { config } from '../config.js';
import { db, serializeUser, type UserRow } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

const stripe = config.stripeSecretKey
  ? new Stripe(config.stripeSecretKey)
  : null;

router.get('/status', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;
  res.json({
    user: serializeUser(user),
    billing: {
      stripeConfigured: Boolean(stripe && config.stripePriceId && config.stripeWebhookSecret),
      allowDemoUpgrade: config.allowDemoUpgrade,
      proPriceEur: config.proPriceEur,
      freeQuotaMinutes: Math.round(config.freeQuotaSeconds / 60),
    },
  });
});

router.post('/checkout', requireAuth, async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;

  if (user.plan === 'pro') {
    res.status(400).json({ error: 'Votre compte dispose déjà de Ondza Pro (illimité).' });
    return;
  }

  if (!stripe || !config.stripePriceId || !config.stripeWebhookSecret) {
    res.status(503).json({
      code: 'STRIPE_NOT_CONFIGURED',
      error: 'Stripe n’est pas encore configuré sur ce serveur.',
      allowDemoUpgrade: config.allowDemoUpgrade,
    });
    return;
  }

  try {
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.display_name,
        metadata: { ondzaUserId: user.id },
      });
      customerId = customer.id;
      db.prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?').run(customerId, user.id);
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: config.stripePriceId, quantity: 1 }],
      success_url: `${config.publicUrl}/?billing=success`,
      cancel_url: `${config.publicUrl}/?billing=cancel`,
      metadata: { ondzaUserId: user.id },
      subscription_data: {
        metadata: { ondzaUserId: user.id },
      },
    });

    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erreur lors de la création de la session Stripe.' });
  }
});

router.post('/portal', requireAuth, async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;
  if (!stripe || !user.stripe_customer_id) {
    res.status(400).json({ error: 'Aucun portail Stripe associé à ce compte.' });
    return;
  }
  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: config.publicUrl,
    });
    res.json({ url: portal.url });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erreur Stripe Portal.' });
  }
});

router.post('/demo-upgrade', requireAuth, (req, res) => {
  if (!config.allowDemoUpgrade) {
    res.status(403).json({ error: 'Le mode démo est désactivé sur ce serveur.' });
    return;
  }
  const desiredPlan = req.body?.plan === 'free' ? 'free' : 'pro';
  db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(desiredPlan, req.user!.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;
  res.json({ user: serializeUser(updated) });
});

export async function handleStripeWebhook(req: Request, res: Response): Promise<void> {
  if (!stripe || !config.stripeWebhookSecret) {
    res.status(400).send('Stripe webhook not configured.');
    return;
  }

  const signature = req.headers['stripe-signature'];
  if (typeof signature !== 'string') {
    res.status(400).send('Missing stripe-signature header.');
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, config.stripeWebhookSecret);
  } catch (err: any) {
    res.status(400).send(`Webhook signature error: ${err?.message}`);
    return;
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.ondzaUserId ?? session.metadata?.trucwaxUserId;
      const customerId = typeof session.customer === 'string' ? session.customer : null;
      const subscriptionId =
        typeof session.subscription === 'string' ? session.subscription : null;
      if (userId && subscriptionId && session.payment_status === 'paid') {
        db.prepare(
          `UPDATE users SET plan = 'pro', stripe_customer_id = COALESCE(?, stripe_customer_id), stripe_subscription_id = ? WHERE id = ?`
        ).run(customerId, subscriptionId, userId);
      }
      break;
    }
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription;
      const active = sub.status === 'active' || sub.status === 'trialing';
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (customerId) {
        db.prepare(
          `UPDATE users SET plan = ?, stripe_subscription_id = ? WHERE stripe_customer_id = ?`
        ).run(active ? 'pro' : 'free', sub.id, customerId);
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (customerId) {
        db.prepare(
          `UPDATE users SET plan = 'free', stripe_subscription_id = NULL WHERE stripe_customer_id = ? AND stripe_subscription_id = ?`
        ).run(customerId, sub.id);
      }
      break;
    }
    default:
      break;
  }

  res.json({ received: true });
}

export default router;
