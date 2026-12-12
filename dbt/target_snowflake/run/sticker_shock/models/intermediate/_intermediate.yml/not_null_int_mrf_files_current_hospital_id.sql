
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.not_null_int_mrf_files_current_hospital_id
    
      
    ) dbt_internal_test