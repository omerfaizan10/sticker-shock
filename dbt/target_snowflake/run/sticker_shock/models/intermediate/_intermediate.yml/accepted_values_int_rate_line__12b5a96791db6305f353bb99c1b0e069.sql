
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_int_rate_line__12b5a96791db6305f353bb99c1b0e069
    
      
    ) dbt_internal_test