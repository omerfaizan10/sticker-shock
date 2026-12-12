
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_csv_cells
    

    
    
    
    
    as (-- CSV records exploded to one row per non-blank cell. Wide files carry payer and
-- plan inside the column header, so this long form is what makes tall and wide
-- comparable.
select
    r.file_id,
    r.hospital_id,
    r.layout,
    r.record_index,
    c.key as column_key,
    lower(c.key) as column_key_lower,
    trim(to_varchar(c.value)) as cell_value
from STICKER_SHOCK.intermediate.int_records_current as r,
    
  lateral flatten(input => r.record) as c

where r.record_type = 'csv_row'
    )
;


  