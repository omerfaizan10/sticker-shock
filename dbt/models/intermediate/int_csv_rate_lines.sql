-- One row per (CSV record, payer, plan). Tall files already have that grain;
-- wide files are unpivoted from headers like
--   standard_charge|<payer>|<plan>|negotiated_dollar   (4 parts)
--   median_amount|<payer>|<plan>                       (3 parts)
-- All values stay text here; typing and validation happen downstream.
{% set item_fields = {
    'description': 'description',
    'setting': 'setting',
    'modifiers': 'modifiers',
    'standard_charge|gross': 'gross_raw',
    'standard_charge|discounted_cash': 'cash_raw',
    'standard_charge|min': 'min_raw',
    'standard_charge|max': 'max_raw',
    'additional_generic_notes': 'generic_notes',
    'drug_unit_of_measurement': 'drug_unit_raw',
    'drug_type_of_measurement': 'drug_type_raw',
} %}
{% set tall_payer_fields = {
    'payer_name': 'payer_name',
    'plan_name': 'plan_name',
    'standard_charge|negotiated_dollar': 'dollar_raw',
    'standard_charge|negotiated_percentage': 'percentage_raw',
    'standard_charge|negotiated_algorithm': 'algorithm_raw',
    'standard_charge|methodology': 'methodology_raw',
    'median_amount': 'median_raw',
    '10th_percentile': 'p10_raw',
    '90th_percentile': 'p90_raw',
    'count': 'count_raw',
    'estimated_amount': 'estimated_raw',
} %}
{% set wide4 = {
    'negotiated_dollar': 'dollar_raw',
    'negotiated_percentage': 'percentage_raw',
    'negotiated_algorithm': 'algorithm_raw',
    'methodology': 'methodology_raw',
} %}
{% set wide3 = {
    'median_amount': 'median_raw',
    '10th_percentile': 'p10_raw',
    '90th_percentile': 'p90_raw',
    'count': 'count_raw',
    'estimated_amount': 'estimated_raw',
    'additional_payer_notes': 'payer_notes',
} %}
{% set payer_cols = ['dollar_raw', 'percentage_raw', 'algorithm_raw', 'methodology_raw',
                     'median_raw', 'p10_raw', 'p90_raw', 'count_raw', 'estimated_raw'] %}

with cells as (
    select * from {{ ref('int_csv_cells') }}
    where layout in ('cms_csv_tall', 'cms_csv_wide')
),

item_level as (
    select
        file_id,
        hospital_id,
        layout,
        record_index,
        {% for k, alias in item_fields.items() %}
        max(case when column_key_lower = '{{ k }}' then cell_value end) as {{ alias }},
        {% endfor %}
        count(*) as cell_count
    from cells
    group by 1, 2, 3, 4
),

tall_payer as (
    select
        file_id,
        record_index,
        {% for k, alias in tall_payer_fields.items() %}
        max(case when column_key_lower = '{{ k }}' then cell_value end) as {{ alias }},
        {% endfor %}
        cast(null as varchar) as payer_notes
    from cells
    where layout = 'cms_csv_tall'
    group by 1, 2
),

wide_cells as (
    select
        file_id,
        record_index,
        {{ pipe_count('column_key') }} as n_parts,
        lower(split_part(column_key, '|', 1)) as part1,
        trim(split_part(column_key, '|', 2)) as part2,
        trim(split_part(column_key, '|', 3)) as part3,
        lower(split_part(column_key, '|', 4)) as part4,
        cell_value
    from cells
    where layout = 'cms_csv_wide'
      and {{ pipe_count('column_key') }} in (3, 4)
      and lower(split_part(column_key, '|', 1)) <> 'code'
),

wide_payer as (
    select
        file_id,
        record_index,
        part2 as payer_name,
        part3 as plan_name,
        {% for k, alias in wide4.items() %}
        max(case when n_parts = 4 and part1 = 'standard_charge' and part4 = '{{ k }}' then cell_value end) as {{ alias }},
        {% endfor %}
        {% for k, alias in wide3.items() %}
        max(case when n_parts = 3 and part1 = '{{ k }}' then cell_value end) as {{ alias }}{{ ',' if not loop.last }}
        {% endfor %}
    from wide_cells
    group by 1, 2, 3, 4
),

payer_level as (
    select file_id, record_index, payer_name, plan_name,
           {% for c in payer_cols %}{{ c }}, {% endfor %} payer_notes
    from tall_payer
    union all
    select file_id, record_index, payer_name, plan_name,
           {% for c in payer_cols %}{{ c }}, {% endfor %} payer_notes
    from wide_payer
)

select
    i.file_id,
    i.hospital_id,
    i.layout,
    i.record_index,
    0 as charge_index,
    i.description,
    i.setting,
    i.modifiers,
    i.gross_raw,
    i.cash_raw,
    i.min_raw,
    i.max_raw,
    i.generic_notes,
    0 as payer_index,
    p.payer_name,
    p.plan_name,
    {% for c in payer_cols %}p.{{ c }}, {% endfor %}
    p.payer_notes
from item_level as i
left join payer_level as p
    on i.file_id = p.file_id
   and i.record_index = p.record_index
-- a wide record with no payer cells still yields one item-level line (gross/cash only)
