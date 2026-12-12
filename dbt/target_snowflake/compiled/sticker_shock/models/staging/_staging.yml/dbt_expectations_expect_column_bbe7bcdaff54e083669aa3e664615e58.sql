




    with grouped_expression as (
    select
        
        
    
  

    length(
        sha256
    ) = 64 as expression


    from (select * from STICKER_SHOCK.staging.stg_hpt__downloads where is_downloaded) dbt_subquery
    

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




