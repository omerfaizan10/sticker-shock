-- Retained + discarded + malformed must not exceed what was read.
select file_id, records_total, records_malformed, records_retained
from STICKER_SHOCK.staging.stg_hpt__mrf_files
where parse_status = 'parsed'
  and records_retained + records_malformed > records_total