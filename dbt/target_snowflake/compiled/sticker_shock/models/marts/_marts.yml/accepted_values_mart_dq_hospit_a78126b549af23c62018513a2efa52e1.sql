
    
    

with all_values as (

    select
        pipeline_outcome as value_field,
        count(*) as n_records

    from STICKER_SHOCK.marts.mart_dq_hospital_scorecard
    group by pipeline_outcome

)

select *
from all_values
where value_field not in (
    'not_retrievable','not_parseable','no_usable_rates','in_mart'
)


