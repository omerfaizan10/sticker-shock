
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_expectations_expect_column_50d53feb1fccf20ac81a2ca18c40c1c8
    
      
    ) dbt_internal_test