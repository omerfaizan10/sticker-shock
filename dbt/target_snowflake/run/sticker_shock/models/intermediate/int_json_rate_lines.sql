
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_json_rate_lines
    

    
    
    
    
    as (-- One row per (JSON item, standard_charges entry, payers_information entry).
-- Items whose standard_charges have no payers keep one line with null payer.
-- Field names cover the v2.x and v3.0 CMS JSON schemas.
with items as (
    select * from STICKER_SHOCK.intermediate.int_records_current
    where record_type = 'json_item'
),

charges as (
    select
        i.file_id,
        i.hospital_id,
        i.layout,
        i.record_index,
        nullif(to_varchar(get(i.record, 'description')), '') as description,
        sc.index as charge_index,
        sc.value as charge
    from items as i,
        
  lateral flatten(input => get(i.record, 'standard_charges')) as sc

),

lines as (
    select
        c.file_id,
        c.hospital_id,
        c.layout,
        c.record_index,
        c.charge_index,
        c.description,
        nullif(to_varchar(get(c.charge, 'setting')), '') as setting,
        nullif(to_varchar(get(c.charge, 'modifier_code')), '') as modifiers,
        nullif(to_varchar(get(c.charge, 'gross_charge')), '') as gross_raw,
        -- seen in the wild instead of gross_charge; kept to flag, not used as the value
        nullif(to_varchar(get(c.charge, 'gross_charges')), '') as gross_nonstandard_raw,
        nullif(to_varchar(get(c.charge, 'discounted_cash')), '') as cash_raw,
        nullif(to_varchar(get(c.charge, 'minimum')), '') as min_raw,
        nullif(to_varchar(get(c.charge, 'maximum')), '') as max_raw,
        nullif(to_varchar(get(c.charge, 'additional_generic_notes')), '') as generic_notes,
        coalesce(p.index, 0) as payer_index,
        nullif(to_varchar(get(p.value, 'payer_name')), '') as payer_name,
        nullif(to_varchar(get(p.value, 'plan_name')), '') as plan_name,
        nullif(to_varchar(get(p.value, 'standard_charge_dollar')), '') as dollar_raw,
        nullif(to_varchar(get(p.value, 'standard_charge_percentage')), '') as percentage_raw,
        nullif(to_varchar(get(p.value, 'standard_charge_algorithm')), '') as algorithm_raw,
        nullif(to_varchar(get(p.value, 'methodology')), '') as methodology_raw,
        nullif(to_varchar(get(p.value, 'median_amount')), '') as median_raw,
        nullif(to_varchar(get(p.value, '10th_percentile')), '') as p10_raw,
        nullif(to_varchar(get(p.value, '90th_percentile')), '') as p90_raw,
        nullif(to_varchar(get(p.value, 'count')), '') as count_raw,
        nullif(to_varchar(get(p.value, 'estimated_amount')), '') as estimated_raw,
        nullif(to_varchar(get(p.value, 'additional_payer_notes')), '') as payer_notes
    from charges as c
    
  , lateral flatten(input => get(c.charge, 'payers_information'), outer => true) as p

)

select * from lines
    )
;


  