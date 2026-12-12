






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and code_position >= 1 and code_position <= 50
)
 as expression


    from STICKER_SHOCK.intermediate.int_record_codes
    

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







