





    with grouped_expression as (
    select
        
        
    
  records_total >= records_retained as expression


    from STICKER_SHOCK.staging.stg_hpt__mrf_files
    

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




