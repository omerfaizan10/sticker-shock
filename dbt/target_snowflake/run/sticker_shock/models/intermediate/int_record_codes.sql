
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_record_codes
    

    
    
    
    
    as (-- Every (code, code type) pair attached to a retained record, from CSV
-- "code|i" / "code|i|type" columns or JSON code_information.
with csv_codes as (
    select
        file_id,
        hospital_id,
        record_index,
        cast(split_part(column_key_lower, '|', 2) as integer) as code_position,
        max(case when (length(column_key_lower) - length(replace(column_key_lower, '|', '')) + 1) = 2 then cell_value end) as code_raw,
        max(case when (length(column_key_lower) - length(replace(column_key_lower, '|', '')) + 1) = 3 then cell_value end) as code_type_raw
    from STICKER_SHOCK.intermediate.int_csv_cells
    where layout in ('cms_csv_tall', 'cms_csv_wide')
      and regexp_like(column_key_lower, '.*(^code[|][0-9]+([|]type)?$).*', 'is')
    group by 1, 2, 3, 4
),

json_codes as (
    select
        r.file_id,
        r.hospital_id,
        r.record_index,
        ci.index + 1 as code_position,
        trim(nullif(to_varchar(get(ci.value, 'code')), '')) as code_raw,
        trim(nullif(to_varchar(get(ci.value, 'type')), '')) as code_type_raw
    from STICKER_SHOCK.intermediate.int_records_current as r,
        
  lateral flatten(input => get(r.record, 'code_information')) as ci

    where r.record_type = 'json_item'
),

unioned as (
    select *, 'csv' as source_format from csv_codes
    union all
    select *, 'json' as source_format from json_codes
)

select
    file_id,
    hospital_id,
    record_index,
    code_position,
    code_raw,
    code_type_raw,
    upper(trim(code_raw)) as code,
    upper(trim(code_type_raw)) as code_type,
    source_format
from unioned
where code_raw is not null
    )
;


  