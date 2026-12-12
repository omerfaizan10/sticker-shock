
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_payers
    

    
    
    
    
    as (-- Payer names are free text in MRFs ("AETNA", "Aetna Health Inc", "AETNA [1234]").
-- Map each distinct name to a family with the first matching pattern in the
-- payer_families seed. Unmatched names keep family "Other / unmapped".
with names as (
    select distinct payer_name
    from STICKER_SHOCK.intermediate.int_rate_lines
    where payer_name is not null
),

matches as (
    select
        n.payer_name,
        f.payer_family,
        f.market_hint,
        row_number() over (partition by n.payer_name order by f.priority) as rn
    from names as n
    inner join STICKER_SHOCK.reference.payer_families as f
        on regexp_like(n.payer_name, '.*(' || f.pattern || ').*', 'is')
)

select
    n.payer_name,
    coalesce(m.payer_family, 'Other / unmapped') as payer_family,
    coalesce(m.market_hint, 'unknown') as market_hint
from names as n
left join matches as m
    on n.payer_name = m.payer_name
   and m.rn = 1
    )
;


  