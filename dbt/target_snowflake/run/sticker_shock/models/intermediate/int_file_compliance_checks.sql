
  
    

create or replace transient table STICKER_SHOCK.intermediate.int_file_compliance_checks
    

    
    
    
    
    as (-- Header-level compliance checks for each hospital's current MRF.
-- One row per (file, check) with passed true/false.
with f as (
    select * from STICKER_SHOCK.intermediate.int_mrf_files_current
),

header_keys as (
    select
        f.file_id,
        lower(h.key) as key_lower,
        lower(typeof(h.value)) as value_type,
        h.value
    from f,
        
  lateral flatten(input => f.header_meta) as h

),

per_file as (
    select
        f.file_id,
        f.hospital_id,
        f.layout,
        f.template_version,
        f.last_updated_on,
        f.last_updated_on_raw,
        f.landed_at,
        f.mrf_url,
        f.records_total,
        f.records_malformed,
        f.duplicate_headers,
        f.hospital_name_published,
        f.location_name_published,
        f.hospital_address_published,
        max(case when hk.key_lower like 'license_number|%'
                   or hk.key_lower = 'license_information' then 1 else 0 end) as has_license,
        max(case when hk.key_lower like 'to the best of its knowledge%'
                   and upper(trim(to_varchar(hk.value))) = 'TRUE' then 1
                 when hk.key_lower = 'attestation' and hk.value_type = 'object'
                   and lower(nullif(to_varchar(get(hk.value, 'confirm_attestation')), '')) = 'true' then 1
                 when hk.key_lower = 'affirmation' and hk.value_type = 'object'
                   and lower(nullif(to_varchar(get(hk.value, 'confirm_affirmation')), '')) = 'true' then 1
                 else 0 end) as has_attestation_true,
        max(case when hk.key_lower = 'type_2_npi'
                   and coalesce(to_varchar(hk.value), '') not in ('', '[]') then 1 else 0 end) as has_type_2_npi,
        max(case when hk.key_lower = 'attester_name'
                   and coalesce(to_varchar(hk.value), '') <> '' then 1
                 when hk.key_lower = 'attestation' and hk.value_type = 'object'
                   and nullif(to_varchar(get(hk.value, 'attester_name')), '') is not null then 1
                 else 0 end) as has_attester_name
    from f
    left join header_keys as hk
        on f.file_id = hk.file_id
    group by 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14
),

checks as (
    
    
    select
        file_id,
        hospital_id,
        'hospital_name_present' as check_name,
        coalesce(hospital_name_published is not null, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'last_updated_on_valid_date' as check_name,
        coalesce(last_updated_on is not null, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'last_updated_on_iso_8601' as check_name,
        coalesce(last_updated_on_raw is not null and regexp_like(last_updated_on_raw, '.*(^[0-9]{4}-[0-9]{2}-[0-9]{2}$).*', 'is'), false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'last_updated_on_not_in_future' as check_name,
        coalesce(last_updated_on is null or last_updated_on <= cast(landed_at as date), false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'updated_within_12_months' as check_name,
        coalesce(last_updated_on is not null and last_updated_on >= cast(landed_at as date) - 365, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'template_version_present' as check_name,
        coalesce(template_version is not null, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'template_version_v3' as check_name,
        coalesce(template_version like '3.%', false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'location_name_present' as check_name,
        coalesce(location_name_published is not null, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'hospital_address_present' as check_name,
        coalesce(hospital_address_published is not null, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'license_present' as check_name,
        coalesce(has_license = 1, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'attestation_true' as check_name,
        coalesce(has_attestation_true = 1, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'attester_name_present' as check_name,
        coalesce(has_attester_name = 1, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'type_2_npi_present' as check_name,
        coalesce(has_type_2_npi = 1, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'cms_template_layout' as check_name,
        coalesce(layout in ('cms_csv_tall', 'cms_csv_wide', 'cms_json'), false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'no_malformed_rows' as check_name,
        coalesce(coalesce(records_malformed, 0) = 0, false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'no_duplicate_headers' as check_name,
        coalesce(coalesce(cast(duplicate_headers as varchar), '[]') in ('[]', ''), false) as passed
    from per_file
    union all
    
    select
        file_id,
        hospital_id,
        'cms_file_naming_convention' as check_name,
        coalesce(regexp_like(lower(split_part(split_part(mrf_url, '?', 1), '/', -1)), '.*(^[0-9-]+_[^/]+_standardcharges[.](json|csv)([.]zip)?$).*', 'is'), false) as passed
    from per_file
    
    
)

select * from checks
    )
;


  