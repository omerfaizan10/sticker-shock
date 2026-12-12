






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and high_to_low_ratio >= 1
)
 as expression


    from (select * from STICKER_SHOCK.marts.mart_service_spread where high_to_low_ratio is not null) dbt_subquery
    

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







