-- Retained records of the current file version only.
select r.*, f.layout, f.template_version
from {{ ref('stg_hpt__mrf_records') }} as r
inner join {{ ref('int_mrf_files_current') }} as f
    on r.file_id = f.file_id
