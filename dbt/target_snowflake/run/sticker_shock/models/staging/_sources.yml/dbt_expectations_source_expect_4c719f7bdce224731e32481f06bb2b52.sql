
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_source_expect_4c719f7bdce224731e32481f06bb2b52
    
      
    ) dbt_internal_test