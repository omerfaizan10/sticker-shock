-- CSV records exploded to one row per non-blank cell. Wide files carry payer and
-- plan inside the column header, so this long form is what makes tall and wide
-- comparable.
select
    r.file_id,
    r.hospital_id,
    r.layout,
    r.record_index,
    c.key as column_key,
    lower(c.key) as column_key_lower,
    trim({{ json_scalar_text('c.value') }}) as cell_value
from {{ ref('int_records_current') }} as r,
    {{ json_each_from('r.record', 'c') }}
where r.record_type = 'csv_row'
