require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function debug() {
    console.log("--- DEBUG START ---");
    const now = new Date();
    // Force timezone to -03:00 if needed, but let's see default first
    const currentHourMinute = now.toTimeString().slice(0, 5);
    console.log(`Server Time (new Date()): ${now.toString()}`);
    console.log(`Scheduler uses 'now.toTimeString().slice(0, 5)': ${currentHourMinute}`);
    console.log(`Day of month: ${now.getDate()}`);

    // Fetch latest subscription
    const { data: subs, error } = await supabase
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

    if (error) {
        console.error("Supabase Error:", error);
        return;
    }

    if (!subs || subs.length === 0) {
        console.log("No subscriptions found.");
        return;
    }

    const sub = subs[0];
    console.log("\nLast Subscription Created:");
    console.log(`- ID: ${sub.id}`);
    console.log(`- Active: ${sub.active}`);
    console.log(`- Billing Day: ${sub.billing_day}`);
    console.log(`- Reminder Days Before: ${sub.reminder_days_before}`);
    console.log(`- Notification Time (DB): '${sub.notification_time}'`);
    console.log(`- Created At: ${sub.created_at}`);

    // Simulate Scheduler Logic
    console.log("\nSimulating Logic Check:");

    // Time Check
    const subTime = sub.notification_time || '09:00';
    console.log(`1. Time Check: Does '${subTime}' === '${currentHourMinute}'? ${subTime === currentHourMinute ? 'YES' : 'NO'}`);

    // Day Check
    const reminderDays = sub.reminder_days_before || 0;
    const checkDate = new Date();
    checkDate.setDate(now.getDate() + reminderDays);
    const checkDay = checkDate.getDate();
    console.log(`2. Day Check: Today (${now.getDate()}) + Reminder (${reminderDays}) = Day ${checkDay}`);
    console.log(`   Does Day ${checkDay} === Billing Day ${sub.billing_day}? ${checkDay === sub.billing_day ? 'YES' : 'NO'}`);

    console.log("--- DEBUG END ---");
}

debug();
