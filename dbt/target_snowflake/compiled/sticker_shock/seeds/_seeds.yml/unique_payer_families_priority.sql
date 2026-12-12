
    
    

select
    priority as unique_field,
    count(*) as n_records

from STICKER_SHOCK.reference.payer_families
where priority is not null
group by priority
having count(*) > 1


