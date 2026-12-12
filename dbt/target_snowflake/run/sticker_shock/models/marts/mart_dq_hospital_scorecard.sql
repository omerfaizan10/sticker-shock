
  
    

create or replace transient table STICKER_SHOCK.marts.mart_dq_hospital_scorecard
    

    
    
    
    
    as (-- The reconciliation headline: for every selected hospital, how far its file got
-- through the pipeline and what was caught on the way.
with h as (
    select * from STICKER_SHOCK.marts.dim_hospitals
),

f as (
    select * from STICKER_SHOCK.intermediate.int_mrf_files_current
),

lines as (
    select
        hospital_id,
        count(*) as rate_lines_in_scope,
        sum(case when is_clean then 1 else 0 end) as rate_lines_clean,
        sum(case when not is_clean then 1 else 0 end) as rate_lines_quarantined,
        sum(case when is_mart_eligible then 1 else 0 end) as rate_lines_in_mart,
        sum(case when is_clean and not is_mart_eligible then 1 else 0 end) as rate_lines_clean_without_dollar,
        sum(case when warning_count > 0 then 1 else 0 end) as rate_lines_with_warnings,
        count(distinct case when is_mart_eligible then service_id end) as services_in_mart
    from STICKER_SHOCK.intermediate.int_rate_lines_validated
    group by 1
),

checks as (
    select
        hospital_id,
        count(*) as header_checks,
        sum(case when passed then 1 else 0 end) as header_checks_passed,
        
    listagg(
        case when not passed then check_name end,
        ', '
        )
        within group (order by check_name) as header_checks_failed
    from STICKER_SHOCK.intermediate.int_file_compliance_checks
    group by 1
)

select
    h.hospital_id,
    h.hospital_name,
    h.state,
    h.system_name,
    h.miles_from_newark,
    h.mrf_url,
    h.download_status,
    h.mrf_http_status,
    h.downloaded_bytes,
    h.layout,
    h.template_version,
    h.mrf_last_updated_on,
    h.parse_status,
    h.parse_error,
    f.records_total,
    f.records_malformed,
    case when f.records_total > 0
         then round(100.0 * (f.records_total - f.records_malformed) / f.records_total, 2) end as pct_records_parsed_clean,
    f.records_retained as records_with_shoppable_codes,
    coalesce(l.rate_lines_in_scope, 0) as rate_lines_in_scope,
    coalesce(l.rate_lines_clean, 0) as rate_lines_clean,
    coalesce(l.rate_lines_quarantined, 0) as rate_lines_quarantined,
    coalesce(l.rate_lines_in_mart, 0) as rate_lines_in_mart,
    coalesce(l.rate_lines_clean_without_dollar, 0) as rate_lines_clean_without_dollar,
    coalesce(l.rate_lines_with_warnings, 0) as rate_lines_with_warnings,
    case when l.rate_lines_in_scope > 0
         then round(100.0 * l.rate_lines_clean / l.rate_lines_in_scope, 2) end as pct_rate_lines_clean,
    coalesce(l.services_in_mart, 0) as services_in_mart,
    c.header_checks,
    c.header_checks_passed,
    c.header_checks_failed,
    case
        when coalesce(h.download_status, 'missing') not in ('ok', 'cached') then 'not_retrievable'
        when h.parse_status = 'failed' then 'not_parseable'
        when coalesce(l.rate_lines_in_mart, 0) = 0 then 'no_usable_rates'
        else 'in_mart'
    end as pipeline_outcome
from h
left join f on h.hospital_id = f.hospital_id
left join lines as l on h.hospital_id = l.hospital_id
left join checks as c on h.hospital_id = c.hospital_id
    )
;


  