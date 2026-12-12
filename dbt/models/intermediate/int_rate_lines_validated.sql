-- Typed and validated rate lines. Every check is a boolean column; blocking
-- checks quarantine the line (it never reaches the marts), warnings are kept and
-- counted. Rules follow the CMS HPT data dictionary v3.0 unless noted.
{% set blocking = [
    'issue_code_type_invalid',
    'issue_drg_type_ambiguous',
    'issue_description_missing',
    'issue_setting_invalid',
    'issue_dollar_not_numeric',
    'issue_dollar_nonpositive',
    'issue_payer_rate_missing',
    'issue_methodology_invalid',
    'issue_no_price_information',
    'issue_implausible_rate',
    'issue_conflicting_rates_same_plan',
] %}
{% set warnings = [
    'warn_dollar_outside_file_minmax',
    'warn_charge_not_numeric',
    'warn_nonstandard_field_name',
    'warn_allowed_amounts_missing',
    'warn_plan_missing',
] %}

with lines as (
    select
        l.*,
        f.template_version,
        f.last_updated_on as mrf_last_updated_on,
        {{ safe_number('l.gross_raw') }} as gross_charge,
        {{ safe_number('l.cash_raw') }} as discounted_cash,
        {{ safe_number('l.min_raw') }} as deidentified_min,
        {{ safe_number('l.max_raw') }} as deidentified_max,
        {{ safe_number('l.dollar_raw') }} as negotiated_dollar,
        {{ safe_number('l.percentage_raw') }} as negotiated_percentage,
        {{ safe_number('l.median_raw') }} as median_allowed,
        upper(trim(l.setting)) as setting_norm,
        upper(trim(l.methodology_raw)) as methodology_norm
    from {{ ref('int_rate_lines_scoped') }} as l
    inner join {{ ref('int_mrf_files_current') }} as f
        on l.file_id = f.file_id
),

-- the same payer and plan listed more than once for one charge with different dollars
conflicts as (
    select file_id as cf_file_id, record_index as cf_record_index, charge_index as cf_charge_index,
           payer_name as cf_payer_name, plan_name as cf_plan_name
    from {{ ref('int_rate_lines_scoped') }}
    where payer_name is not null and dollar_raw is not null
    group by 1, 2, 3, 4, 5
    having count(distinct dollar_raw) > 1
),

valid as (
    select domain, value from {{ ref('cms_valid_values') }}
),

flagged as (
    select
        lines.*,
        (not has_clean_match and has_invalid_code_type) as issue_code_type_invalid,
        (not has_clean_match and has_ambiguous_drg) as issue_drg_type_ambiguous,
        (description is null) as issue_description_missing,
        (setting_norm is null
            or setting_norm not in (select value from valid where domain = 'setting')) as issue_setting_invalid,
        ((gross_raw is not null and gross_charge is null)
            or (cash_raw is not null and discounted_cash is null)
            or (min_raw is not null and deidentified_min is null)
            or (max_raw is not null and deidentified_max is null)) as warn_charge_not_numeric,
        (gross_nonstandard_raw is not null) as warn_nonstandard_field_name,
        (dollar_raw is not null and negotiated_dollar is null) as issue_dollar_not_numeric,
        (negotiated_dollar is not null and negotiated_dollar <= 0) as issue_dollar_nonpositive,
        (payer_name is not null and dollar_raw is null and percentage_raw is null
            and algorithm_raw is null) as issue_payer_rate_missing,
        (payer_name is not null and (methodology_norm is null
            or methodology_norm not in (select value from valid where domain = 'methodology'))) as issue_methodology_invalid,
        (payer_name is null and gross_charge is null and discounted_cash is null
            and negotiated_dollar is null) as issue_no_price_information,
        (service_code_type = 'CPT'
            and negotiated_dollar > {{ var('max_plausible_outpatient_rate') }}) as issue_implausible_rate,
        (cf.cf_file_id is not null) as issue_conflicting_rates_same_plan,
        (negotiated_dollar is not null and deidentified_min is not null and deidentified_max is not null
            and (negotiated_dollar < deidentified_min * (1 - {{ var('minmax_tolerance') }})
              or negotiated_dollar > deidentified_max * (1 + {{ var('minmax_tolerance') }}))) as warn_dollar_outside_file_minmax,
        (template_version like '3%'
            and (percentage_raw is not null or algorithm_raw is not null)
            and coalesce(trim(count_raw), '') not in ('0', '')
            and median_raw is null) as warn_allowed_amounts_missing,
        (payer_name is not null and plan_name is null) as warn_plan_missing
    from lines
    left join conflicts as cf
        on lines.file_id = cf.cf_file_id and lines.record_index = cf.cf_record_index
       and lines.charge_index = cf.cf_charge_index and lines.payer_name = cf.cf_payer_name
       and lines.plan_name is not distinct from cf.cf_plan_name
)

select
    *,
    ({% for c in blocking %}case when coalesce({{ c }}, false) then 1 else 0 end{{ ' + ' if not loop.last }}{% endfor %}) as blocking_issue_count,
    ({% for c in warnings %}case when coalesce({{ c }}, false) then 1 else 0 end{{ ' + ' if not loop.last }}{% endfor %}) as warning_count,
    ({% for c in blocking %}not coalesce({{ c }}, false){{ ' and ' if not loop.last }}{% endfor %}) as is_clean,
    ({% for c in blocking %}not coalesce({{ c }}, false){{ ' and ' if not loop.last }}{% endfor %})
        and payer_name is not null and negotiated_dollar is not null as is_mart_eligible
from flagged
