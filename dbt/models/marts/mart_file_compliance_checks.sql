select
    c.hospital_id,
    h.hospital_name,
    c.file_id,
    c.check_name,
    c.passed
from {{ ref('int_file_compliance_checks') }} as c
inner join {{ ref('dim_hospitals') }} as h on c.hospital_id = h.hospital_id
