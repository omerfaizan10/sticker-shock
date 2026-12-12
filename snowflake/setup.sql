-- One-time Snowflake setup for the bronze layer.
-- Run as a role that can create databases (for example SYSADMIN), then grant the
-- transformer role usage. Names match profiles.yml (target: snowflake).

create database if not exists STICKER_SHOCK;
create schema if not exists STICKER_SHOCK.BRONZE;
create schema if not exists STICKER_SHOCK.ANALYTICS;
create warehouse if not exists TRANSFORMING warehouse_size = xsmall auto_suspend = 60 auto_resume = true;

use schema STICKER_SHOCK.BRONZE;

-- Every bronze file the Python ingest writes is newline-delimited JSON, gzip or plain.
create or replace file format NDJSON_FORMAT
  type = json
  compression = auto
  strip_outer_array = false;

create or replace stage BRONZE_STAGE
  file_format = NDJSON_FORMAT
  comment = 'Landing stage for sticker-shock bronze NDJSON (PUT by stickershock load-snowflake)';

-- Raw tables. Hospital payloads stay as VARIANT; dbt staging models parse them.
create table if not exists DISCOVERY_TXT (
  domain varchar, system_name varchar, txt_url varchar, http_status integer,
  content_type varchar, error varchar, fetched_at timestamp_tz, entry_index integer,
  location_name varchar, source_page_url varchar, mrf_url varchar,
  contact_name varchar, contact_email varchar, unknown_keys variant,
  _stage_file varchar, _loaded_at timestamp_tz default current_timestamp());

create table if not exists DOWNLOAD_LOG (
  hospital_id varchar, domain varchar, location_name varchar, mrf_url varchar,
  source_page_url varchar, started_at timestamp_tz, finished_at timestamp_tz,
  status varchar, http_status integer, content_type varchar, declared_bytes number,
  bytes number, sha256 varchar, local_path varchar, detected_format varchar, error varchar,
  _stage_file varchar, _loaded_at timestamp_tz default current_timestamp());

create table if not exists MRF_FILES (
  file_id varchar, hospital_id varchar, sha256 varchar, mrf_url varchar, local_path varchar,
  container varchar, inner_name varchar, detected_format varchar, layout varchar,
  encoding varchar, header_meta variant, header_row_raw variant, column_headers variant,
  duplicate_headers variant, records_total number, records_malformed number,
  records_retained number, modifiers_total number, parse_notes variant, parse_status varchar,
  parse_error varchar, landed_at timestamp_tz,
  _stage_file varchar, _loaded_at timestamp_tz default current_timestamp());

create table if not exists MRF_RECORDS (
  file_id varchar, hospital_id varchar, record_type varchar, record_index number,
  record variant, landed_at timestamp_tz,
  _stage_file varchar, _loaded_at timestamp_tz default current_timestamp());

create table if not exists HOSPITAL_GEO (
  hospital_id varchar, address_published varchar, address_simplified varchar,
  matched_address varchar, lat float, lon float, geocoder varchar,
  geocoded_at timestamp_tz, error varchar,
  _stage_file varchar, _loaded_at timestamp_tz default current_timestamp());

-- Grants for the dbt service user (DBT_STICKER_SHOCK, key-pair auth) through role TRANSFORMER.
-- Run as SECURITYADMIN or the owner of these objects.
grant usage on warehouse TRANSFORMING to role TRANSFORMER;
grant usage on database STICKER_SHOCK to role TRANSFORMER;
grant usage, create table, create view on schema STICKER_SHOCK.BRONZE to role TRANSFORMER;
grant select, insert, truncate on all tables in schema STICKER_SHOCK.BRONZE to role TRANSFORMER;
grant read, write on stage STICKER_SHOCK.BRONZE.BRONZE_STAGE to role TRANSFORMER;
grant usage on file format STICKER_SHOCK.BRONZE.NDJSON_FORMAT to role TRANSFORMER;
grant create schema on database STICKER_SHOCK to role TRANSFORMER;
