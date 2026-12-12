
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_table__eae25264ed7ef72d5c7361ee6fc450fb
    
      
    ) dbt_internal_test