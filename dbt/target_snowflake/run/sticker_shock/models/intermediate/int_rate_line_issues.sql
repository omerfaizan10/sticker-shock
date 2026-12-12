
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_rate_line_issues
    

    
    
    
    
    as (-- Long form of every failed check: one row per (rate line, issue).


select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'code_type_invalid' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_code_type_invalid
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'drg_type_ambiguous' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_drg_type_ambiguous
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'description_missing' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_description_missing
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'setting_invalid' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_setting_invalid
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'dollar_not_numeric' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_dollar_not_numeric
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'dollar_nonpositive' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_dollar_nonpositive
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'payer_rate_missing' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_payer_rate_missing
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'methodology_invalid' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_methodology_invalid
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'no_price_information' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_no_price_information
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'implausible_rate' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_implausible_rate
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'conflicting_rates_same_plan' as issue_code,
    'blocking' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where issue_conflicting_rates_same_plan
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'dollar_outside_file_minmax' as issue_code,
    'warning' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where warn_dollar_outside_file_minmax
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'allowed_amounts_missing' as issue_code,
    'warning' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where warn_allowed_amounts_missing
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'charge_not_numeric' as issue_code,
    'warning' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where warn_charge_not_numeric
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'nonstandard_field_name' as issue_code,
    'warning' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where warn_nonstandard_field_name
union all

select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    'plan_missing' as issue_code,
    'warning' as severity
from STICKER_SHOCK.intermediate.int_rate_lines_validated
where warn_plan_missing


    )
;


  