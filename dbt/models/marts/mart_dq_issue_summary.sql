-- Issue counts by hospital, issue and severity (rate-line level).
select
    i.hospital_id,
    h.hospital_name,
    i.issue_code,
    i.severity,
    count(*) as rate_lines_affected,
    count(distinct i.service_id) as services_affected
from {{ ref('int_rate_line_issues') }} as i
inner join {{ ref('dim_hospitals') }} as h on i.hospital_id = h.hospital_id
group by 1, 2, 3, 4
