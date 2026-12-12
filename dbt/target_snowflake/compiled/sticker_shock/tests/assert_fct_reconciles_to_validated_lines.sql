-- The incremental fact must hold exactly the mart-eligible lines of each
-- hospital's current file, no more (stale versions) and no fewer.
with expected as (
    select hospital_id, count(*) as n
    from STICKER_SHOCK.intermediate.int_rate_lines_validated
    where is_mart_eligible
    group by 1
),

actual as (
    select hospital_id, count(*) as n
    from STICKER_SHOCK.marts.fct_negotiated_rates
    group by 1
)

select coalesce(e.hospital_id, a.hospital_id) as hospital_id, e.n as expected, a.n as actual
from expected as e
full outer join actual as a on e.hospital_id = a.hospital_id
where coalesce(e.n, -1) <> coalesce(a.n, -1)