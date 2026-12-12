
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_7bf3095a2e3214ad3cb3f0cc2ac60ef3
    
      
    ) dbt_internal_test