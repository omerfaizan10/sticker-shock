

    with grouped_expression as (
    select
        
        
    
  
count(*) = 70
 as expression


    from STICKER_SHOCK.marts.dim_services
    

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



