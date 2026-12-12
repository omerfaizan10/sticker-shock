
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_aecb259e580e2b4d4df53aaf6fd602b8
    
      
    ) dbt_internal_test