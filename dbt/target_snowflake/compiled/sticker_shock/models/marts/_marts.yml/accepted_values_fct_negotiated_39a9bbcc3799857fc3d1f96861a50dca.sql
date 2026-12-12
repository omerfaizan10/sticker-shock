
    
    

with all_values as (

    select
        setting as value_field,
        count(*) as n_records

    from STICKER_SHOCK.marts.fct_negotiated_rates
    group by setting

)

select *
from all_values
where value_field not in (
    'inpatient','outpatient','both'
)


