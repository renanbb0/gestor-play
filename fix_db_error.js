
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

async function fixConstraint() {
    // 1. Load credentials
    let url = '';
    let key = '';

    try {
        const envPath = path.join(__dirname, '.env.local');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const lines = envContent.split(/\r?\n/); // Handle CRLF

            lines.forEach(line => {
                const cleanLine = line.trim();
                if (!cleanLine || cleanLine.startsWith('#')) return;

                // Flexible split for key=value
                const match = cleanLine.match(/^([^=]+)=(.*)$/);
                if (match) {
                    const keyName = match[1].trim();
                    let val = match[2].trim();
                    // Remove quotes
                    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.slice(1, -1);
                    }

                    if (keyName === 'NEXT_PUBLIC_SUPABASE_URL') url = val;
                    if (keyName === 'SUPABASE_SERVICE_ROLE_KEY') key = val;
                    // Fallback to Anon key if Service Role not found (might fail for DDL but worth trying if RPC allows)
                    if (keyName === 'NEXT_PUBLIC_SUPABASE_ANON_KEY' && !key) {
                        console.log('Using ANON KEY (Service Role Key not found)...');
                        key = val;
                    }
                }
            });
        }
    } catch (e) {
        console.error('Error reading .env.local:', e.message);
    }

    if (!url || !key) {
        console.error('Missing credentials. URL found:', !!url, 'Key found:', !!key);
        process.exit(1);
    }

    console.log('Connecting to Supabase...');
    const supabase = createClient(url, key);

    // 2. Execute SQL
    console.log('Fixing FK constraint...');

    const sql = `
        DO $$
        BEGIN
            -- Drop the existing constraint if it exists
            IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_profile_id_fkey') THEN
                ALTER TABLE subscriptions DROP CONSTRAINT subscriptions_profile_id_fkey;
            END IF;

            -- Add the new constraint with ON DELETE CASCADE
            ALTER TABLE subscriptions
            ADD CONSTRAINT subscriptions_profile_id_fkey
            FOREIGN KEY (profile_id)
            REFERENCES profiles(id)
            ON DELETE CASCADE;
        END $$;
    `;

    const { data, error } = await supabase.rpc('exec_sql', { sql_string: sql });

    if (error) {
        console.error('Error executing SQL via RPC:', error.message);
        console.log('Details:', error);
    } else {
        console.log('Successfully updated constraint to ON DELETE CASCADE.');
    }
}

fixConstraint();
