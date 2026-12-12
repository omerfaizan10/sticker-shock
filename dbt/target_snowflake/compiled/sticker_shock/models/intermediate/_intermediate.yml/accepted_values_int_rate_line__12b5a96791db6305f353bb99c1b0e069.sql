
    
    

with all_values as (

    select
        severity as value_field,
        count(*) as n_records

    from STICKER_SHOCK.intermediate.int_rate_line_issues
    group by severity

)

select *
from all_values
where value_field not in (
    'blocking','warning'
)


