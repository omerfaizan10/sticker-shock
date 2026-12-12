
    
    

with child as (
    select hospital_id as from_field
    from STICKER_SHOCK.marts.fct_negotiated_rates
    where hospital_id is not null
),

parent as (
    select hospital_id as to_field
    from STICKER_SHOCK.marts.dim_hospitals
)

select
    from_field

from child
left join parent
    on child.from_field = parent.to_field

where parent.to_field is null


