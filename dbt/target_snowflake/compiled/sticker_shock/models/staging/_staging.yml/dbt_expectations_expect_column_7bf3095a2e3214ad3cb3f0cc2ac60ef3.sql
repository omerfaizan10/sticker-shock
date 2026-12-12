






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and lat >= 40.0 and lat <= 41.6
)
 as expression


    from (select * from STICKER_SHOCK.staging.stg_hpt__hospital_geo where lat is not null) dbt_subquery
    

),
validation_errors as (

    select
        *
    from
        grouped_expression
    where
        not(expression = true)

)

select *
from validation_errors







