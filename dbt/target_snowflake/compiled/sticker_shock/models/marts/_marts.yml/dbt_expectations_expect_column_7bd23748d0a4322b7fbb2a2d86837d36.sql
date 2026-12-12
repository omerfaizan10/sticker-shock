






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and miles_from_newark >= 0 and miles_from_newark <= 80
)
 as expression


    from (select * from STICKER_SHOCK.marts.dim_hospitals where miles_from_newark is not null) dbt_subquery
    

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







