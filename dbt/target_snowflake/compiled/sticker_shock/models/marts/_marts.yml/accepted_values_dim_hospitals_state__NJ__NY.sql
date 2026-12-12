
    
    

with all_values as (

    select
        state as value_field,
        count(*) as n_records

    from STICKER_SHOCK.marts.dim_hospitals
    group by state

)

select *
from all_values
where value_field not in (
    'NJ','NY'
)


