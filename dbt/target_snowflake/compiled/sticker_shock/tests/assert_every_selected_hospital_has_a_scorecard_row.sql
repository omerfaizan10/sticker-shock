-- Hospitals must never silently drop out of the reconciliation.
select s.hospital_id
from STICKER_SHOCK.reference.hospitals as s
left join STICKER_SHOCK.marts.mart_dq_hospital_scorecard as c
    on s.hospital_id = c.hospital_id
where c.hospital_id is null