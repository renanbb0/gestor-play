-- Add notification_time column to subscriptions table
ALTER TABLE subscriptions 
ADD COLUMN notification_time text DEFAULT '09:00';

COMMENT ON COLUMN subscriptions.notification_time IS 'Time of day to send the billing reminder (HH:mm)';
