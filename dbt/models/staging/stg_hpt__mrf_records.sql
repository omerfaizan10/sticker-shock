select
    file_id,
    hospital_id,
    record_type,
    record_index,
    record,
    landed_at
from {{ source('bronze', 'mrf_records') }}
