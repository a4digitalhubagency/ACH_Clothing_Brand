-- Canadian dollars, alongside US dollars and naira. On its own: Postgres can't
-- use a new enum value in the transaction that adds it.
ALTER TYPE "Currency" ADD VALUE IF NOT EXISTS 'CAD' BEFORE 'USD';
