






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and lon >= -75.5 and lon <= -73.0
)
 as expression


    from (select * from STICKER_SHOCK.staging.stg_hpt__hospital_geo where lon is not null) dbt_subquery
    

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







