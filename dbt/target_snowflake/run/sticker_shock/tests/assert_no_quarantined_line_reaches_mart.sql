
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.assert_no_quarantined_line_reaches_mart
    
      
    ) dbt_internal_test