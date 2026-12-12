
    
    

select
    code as unique_field,
    count(*) as n_records

from STICKER_SHOCK.reference.shoppable_services
where code is not null
group by code
having count(*) > 1


