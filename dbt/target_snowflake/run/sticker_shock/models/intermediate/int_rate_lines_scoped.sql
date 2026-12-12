
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_rate_lines_scoped
    

    
    
    
    
    as (-- Attach the CMS shoppable service to each rate line through its codes.
-- A CPT service needs code type CPT or HCPCS; an MS-DRG service needs MS-DRG.
-- Lines whose matching code has a missing or non-CMS code type, or the generic
-- "DRG" type, are kept with a flag so validation can quarantine them.
with codes as (
    select c.*, v.value is not null as is_valid_code_type
    from STICKER_SHOCK.intermediate.int_record_codes as c
    left join STICKER_SHOCK.reference.cms_valid_values as v
        on v.domain = 'code_type' and v.value = c.code_type
),

-- DRG codes are matched without leading zeros ("0470" is 470)
code_hits as (
    select
        c.file_id,
        c.record_index,
        s.service_id,
        s.code as service_code,
        s.code_type as service_code_type,
        c.code_type,
        c.is_valid_code_type,
        case
            when s.code_type = 'CPT' and c.code_type in ('CPT', 'HCPCS') then 'match'
            when s.code_type = 'MS-DRG' and c.code_type = 'MS-DRG' then 'match'
            when s.code_type = 'MS-DRG' and c.code_type = 'DRG' then 'drg_type_ambiguous'
            when not c.is_valid_code_type or c.code_type is null then 'code_type_invalid'
            else 'other_code_system'
        end as match_kind
    from codes as c
    inner join STICKER_SHOCK.reference.shoppable_services as s
        on (s.code_type = 'CPT' and c.code = s.code)
        or (s.code_type = 'MS-DRG' and ltrim(c.code, '0') = s.code)
),

-- one row per record and service, keeping the best evidence
record_service as (
    select
        file_id,
        record_index,
        service_id,
        max(service_code) as service_code,
        max(service_code_type) as service_code_type,
        max(case when match_kind = 'match' then 1 else 0 end) = 1 as has_clean_match,
        max(case when match_kind = 'drg_type_ambiguous' then 1 else 0 end) = 1 as has_ambiguous_drg,
        max(case when match_kind = 'code_type_invalid' then 1 else 0 end) = 1 as has_invalid_code_type,
        max(case when match_kind = 'match' then code_type end) as matched_code_type,
        max(code_type) as any_code_type
    from code_hits
    where match_kind <> 'other_code_system'
    group by 1, 2, 3
)

select
    l.*,
    rs.service_id,
    rs.service_code,
    rs.service_code_type,
    coalesce(rs.matched_code_type, rs.any_code_type) as code_type_published,
    rs.has_clean_match,
    rs.has_ambiguous_drg,
    rs.has_invalid_code_type
from STICKER_SHOCK.intermediate.int_rate_lines as l
inner join record_service as rs
    on l.file_id = rs.file_id
   and l.record_index = rs.record_index
    )
;


  