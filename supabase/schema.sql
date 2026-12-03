-- Private inventory and buyer requests. Browser code never receives the service-role key.
create table if not exists public.items(
 id text primary key,name text not null,
 original_price integer not null check(original_price>=0),
 price integer not null check(price>=0),
 age integer not null check(age>=0),
 category text not null,
 photos text[] not null default '{}',
 description text not null default '',
 status text not null default 'available' check(status in ('available','reserved','sold')),
 position integer unique not null
);
create table if not exists public.sale_requests(
 id bigint generated always as identity primary key,
 item_id text not null references public.items(id),
 type text not null check(type in ('reservation','offer')),
 person text not null,phone text not null,message text not null default '',
 offer integer check(offer between 1 and 1000000),
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 constraint offer_required check((type='offer' and offer is not null) or (type='reservation' and offer is null))
);
create index if not exists sale_requests_by_item on public.sale_requests(item_id,status);
create index if not exists sale_requests_by_created on public.sale_requests(created_at desc);
alter table public.items enable row level security;
alter table public.sale_requests enable row level security;
revoke all on public.items from anon,authenticated;
revoke all on public.sale_requests from anon,authenticated;
revoke all on all sequences in schema public from anon,authenticated;
create or replace function public.submit_sale_request(item_id text,type text,person text,phone text,message text default '',offer integer default null)
returns bigint language plpgsql security invoker set search_path='' as $$
declare current_status text; reqid bigint;
begin
 if type not in ('reservation','offer') or length(trim(person))<2 or length(trim(phone))<7 or length(coalesce(message,''))>800
 or (type='offer' and (offer is null or offer<1 or offer>1000000))
 or (type='reservation' and offer is not null) then
  raise exception 'invalid request' using errcode='P0001';
 end if;
 select status into current_status from public.items where id=item_id for update;
 if current_status is null or current_status!='available' then raise exception 'item not available' using errcode='P0001'; end if;
 insert into public.sale_requests(item_id,type,person,phone,message,offer)
 values(item_id,type,trim(person),trim(phone),coalesce(message,''),offer) returning id into reqid;
 return reqid;
end $$;
create or replace function public.decide_sale_request(request_id bigint,decision text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare req record; item_state text;
begin
 if decision not in ('accept','decline') then raise exception 'invalid decision' using errcode='P0001'; end if;
 select item_id into req from public.sale_requests where id=request_id;
 if req.item_id is null then raise exception 'request missing' using errcode='P0001';end if;
 select status into item_state from public.items where id=req.item_id for update;
 select * into req from public.sale_requests where id=request_id for update;
 if req.status!='pending' then raise exception 'already processed' using errcode='P0001';end if;
 if decision='accept' and item_state!='available' then raise exception 'item not available' using errcode='P0001';end if;
 update public.sale_requests set status=case when decision='accept' then 'accepted' else 'declined' end where id=request_id;
 if decision='accept' then
  update public.items set status='reserved' where id=req.item_id;
  update public.sale_requests set status='declined' where item_id=req.item_id and id!=request_id and status='pending';
 end if;
 return true;
end $$;
revoke all on function public.submit_sale_request(text,text,text,text,text,integer) from public,anon,authenticated;
revoke all on function public.decide_sale_request(bigint,text) from public,anon,authenticated;
grant execute on function public.submit_sale_request(text,text,text,text,text,integer) to service_role;
grant execute on function public.decide_sale_request(bigint,text) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('sale-photos','sale-photos',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
-- Original spreadsheet values, 15 sale items; do not change existing items on rerun.
insert into public.items(id,name,original_price,price,age,category,photos,description,position) values
('sofa','ספה פינתית אפורה',1300,600,5,'ריהוט',array['sofa.jpg','sofa2.jpg']::text[],'ספה פינתית אפורה מבד.',0),
('tv','טלוויזיה',1000,400,5,'חשמל',array['tv.jpg']::text[],'טלוויזיית Fujicom.',1),
('soundbar','סאונדבר',600,200,3,'חשמל',array['soundbar.jpg']::text[],'סאונדבר שחור.',2),
('fridge','מקרר',1200,300,5,'חשמל',array['fridge.jpg']::text[],'מקרר Sharp לבן.',3),
('oven','תנור',1000,250,5,'חשמל',array['oven.jpg']::text[],'תנור אפייה Lacasa.',4),
('induction','כירת אינדוקציה',1200,400,5,'חשמל','{}'::text[],'',5),
('table','שולחן אוכל',600,250,7,'ריהוט',array['dining.jpg']::text[],'שולחן אוכל מעץ.',6),
('chairs','כיסאות',600,200,7,'ריהוט',array['chairs.jpg']::text[],'כיסאות אוכל.',7),
('desk','שולחן מחשב',200,70,1,'ריהוט',array['desk.jpg']::text[],'שולחן עבודה לבן.',8),
('cabinet','ארונית',250,100,1,'ריהוט','{}'::text[],'יש לאשר את זהות הפריט.',9),
('armchair','כורסה',300,50,7,'ריהוט','{}'::text[],'',10),
('wheels','כזה על גלגלים',250,100,7,'אחר','{}'::text[],'שם זמני מהאקסל.',11),
('bed','מיטה + מזרן',3500,750,5,'ריהוט','{}'::text[],'',12),
('wardrobe','ארון',300,100,6,'ריהוט','{}'::text[],'',13),
('washer','מכונת כביסה',1000,200,5,'חשמל','{}'::text[],'',14)
on conflict(id) do nothing;
