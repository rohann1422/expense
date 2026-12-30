import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_pennywise_suite_32chars';
process.env.JWT_REFRESH_SECRET = 'test_jwt_refresh_secret_for_pennywise_32chars';

const { createApp } = await import('../app.js');
const { toPaise, fromPaise, safePercent, sumPaise } = await import('../utils/money.js');
const { Transaction } = await import('../models/Transaction.js');

let mongoServer;
let app;

let userAToken;
let userBToken;
let userACategories;
let userATransactionId;
let userABudgetId;
let userAGoalId;
let userADecisionId;

describe('PennyWise Backend API & Financial Engine', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri, { dbName: 'expense_tracker' });
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('computes monetary values accurately in integer paise', () => {
    assert.equal(toPaise(0.1) + toPaise(0.2), 30);
    assert.equal(fromPaise(sumPaise([toPaise(0.1), toPaise(0.2)])), 0.3);
    assert.equal(safePercent(1100000, 3000000), 36.67);
    assert.equal(safePercent(100, 0), 0);
  });

  it('returns healthy status on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database.state, 'connected');
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/api/transactions');
    assert.equal(res.status, 401);
  });

  it('registers User A and User B with isolated accounts', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Alice Finance',
      email: 'alice@test.local',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(resA.status, 201);
    assert.ok(resA.body.data.accessToken);
    assert.equal(resA.body.data.user.passwordHash, undefined);
    userAToken = resA.body.data.accessToken;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Bob Finance',
      email: 'bob@test.local',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(resB.status, 201);
    userBToken = resB.body.data.accessToken;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Dup',
      email: 'alice@test.local',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(dup.status, 409);
  });

  it('completes onboarding for User A with ₹25,000 monthly budget', async () => {
    const res = await request(app)
      .post('/api/auth/onboarding')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        occupation: 'Engineer',
        monthlyIncome: 30000,
        preferredCurrency: 'INR',
        salaryDate: 1,
        financialGoals: ['Save more money', 'Build an emergency fund'],
        monthlyBudget: 25000,
        customCategories: [{ name: 'Gadgets', icon: 'Smartphone', color: '#0EA5E9' }],
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.onboardingCompleted, true);
    userACategories = res.body.data.categories;
    assert.ok(userACategories.some((c) => c.name === 'Gadgets'));
  });

  it('records income and expenses and computes exact dashboard totals', async () => {
    const catId = (name, type = 'expense') =>
      userACategories.find((c) => c.type === type && c.name === name)._id;
    const todayIso = new Date().toISOString();

    // Income ₹30,000
    const incRes = await request(app)
      .post('/api/income')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Monthly Salary',
        amount: 30000,
        source: 'Salary',
        transactionDate: todayIso,
      });
    assert.equal(incRes.status, 201);

    // Expenses totaling ₹19,000
    const expenses = [
      { title: 'Apartment Rent', amount: 7000, cat: 'Rent', cls: 'essential' },
      { title: 'Swiggy Dinner', amount: 3000, cat: 'Food', cls: 'non_essential', merchant: 'Swiggy' },
      { title: 'Metro Pass', amount: 2000, cat: 'Transportation', cls: 'essential' },
      { title: 'New Clothes', amount: 4000, cat: 'Shopping', cls: 'optional' },
      { title: 'OTT Bundle', amount: 1000, cat: 'Subscriptions', cls: 'optional' },
      { title: 'Misc Spend', amount: 1850, cat: 'Other', cls: 'optional' },
      { title: 'Evening Tea', amount: 150, cat: 'Other', cls: 'optional' },
    ];

    for (const exp of expenses) {
      const r = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: exp.title,
          type: 'expense',
          amount: exp.amount,
          categoryId: catId(exp.cat),
          paymentMethod: 'UPI',
          merchant: exp.merchant || '',
          transactionDate: todayIso,
          spendingClassification: exp.cls,
        });
      assert.equal(r.status, 201);
      if (!userATransactionId) userATransactionId = r.body.data._id;
    }

    // Reject negative / zero amount
    const badTx = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Invalid Expense',
        amount: -50,
        categoryId: catId('Food'),
        transactionDate: todayIso,
      });
    assert.equal(badTx.status, 400);

    // Dashboard summary check
    const sumRes = await request(app)
      .get('/api/transactions/summary?period=this_month')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(sumRes.status, 200);
    const ov = sumRes.body.data.overview;
    assert.equal(ov.totalIncome, 30000);
    assert.equal(ov.totalExpenses, 19000);
    assert.equal(ov.remainingBalance, 11000);
    assert.equal(ov.monthlyBudget, 25000);
    assert.equal(ov.budgetRemaining, 6000);
    assert.equal(ov.savingsRate, 36.67);
  });

  it('enforces strict user data isolation across endpoints', async () => {
    const getTx = await request(app)
      .get(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(getTx.status, 404);

    const delTx = await request(app)
      .delete(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(delTx.status, 404);

    const listB = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.data.items.length, 0);
  });

  it('prevents duplicate active budgets and generates 70%+ threshold notifications', async () => {
    const foodCatId = userACategories.find((c) => c.name === 'Food' && c.type === 'expense')._id;

    const b1 = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Food Budget', categoryId: foodCatId, budgetAmount: 4000, periodType: 'monthly' });
    assert.equal(b1.status, 201);
    userABudgetId = b1.body.data._id;

    // Duplicate must return 409
    const dup = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Food Budget 2', categoryId: foodCatId, budgetAmount: 5000, periodType: 'monthly' });
    assert.equal(dup.status, 409);

    // Budget should report 75% utilisation (₹3,000 / ₹4,000) and approaching_limit
    const listRes = await request(app)
      .get('/api/budgets')
      .set('Authorization', `Bearer ${userAToken}`);
    const foodBudget = listRes.body.data.find((b) => b._id === userABudgetId);
    assert.equal(foodBudget.utilisationPct, 75);
    assert.equal(foodBudget.status, 'approaching_limit');

    // Notification should have been generated
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.ok(notifRes.body.data.items.some((n) => n.type === 'budget_warning'));
  });

  it('handles savings goal contributions atomically without inflating expenses', async () => {
    const goalRes = await request(app)
      .post('/api/savings-goals')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ goalName: 'New Laptop', targetAmount: 60000, currentAmount: 10000, priority: 'high' });
    assert.equal(goalRes.status, 201);
    userAGoalId = goalRes.body.data._id;

    const addRes = await request(app)
      .post(`/api/savings-goals/${userAGoalId}/contributions`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ amount: 10000, type: 'deposit', note: 'Monthly transfer' });
    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.data.currentAmountMajor, 20000);
    assert.equal(addRes.body.data.progressPct, 33.33);

    // Over-withdrawal blocked
    const badW = await request(app)
      .post(`/api/savings-goals/${userAGoalId}/contributions`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ amount: 50000, type: 'withdrawal' });
    assert.equal(badW.status, 400);

    // Expenses remain unchanged at ₹19,000
    const sumRes = await request(app)
      .get('/api/transactions/summary?period=this_month')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(sumRes.body.data.overview.totalExpenses, 19000);
  });

  it('processes recurring transactions idempotently without duplicates', async () => {
    const billsCatId = userACategories.find((c) => c.name === 'Bills' && c.type === 'expense')._id;
    const today = new Date().toISOString().slice(0, 10);

    const recRes = await request(app)
      .post('/api/recurring')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Fiber Internet',
        amount: 799,
        type: 'expense',
        categoryId: billsCatId,
        frequency: 'monthly',
        startDate: today,
      });
    assert.equal(recRes.status, 201);

    // Run processor twice
    const p1 = await request(app)
      .post('/api/recurring/process')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(p1.status, 200);
    assert.equal(p1.body.data.createdCount, 1);

    const p2 = await request(app)
      .post('/api/recurring/process')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(p2.status, 200);
    assert.equal(p2.body.data.createdCount, 0);

    const count = await Transaction.countDocuments({
      recurringTransactionId: recRes.body.data._id,
    });
    assert.equal(count, 1);
  });

  it('evaluates purchases via "Should I Buy This?" assistant', async () => {
    const shopCatId = userACategories.find((c) => c.name === 'Shopping' && c.type === 'expense')._id;
    const evalRes = await request(app)
      .post('/api/purchase-assistant/evaluate')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        productName: 'Wireless Headphones',
        amount: 8000,
        categoryId: shopCatId,
        isNecessary: false,
        isPlanned: false,
        canWait: true,
      });
    assert.equal(evalRes.status, 201);
    assert.equal(evalRes.body.data.recommendation, 'avoid_for_now');
    userADecisionId = evalRes.body.data._id;

    const statusRes = await request(app)
      .patch(`/api/purchase-assistant/${userADecisionId}/status`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ decisionStatus: 'skipped' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.decisionStatus, 'skipped');
  });

  it('returns real spending insights and exports CSV/Excel/PDF reports', async () => {
    const insRes = await request(app)
      .get('/api/insights')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(insRes.status, 200);
    assert.equal(insRes.body.data.hasData, true);
    assert.ok(insRes.body.data.insights.length > 0);

    const askRes = await request(app)
      .post('/api/insights/ask')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ question: 'How much am I saving this month?' });
    assert.equal(askRes.status, 200);
    assert.ok(askRes.body.data.answer.length > 10);

    const csvRes = await request(app)
      .get('/api/reports/export/csv')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /Apartment Rent/);

    const xlsxRes = await request(app)
      .get('/api/reports/export/excel')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(xlsxRes.status, 200);
    assert.match(xlsxRes.headers['content-type'], /spreadsheetml/);

    const pdfRes = await request(app)
      .get('/api/reports/export/pdf')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
  });

  it('prevents cross-user access to purchase evaluations and budgets', async () => {
    const pRes = await request(app)
      .get(`/api/purchase-assistant/${userADecisionId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(pRes.status, 404);

    const bDel = await request(app)
      .delete(`/api/budgets/${userABudgetId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(bDel.status, 404);
  });
});
