






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and negotiated_dollar > 0
)
 as expression


    from (select * from STICKER_SHOCK.intermediate.int_rate_lines_validated where is_clean and negotiated_dollar is not null) dbt_subquery
    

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







