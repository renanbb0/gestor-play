
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Manually parse .env.local
let url = '';
let key = '';

try {
    const envPath = path.join(__dirname, '.env.local');
    if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        envContent.split('\n').forEach(line => {
            if (line.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) url = line.split('=')[1].trim().replace(/['"]/g, '');
            if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) key = line.split('=')[1].trim().replace(/['"]/g, '');
            // Fallback
            if (line.startsWith('NEXT_PUBLIC_SUPABASE_ANON_KEY=') && !key) key = line.split('=')[1].trim().replace(/['"]/g, '');
        });
    }
} catch (e) {
    console.error('Error reading env:', e.message);
}

if (!url || !key) {
    console.error('Missing credentials');
    process.exit(1);
}

const supabase = createClient(url, key);

async function testInsert() {
    console.log('Testing insert with category...');
    const { data, error } = await supabase
        .from('message_templates')
        .insert([
            { title: 'Debug Test', content: 'Debug Content', category: 'Debug' }
        ])
        .select();

    if (error) {
        console.error('Insert Error:', error.message);
        console.error('Details:', error);
    } else {
        console.log('Insert Success!', data);
        // clean up
        if (data && data[0] && data[0].id) {
            await supabase.from('message_templates').delete().eq('id', data[0].id);
            console.log('Cleaned up test record.');
        }
    }
}

testInsert();
