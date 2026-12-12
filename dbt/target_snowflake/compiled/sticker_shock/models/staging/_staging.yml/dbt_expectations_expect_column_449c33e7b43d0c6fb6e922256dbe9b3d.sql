




    with grouped_expression as (
    select
        
        
    
  


    
regexp_instr(mrf_url, '^https?://', 1, 1, 0, '')


 > 0
 as expression


    from (select * from STICKER_SHOCK.staging.stg_hpt__discovery_txt where mrf_url is not null) dbt_subquery
    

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




