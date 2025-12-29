
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Manually parse .env.local
let url = '';
let key = '';

try {
    const envPath = path.join(__dirname, '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
        if (line.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) {
            url = line.split('=')[1].trim().replace(/['"]/g, '');
        }
        if (line.startsWith('NEXT_PUBLIC_SUPABASE_ANON_KEY=')) {
            key = line.split('=')[1].trim().replace(/['"]/g, '');
        }
    });
} catch (e) {
    console.error('Error reading env:', e.message);
}

if (!url || !key) {
    console.error('Missing credentials');
    process.exit(1);
}

const supabase = createClient(url, key);

async function check() {
    // Try to select the category column
    const { data, error } = await supabase.from('message_templates').select('category').limit(1);
    if (error) {
        console.log('Error Selecting Category:', error.message);
    } else {
        console.log('Success: Category column exists');
    }
}

check();
