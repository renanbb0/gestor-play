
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
        if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) {
            key = line.split('=')[1].trim().replace(/['"]/g, '');
        }
    });
} catch (e) {
    console.error('Error reading env:', e.message);
}

if (!url || !key) {
    console.error('Missing credentials (need SUPABASE_SERVICE_ROLE_KEY)');
    process.exit(1);
}

const supabase = createClient(url, key);

async function createTable() {
    const { data, error } = await supabase.rpc('exec_sql', {
        sql_string: `
            create table if not exists message_templates (
                id uuid default gen_random_uuid() primary key,
                title text not null,
                content text not null,
                category text default 'Cobrança',
                type text default 'whatsapp',
                created_at timestamptz default now()
            );
            
            alter table message_templates enable row level security;
            
            create policy if not exists "Enable all access for authenticated users"
            on message_templates for all
            to authenticated
            using (true)
            with check (true);
        `
    });

    if (error) {
        console.log('RPC Error:', error.message);
        console.log('Trying direct insert test...');

        // Try to create via insert (won't work but will show error)
        const { error: insertError } = await supabase.from('message_templates').insert([{
            title: 'Test',
            content: 'Test'
        }]);

        if (insertError) {
            console.log('Insert Error:', insertError.message);
        }
    } else {
        console.log('Table created successfully!');
    }
}

createTable();
