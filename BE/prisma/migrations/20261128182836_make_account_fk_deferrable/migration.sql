-- Check the "account still has entries" rule when the whole operation commits,
-- so deleting a user can cascade to accounts, transactions and entries in any order.
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_account_id_user_id_fkey";

ALTER TABLE "ledger_entries"
  ADD CONSTRAINT "ledger_entries_account_id_user_id_fkey"
  FOREIGN KEY ("account_id", "user_id") REFERENCES "accounts"("id", "user_id")
  ON UPDATE CASCADE ON DELETE NO ACTION
  DEFERRABLE INITIALLY DEFERRED;
