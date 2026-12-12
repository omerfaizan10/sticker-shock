-- One row per (JSON item, standard_charges entry, payers_information entry).
-- Items whose standard_charges have no payers keep one line with null payer.
-- Field names cover the v2.x and v3.0 CMS JSON schemas.
with items as (
    select * from {{ ref('int_records_current') }}
    where record_type = 'json_item'
),

charges as (
    select
        i.file_id,
        i.hospital_id,
        i.layout,
        i.record_index,
        {{ json_text('i.record', 'description') }} as description,
        {{ json_each_idx('sc') }} as charge_index,
        sc.value as charge
    from items as i,
        {{ json_each_from(json_get('i.record', 'standard_charges'), 'sc') }}
),

lines as (
    select
        c.file_id,
        c.hospital_id,
        c.layout,
        c.record_index,
        c.charge_index,
        c.description,
        {{ json_text('c.charge', 'setting') }} as setting,
        {{ json_text('c.charge', 'modifier_code') }} as modifiers,
        {{ json_text('c.charge', 'gross_charge') }} as gross_raw,
        -- seen in the wild instead of gross_charge; kept to flag, not used as the value
        {{ json_text('c.charge', 'gross_charges') }} as gross_nonstandard_raw,
        {{ json_text('c.charge', 'discounted_cash') }} as cash_raw,
        {{ json_text('c.charge', 'minimum') }} as min_raw,
        {{ json_text('c.charge', 'maximum') }} as max_raw,
        {{ json_text('c.charge', 'additional_generic_notes') }} as generic_notes,
        coalesce({{ json_each_idx('p') }}, 0) as payer_index,
        {{ json_text('p.value', 'payer_name') }} as payer_name,
        {{ json_text('p.value', 'plan_name') }} as plan_name,
        {{ json_text('p.value', 'standard_charge_dollar') }} as dollar_raw,
        {{ json_text('p.value', 'standard_charge_percentage') }} as percentage_raw,
        {{ json_text('p.value', 'standard_charge_algorithm') }} as algorithm_raw,
        {{ json_text('p.value', 'methodology') }} as methodology_raw,
        {{ json_text('p.value', 'median_amount') }} as median_raw,
        {{ json_text('p.value', '10th_percentile') }} as p10_raw,
        {{ json_text('p.value', '90th_percentile') }} as p90_raw,
        {{ json_text('p.value', 'count') }} as count_raw,
        {{ json_text('p.value', 'estimated_amount') }} as estimated_raw,
        {{ json_text('p.value', 'additional_payer_notes') }} as payer_notes
    from charges as c
    {{ json_each_left_join(json_get('c.charge', 'payers_information'), 'p') }}
)

select * from lines
