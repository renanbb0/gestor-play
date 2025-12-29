create or replace function renew_master_account(account_id uuid, months_to_add int default 1)
returns json
language plpgsql
security definer
as $$
declare
  updated_account json;
begin
  update accounts
  set renewal_date = renewal_date + (months_to_add || ' month')::interval
  where id = account_id
  returning row_to_json(accounts.*) into updated_account;

  return updated_account;
end;
$$;
