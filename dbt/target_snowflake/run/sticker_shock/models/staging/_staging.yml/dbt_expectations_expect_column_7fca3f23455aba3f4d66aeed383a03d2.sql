
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_7fca3f23455aba3f4d66aeed383a03d2
    
      
    ) dbt_internal_test