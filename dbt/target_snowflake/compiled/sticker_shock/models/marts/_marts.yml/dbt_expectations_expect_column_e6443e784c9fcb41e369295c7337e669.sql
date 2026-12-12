






    with grouped_expression as (
    select
        
        
    
  
( 1=1 and pct_records_parsed_clean >= 0 and pct_records_parsed_clean <= 100
)
 as expression


    from (select * from STICKER_SHOCK.marts.mart_dq_hospital_scorecard where pct_records_parsed_clean is not null) dbt_subquery
    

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







