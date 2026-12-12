{#
  Dialect helpers. Bronze payloads are JSON in DuckDB and VARIANT in Snowflake,
  so every JSON touch goes through one of these dispatched macros and the
  models themselves stay dialect neutral.
#}

{# text value of a top-level key (key may contain spaces and pipes) #}
{% macro json_text(col, key) %}{{ return(adapter.dispatch('json_text', 'sticker_shock')(col, key)) }}{% endmacro %}
{% macro default__json_text(col, key) %}nullif(json_extract_string({{ col }}, '$."{{ key }}"'), ''){% endmacro %}
{% macro snowflake__json_text(col, key) %}nullif(to_varchar(get({{ col }}, '{{ key }}')), ''){% endmacro %}

{# JSON / VARIANT value of a top-level key #}
{% macro json_get(col, key) %}{{ return(adapter.dispatch('json_get', 'sticker_shock')(col, key)) }}{% endmacro %}
{% macro default__json_get(col, key) %}json_extract({{ col }}, '$."{{ key }}"'){% endmacro %}
{% macro snowflake__json_get(col, key) %}get({{ col }}, '{{ key }}'){% endmacro %}

{# text of a JSON scalar (the "value" column produced by json_each_from) #}
{% macro json_scalar_text(col) %}{{ return(adapter.dispatch('json_scalar_text', 'sticker_shock')(col)) }}{% endmacro %}
{% macro default__json_scalar_text(col) %}json_extract_string({{ col }}, '$'){% endmacro %}
{% macro snowflake__json_scalar_text(col) %}to_varchar({{ col }}){% endmacro %}

{# JSON type name of a value: 'ARRAY', 'OBJECT', 'VARCHAR', ... normalised to lower case #}
{% macro json_type(col) %}{{ return(adapter.dispatch('json_type', 'sticker_shock')(col)) }}{% endmacro %}
{% macro default__json_type(col) %}lower(json_type({{ col }})){% endmacro %}
{% macro snowflake__json_type(col) %}lower(typeof({{ col }})){% endmacro %}

{#
  FROM-clause fragment that explodes an object or array into rows exposing
  <alias>.key (object key, null for arrays), <alias>.value (JSON/VARIANT) and
  <alias>.idx (position for arrays). Use after a comma in a FROM list.
#}
{% macro json_each_from(expr, alias) %}{{ return(adapter.dispatch('json_each_from', 'sticker_shock')(expr, alias)) }}{% endmacro %}
{% macro default__json_each_from(expr, alias) %}
  (select key, value, try_cast(key as integer) as idx from json_each({{ expr }})) as {{ alias }}
{% endmacro %}
{% macro snowflake__json_each_from(expr, alias) %}
  lateral flatten(input => {{ expr }}) as {{ alias }}
{% endmacro %}
{% macro json_each_idx(alias) %}{{ return(adapter.dispatch('json_each_idx', 'sticker_shock')(alias)) }}{% endmacro %}
{% macro default__json_each_idx(alias) %}{{ alias }}.idx{% endmacro %}
{% macro snowflake__json_each_idx(alias) %}{{ alias }}.index{% endmacro %}

{# numeric parse that never errors; null when the text is not a plain number #}
{% macro safe_number(expr) %}{{ return(adapter.dispatch('safe_number', 'sticker_shock')(expr)) }}{% endmacro %}
{% macro default__safe_number(expr) %}try_cast(trim({{ expr }}) as double){% endmacro %}
{% macro snowflake__safe_number(expr) %}try_to_double(trim({{ expr }})){% endmacro %}

{# MRF dates: ISO 8601 is required; CMS also accepts M/D/YYYY and MM/DD/YYYY #}
{% macro parse_mrf_date(expr) %}{{ return(adapter.dispatch('parse_mrf_date', 'sticker_shock')(expr)) }}{% endmacro %}
{% macro default__parse_mrf_date(expr) %}
  coalesce(try_strptime(trim({{ expr }}), '%Y-%m-%d'), try_strptime(trim({{ expr }}), '%m/%d/%Y'))::date
{% endmacro %}
{% macro snowflake__parse_mrf_date(expr) %}
  coalesce(try_to_date(trim({{ expr }}), 'YYYY-MM-DD'), try_to_date(trim({{ expr }}), 'MM/DD/YYYY'))
{% endmacro %}

{# case-insensitive regex test #}
{% macro regex_test(expr, pattern) %}{{ return(adapter.dispatch('regex_test', 'sticker_shock')(expr, pattern)) }}{% endmacro %}
{% macro default__regex_test(expr, pattern) %}regexp_matches({{ expr }}, '{{ pattern }}', 'i'){% endmacro %}
{% macro snowflake__regex_test(expr, pattern) %}regexp_like({{ expr }}, '.*({{ pattern }}).*', 'is'){% endmacro %}

{# split_part with 1-based index, same in both, kept here for clarity #}
{% macro pipe_part(expr, n) %}nullif(trim(split_part({{ expr }}, '|', {{ n }})), ''){% endmacro %}

{# number of "|" separated parts in a string #}
{% macro pipe_count(expr) %}(length({{ expr }}) - length(replace({{ expr }}, '|', '')) + 1){% endmacro %}

{# great-circle distance in miles between two lat/lon pairs #}
{% macro haversine_miles(lat1, lon1, lat2, lon2) %}
  (3958.8 * 2 * asin(sqrt(
      power(sin(radians({{ lat2 }} - {{ lat1 }}) / 2), 2)
    + cos(radians({{ lat1 }})) * cos(radians({{ lat2 }}))
    * power(sin(radians({{ lon2 }} - {{ lon1 }}) / 2), 2))))
{% endmacro %}

{# median aggregate #}
{% macro median_agg(expr) %}{{ return(adapter.dispatch('median_agg', 'sticker_shock')(expr)) }}{% endmacro %}
{% macro default__median_agg(expr) %}median({{ expr }}){% endmacro %}
{% macro snowflake__median_agg(expr) %}median({{ expr }}){% endmacro %}

{# exact schema names: "marts" not "main_marts" #}
{% macro generate_schema_name(custom_schema_name, node) -%}
  {%- if custom_schema_name is none -%}{{ target.schema }}{%- else -%}{{ custom_schema_name | trim }}{%- endif -%}
{%- endmacro %}

{# LEFT JOIN variant of json_each_from: keeps the outer row when the array is empty or missing #}
{% macro json_each_left_join(expr, alias) %}{{ return(adapter.dispatch('json_each_left_join', 'sticker_shock')(expr, alias)) }}{% endmacro %}
{% macro default__json_each_left_join(expr, alias) %}
  left join lateral (select key, value, try_cast(key as integer) as idx from json_each({{ expr }})) as {{ alias }} on true
{% endmacro %}
{% macro snowflake__json_each_left_join(expr, alias) %}
  , lateral flatten(input => {{ expr }}, outer => true) as {{ alias }}
{% endmacro %}

{# continuous percentile aggregate, p between 0 and 1 #}
{% macro percentile_agg(expr, p) %}{{ return(adapter.dispatch('percentile_agg', 'sticker_shock')(expr, p)) }}{% endmacro %}
{% macro default__percentile_agg(expr, p) %}quantile_cont({{ expr }}, {{ p }}){% endmacro %}
{% macro snowflake__percentile_agg(expr, p) %}percentile_cont({{ p }}) within group (order by {{ expr }}){% endmacro %}
