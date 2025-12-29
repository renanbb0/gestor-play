-- Add financial columns to subscriptions
ALTER TABLE "public"."subscriptions" 
ADD COLUMN "price" numeric DEFAULT 0,
ADD COLUMN "billing_day" integer DEFAULT 1,
ADD COLUMN "last_payment_date" date;

-- Add cost column to accounts
ALTER TABLE "public"."accounts"
ADD COLUMN "cost" numeric DEFAULT 0;
