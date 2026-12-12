
    
    

with child as (
    select file_id as from_field
    from STICKER_SHOCK.bronze.mrf_records
    where file_id is not null
),

parent as (
    select file_id as to_field
    from STICKER_SHOCK.bronze.mrf_files
)

select
    from_field

from child
left join parent
    on child.from_field = parent.to_field

where parent.to_field is null


