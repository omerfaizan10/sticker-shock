






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and records_total >= 0
)
 as expression


    from STICKER_SHOCK.bronze.mrf_files
    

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







