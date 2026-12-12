
    
    

with child as (
    select service_id as from_field
    from STICKER_SHOCK.intermediate.int_rate_lines_scoped
    where service_id is not null
),

parent as (
    select service_id as to_field
    from STICKER_SHOCK.marts.dim_services
)

select
    from_field

from child
left join parent
    on child.from_field = parent.to_field

where parent.to_field is null


