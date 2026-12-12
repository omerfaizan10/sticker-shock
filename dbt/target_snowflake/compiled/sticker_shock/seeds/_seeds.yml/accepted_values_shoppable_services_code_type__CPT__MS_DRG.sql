
    
    

with all_values as (

    select
        code_type as value_field,
        count(*) as n_records

    from STICKER_SHOCK.reference.shoppable_services
    group by code_type

)

select *
from all_values
where value_field not in (
    'CPT','MS-DRG'
)


