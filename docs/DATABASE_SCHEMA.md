# PennyWise Database Schema (`expense_tracker`)

All monetary fields are stored as **integer minor units (paise)** to eliminate floating-point precision drift.

## Collections (11 Total)

1. **`users`**
   - `name`, `email` (unique, indexed), `passwordHash` (select: false), `phone`, `profileImage`, `role`
   - `isEmailVerified`, `emailVerificationTokenHash`, `passwordResetTokenHash`, `passwordResetExpiresAt`
   - `occupation`, `monthlyIncome` (paise), `salaryDate` (1–31), `preferredCurrency`, `financialGoals[]`, `onboardingCompleted`
   - `tokenVersion` (for global logout/revocation), `refreshTokensHash[]` (select: false), `isDemoAccount`

2. **`categories`**
   - `userId` (indexed), `name`, `type` (`expense` | `income`), `icon`, `color`, `isDefault`, `isActive`
   - Unique case-insensitive compound index: `{ userId: 1, name: 1, type: 1 }`

3. **`transactions`**
   - `userId`, `title`, `type` (`income` | `expense`), `amount` (integer paise > 0), `categoryId`, `paymentMethod`, `merchant`, `source`, `description`, `transactionDate`
   - `spendingClassification` (`essential` | `non_essential` | `optional` | `planned_purchase`)
   - `tags[]`, `receiptUrl`, `receiptPublicId`, `isRecurring`, `recurringTransactionId`, `recurringOccurrenceKey`
   - Indexes: `{ userId, transactionDate: -1 }`, `{ userId, type, transactionDate: -1 }`, `{ userId, categoryId, transactionDate: -1 }`
   - **Idempotency unique partial index**: `{ recurringTransactionId: 1, recurringOccurrenceKey: 1 }`

4. **`budgets`**
   - `userId`, `name`, `categoryId` (`null` for overall budget), `budgetAmount` (paise), `periodType` (`monthly` | `weekly` | `custom`), `startDate`, `endDate`, `alertThresholds[]` (default `[70, 85, 100]`), `isActive`

5. **`savings_goals`**
   - `userId`, `goalName`, `targetAmount` (paise), `currentAmount` (paise), `targetDate`, `priority`, `status` (`active` | `completed` | `paused`), `description`, `contributions[]` (`amount`, `type`, `note`, `date`)

6. **`recurring_transactions`**
   - `userId`, `title`, `amount` (paise), `type`, `categoryId`, `paymentMethod`, `merchant`, `description`, `frequency`, `startDate`, `endDate`, `nextDueDate`, `status` (`active` | `paused` | `cancelled`), `isActive`, `lastProcessedDate`

7. **`purchase_decisions`**
   - `userId`, `productName`, `amount` (paise), `categoryId`, `isNecessary`, `isPlanned`, `canWait`, `availableMonthlyBudget`, `notes`
   - `recommendation` (`good_to_buy` | `consider_waiting` | `avoid_for_now`), `recommendationText`, `evaluationDetails`, `suggestions[]`, `decisionStatus` (`pending` | `bought` | `skipped` | `waiting`)

8. **`notifications`**
   - `userId`, `title`, `message`, `type`, `isRead`, `relatedEntityId`, `relatedEntityType`, `dedupeKey`
   - Unique partial index `{ userId, dedupeKey }` prevents notification spam.

9. **`financial_insights`**
   - `userId`, `insightType`, `title`, `message`, `severity`, `metrics`, `periodKey`, `source` (`rule_engine` | `ai`), `isDismissed`, `generatedAt`

10. **`user_settings`**
    - `userId` (unique), `theme`, `currency`, `dateFormat`, `budgetAlertThresholds[]`, `smallTransactionThresholdPaise`, `notificationPreferences {}`, `aiInsightsEnabled`

11. **`audit_logs`**
    - `userId`, `action`, `entityType`, `entityId`, `metadata`, `ipAddress`, `userAgent`, `createdAt`
