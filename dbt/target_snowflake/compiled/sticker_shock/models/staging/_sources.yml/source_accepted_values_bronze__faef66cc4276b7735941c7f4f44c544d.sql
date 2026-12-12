
    
    

with all_values as (

    select
        http_status as value_field,
        count(*) as n_records

    from STICKER_SHOCK.bronze.discovery_txt
    group by http_status

)

select *
from all_values
where value_field not in (
    '200','301','302','403','404','410','500','502','503','504','522'
)


