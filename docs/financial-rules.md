# Financial rules

Rules the code must always follow. Add to this file as each feature is built.

## Accounts and balances
- An account's balance is the SUM of its ledger entries. It is never stored.
- Positive entries add to the balance, negative entries subtract.
- Credit cards are liability accounts: money owed is a negative balance.
- An account with a non-zero balance cannot be archived.

## Money
- Amounts are exact decimals: stored as Decimal(19,4), sent in JSON as text ("1250.50").
- Input accepts at most 2 decimal places for now.
- No floating-point arithmetic is ever used for money.

## Opening balances
- Recorded as a transaction of type OPENING_BALANCE (source SYSTEM) with one ledger entry.
- A zero opening balance creates no transaction.

## Dates
- A transaction date is a calendar date with no time.
- "Today" is calculated in the user's own timezone.
- Timestamps (created_at and similar) are stored in UTC.

## Data isolation
- Every financial record carries user_id.
- A ledger entry can only link to an account and a transaction of the same user (enforced by the database).
- Another user's record is reported as "not found".