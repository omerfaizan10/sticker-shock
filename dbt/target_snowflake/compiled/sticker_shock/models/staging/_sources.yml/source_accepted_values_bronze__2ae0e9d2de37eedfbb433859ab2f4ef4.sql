
    
    

with all_values as (

    select
        parse_status as value_field,
        count(*) as n_records

    from STICKER_SHOCK.bronze.mrf_files
    group by parse_status

)

select *
from all_values
where value_field not in (
    'parsed','failed'
)


