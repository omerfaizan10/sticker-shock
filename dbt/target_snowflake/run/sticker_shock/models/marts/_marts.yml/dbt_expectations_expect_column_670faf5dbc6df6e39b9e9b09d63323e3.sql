
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_670faf5dbc6df6e39b9e9b09d63323e3
    
      
    ) dbt_internal_test