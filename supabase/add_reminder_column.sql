-- Add reminder_days_before column to subscriptions table
ALTER TABLE subscriptions 
ADD COLUMN reminder_days_before INTEGER DEFAULT 2;

-- Comment on column
COMMENT ON COLUMN subscriptions.reminder_days_before IS 'Days before expiration to send a reminder';
