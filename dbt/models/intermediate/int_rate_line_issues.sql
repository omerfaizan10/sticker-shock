-- Long form of every failed check: one row per (rate line, issue).
{% set checks = [
    ('issue_code_type_invalid', 'blocking'), ('issue_drg_type_ambiguous', 'blocking'),
    ('issue_description_missing', 'blocking'), ('issue_setting_invalid', 'blocking'),
('issue_dollar_not_numeric', 'blocking'),
    ('issue_dollar_nonpositive', 'blocking'), ('issue_payer_rate_missing', 'blocking'),
    ('issue_methodology_invalid', 'blocking'), ('issue_no_price_information', 'blocking'),
    ('issue_implausible_rate', 'blocking'), ('issue_conflicting_rates_same_plan', 'blocking'),
    ('warn_dollar_outside_file_minmax', 'warning'), ('warn_allowed_amounts_missing', 'warning'),
    ('warn_charge_not_numeric', 'warning'), ('warn_nonstandard_field_name', 'warning'),
    ('warn_plan_missing', 'warning'),
] %}
{% for col, severity in checks %}
select
    rate_line_id,
    file_id,
    hospital_id,
    service_id,
    '{{ col.replace("issue_", "").replace("warn_", "") }}' as issue_code,
    '{{ severity }}' as severity
from {{ ref('int_rate_lines_validated') }}
where {{ col }}
{{ 'union all' if not loop.last }}
{% endfor %}
