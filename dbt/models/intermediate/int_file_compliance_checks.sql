-- Header-level compliance checks for each hospital's current MRF.
-- One row per (file, check) with passed true/false.
with f as (
    select * from {{ ref('int_mrf_files_current') }}
),

header_keys as (
    select
        f.file_id,
        lower(h.key) as key_lower,
        {{ json_type('h.value') }} as value_type,
        h.value
    from f,
        {{ json_each_from('f.header_meta', 'h') }}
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
                   and upper(trim({{ json_scalar_text('hk.value') }})) = 'TRUE' then 1
                 when hk.key_lower = 'attestation' and hk.value_type = 'object'
                   and lower({{ json_text('hk.value', 'confirm_attestation') }}) = 'true' then 1
                 when hk.key_lower = 'affirmation' and hk.value_type = 'object'
                   and lower({{ json_text('hk.value', 'confirm_affirmation') }}) = 'true' then 1
                 else 0 end) as has_attestation_true,
        max(case when hk.key_lower = 'type_2_npi'
                   and coalesce({{ json_scalar_text('hk.value') }}, '') not in ('', '[]') then 1 else 0 end) as has_type_2_npi,
        max(case when hk.key_lower = 'attester_name'
                   and coalesce({{ json_scalar_text('hk.value') }}, '') <> '' then 1
                 when hk.key_lower = 'attestation' and hk.value_type = 'object'
                   and {{ json_text('hk.value', 'attester_name') }} is not null then 1
                 else 0 end) as has_attester_name
    from f
    left join header_keys as hk
        on f.file_id = hk.file_id
    group by 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14
),

checks as (
    {% set check_defs = [
        ('hospital_name_present', 'hospital_name_published is not null'),
        ('last_updated_on_valid_date', 'last_updated_on is not null'),
        ('last_updated_on_iso_8601', "last_updated_on_raw is not null and " ~ regex_test('last_updated_on_raw', '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),
        ('last_updated_on_not_in_future', 'last_updated_on is null or last_updated_on <= cast(landed_at as date)'),
        ('updated_within_12_months', 'last_updated_on is not null and last_updated_on >= cast(landed_at as date) - 365'),
        ('template_version_present', 'template_version is not null'),
        ('template_version_v3', "template_version like '3.%'"),
        ('location_name_present', 'location_name_published is not null'),
        ('hospital_address_present', 'hospital_address_published is not null'),
        ('license_present', 'has_license = 1'),
        ('attestation_true', 'has_attestation_true = 1'),
        ('attester_name_present', 'has_attester_name = 1'),
        ('type_2_npi_present', 'has_type_2_npi = 1'),
        ('cms_template_layout', "layout in ('cms_csv_tall', 'cms_csv_wide', 'cms_json')"),
        ('no_malformed_rows', 'coalesce(records_malformed, 0) = 0'),
        ('no_duplicate_headers', "coalesce(cast(duplicate_headers as varchar), '[]') in ('[]', '')"),
        ('cms_file_naming_convention', regex_test("lower(split_part(split_part(mrf_url, '?', 1), '/', -1))", '^[0-9-]+_[^/]+_standardcharges[.](json|csv)([.]zip)?$')),
    ] %}
    {% for name, expr in check_defs %}
    select
        file_id,
        hospital_id,
        '{{ name }}' as check_name,
        coalesce({{ expr }}, false) as passed
    from per_file
    {{ 'union all' if not loop.last }}
    {% endfor %}
)

select * from checks
