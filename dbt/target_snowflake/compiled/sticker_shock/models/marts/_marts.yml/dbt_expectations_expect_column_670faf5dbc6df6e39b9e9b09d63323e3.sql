






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and negotiated_dollar > 0
)
 as expression


    from STICKER_SHOCK.marts.fct_negotiated_rates
    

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







