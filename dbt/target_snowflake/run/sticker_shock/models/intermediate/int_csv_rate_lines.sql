
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_csv_rate_lines
    

    
    
    
    
    as (-- One row per (CSV record, payer, plan). Tall files already have that grain;
-- wide files are unpivoted from headers like
--   standard_charge|<payer>|<plan>|negotiated_dollar   (4 parts)
--   median_amount|<payer>|<plan>                       (3 parts)
-- All values stay text here; typing and validation happen downstream.






with cells as (
    select * from STICKER_SHOCK.intermediate.int_csv_cells
    where layout in ('cms_csv_tall', 'cms_csv_wide')
),

item_level as (
    select
        file_id,
        hospital_id,
        layout,
        record_index,
        
        max(case when column_key_lower = 'description' then cell_value end) as description,
        
        max(case when column_key_lower = 'setting' then cell_value end) as setting,
        
        max(case when column_key_lower = 'modifiers' then cell_value end) as modifiers,
        
        max(case when column_key_lower = 'standard_charge|gross' then cell_value end) as gross_raw,
        
        max(case when column_key_lower = 'standard_charge|discounted_cash' then cell_value end) as cash_raw,
        
        max(case when column_key_lower = 'standard_charge|min' then cell_value end) as min_raw,
        
        max(case when column_key_lower = 'standard_charge|max' then cell_value end) as max_raw,
        
        max(case when column_key_lower = 'additional_generic_notes' then cell_value end) as generic_notes,
        
        max(case when column_key_lower = 'drug_unit_of_measurement' then cell_value end) as drug_unit_raw,
        
        max(case when column_key_lower = 'drug_type_of_measurement' then cell_value end) as drug_type_raw,
        
        count(*) as cell_count
    from cells
    group by 1, 2, 3, 4
),

tall_payer as (
    select
        file_id,
        record_index,
        
        max(case when column_key_lower = 'payer_name' then cell_value end) as payer_name,
        
        max(case when column_key_lower = 'plan_name' then cell_value end) as plan_name,
        
        max(case when column_key_lower = 'standard_charge|negotiated_dollar' then cell_value end) as dollar_raw,
        
        max(case when column_key_lower = 'standard_charge|negotiated_percentage' then cell_value end) as percentage_raw,
        
        max(case when column_key_lower = 'standard_charge|negotiated_algorithm' then cell_value end) as algorithm_raw,
        
        max(case when column_key_lower = 'standard_charge|methodology' then cell_value end) as methodology_raw,
        
        max(case when column_key_lower = 'median_amount' then cell_value end) as median_raw,
        
        max(case when column_key_lower = '10th_percentile' then cell_value end) as p10_raw,
        
        max(case when column_key_lower = '90th_percentile' then cell_value end) as p90_raw,
        
        max(case when column_key_lower = 'count' then cell_value end) as count_raw,
        
        max(case when column_key_lower = 'estimated_amount' then cell_value end) as estimated_raw,
        
        cast(null as varchar) as payer_notes
    from cells
    where layout = 'cms_csv_tall'
    group by 1, 2
),

wide_cells as (
    select
        file_id,
        record_index,
        (length(column_key) - length(replace(column_key, '|', '')) + 1) as n_parts,
        lower(split_part(column_key, '|', 1)) as part1,
        trim(split_part(column_key, '|', 2)) as part2,
        trim(split_part(column_key, '|', 3)) as part3,
        lower(split_part(column_key, '|', 4)) as part4,
        cell_value
    from cells
    where layout = 'cms_csv_wide'
      and (length(column_key) - length(replace(column_key, '|', '')) + 1) in (3, 4)
      and lower(split_part(column_key, '|', 1)) <> 'code'
),

wide_payer as (
    select
        file_id,
        record_index,
        part2 as payer_name,
        part3 as plan_name,
        
        max(case when n_parts = 4 and part1 = 'standard_charge' and part4 = 'negotiated_dollar' then cell_value end) as dollar_raw,
        
        max(case when n_parts = 4 and part1 = 'standard_charge' and part4 = 'negotiated_percentage' then cell_value end) as percentage_raw,
        
        max(case when n_parts = 4 and part1 = 'standard_charge' and part4 = 'negotiated_algorithm' then cell_value end) as algorithm_raw,
        
        max(case when n_parts = 4 and part1 = 'standard_charge' and part4 = 'methodology' then cell_value end) as methodology_raw,
        
        
        max(case when n_parts = 3 and part1 = 'median_amount' then cell_value end) as median_raw,
        
        max(case when n_parts = 3 and part1 = '10th_percentile' then cell_value end) as p10_raw,
        
        max(case when n_parts = 3 and part1 = '90th_percentile' then cell_value end) as p90_raw,
        
        max(case when n_parts = 3 and part1 = 'count' then cell_value end) as count_raw,
        
        max(case when n_parts = 3 and part1 = 'estimated_amount' then cell_value end) as estimated_raw,
        
        max(case when n_parts = 3 and part1 = 'additional_payer_notes' then cell_value end) as payer_notes
        
    from wide_cells
    group by 1, 2, 3, 4
),

payer_level as (
    select file_id, record_index, payer_name, plan_name,
           dollar_raw, percentage_raw, algorithm_raw, methodology_raw, median_raw, p10_raw, p90_raw, count_raw, estimated_raw,  payer_notes
    from tall_payer
    union all
    select file_id, record_index, payer_name, plan_name,
           dollar_raw, percentage_raw, algorithm_raw, methodology_raw, median_raw, p10_raw, p90_raw, count_raw, estimated_raw,  payer_notes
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
    p.dollar_raw, p.percentage_raw, p.algorithm_raw, p.methodology_raw, p.median_raw, p.p10_raw, p.p90_raw, p.count_raw, p.estimated_raw, 
    p.payer_notes
from item_level as i
left join payer_level as p
    on i.file_id = p.file_id
   and i.record_index = p.record_index
-- a wide record with no payer cells still yields one item-level line (gross/cash only)
    )
;


  