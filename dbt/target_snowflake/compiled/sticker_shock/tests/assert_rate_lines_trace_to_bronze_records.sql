-- Every rate line must come from a retained bronze record of a current file.
select l.rate_line_id
from STICKER_SHOCK.intermediate.int_rate_lines as l
left join STICKER_SHOCK.intermediate.int_records_current as r
    on l.file_id = r.file_id and l.record_index = r.record_index
   and r.record_type in ('csv_row', 'json_item')
where r.file_id is null