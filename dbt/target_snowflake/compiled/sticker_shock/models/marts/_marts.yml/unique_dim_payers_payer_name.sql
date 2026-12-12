
    
    

select
    payer_name as unique_field,
    count(*) as n_records

from STICKER_SHOCK.marts.dim_payers
where payer_name is not null
group by payer_name
having count(*) > 1


