
    
    

with all_values as (

    select
        methodology as value_field,
        count(*) as n_records

    from STICKER_SHOCK.marts.fct_negotiated_rates
    group by methodology

)

select *
from all_values
where value_field not in (
    'case rate','fee schedule','percent of total billed charges','per diem','other'
)


