-- Function to Renew Subscription (Confirm Payment)
create or replace function renew_subscription(sub_id uuid)
returns setof subscriptions
language plpgsql
security definer
as $$
begin
  return query
  update subscriptions
  set 
    active = true,
    last_payment_date = now(),
    -- Advance due_date by 1 month. Assumes due_date is stored as text 'YYYY-MM-DD' or date.
    -- If it's text 'YYYY-MM-DD', cast to date, add interval, cast back to text/date.
    -- Based on frontend code: `due_date: format(..., 'yyyy-MM-dd')` which implies text or date column.
    due_date = (due_date::date + interval '1 month')::text
  where id = sub_id
  returning *;
end;
$$;

-- Function to Cancel Subscription and Release Profile
create or replace function cancel_and_release(sub_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  target_profile_id uuid;
begin
  -- 1. Get the profile_id associated with this subscription
  select profile_id into target_profile_id
  from subscriptions
  where id = sub_id;

  -- 2. Update Subscription status to inactive
  update subscriptions
  set active = false
  where id = sub_id;

  -- 3. Release the Profile if one exists
  if target_profile_id is not null then
    update profiles
    set status = 'available'
    where id = target_profile_id;
  end if;
end;
$$;
