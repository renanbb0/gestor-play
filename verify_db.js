
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function check() {
    const { data, error } = await supabase.from('message_templates').select('category').limit(1);
    if (error) {
        console.log('Error:', error.message);
    } else {
        console.log('Success: Column exists');
    }
}

check();
